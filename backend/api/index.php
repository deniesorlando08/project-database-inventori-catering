<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

function respond(int $status, array $payload): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function success($data, int $status = 200): void
{
    respond($status, ['success' => true, 'data' => $data]);
}

function fail(string $message, int $status = 400): void
{
    respond($status, ['success' => false, 'message' => $message]);
}

function read_json(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }

    $data = json_decode($raw, true);
    if (!is_array($data)) {
        fail('Format JSON tidak valid.', 400);
    }
    return $data;
}

function text_length(string $value): int
{
    return function_exists('mb_strlen') ? mb_strlen($value, 'UTF-8') : strlen($value);
}

function text_slice(string $value, int $start, int $length): string
{
    return function_exists('mb_substr')
        ? mb_substr($value, $start, $length, 'UTF-8')
        : substr($value, $start, $length);
}

function required_string(array $data, string $key, int $maxLength): string
{
    $value = trim((string)($data[$key] ?? ''));
    if ($value === '' || text_length($value) > $maxLength) {
        fail("Kolom {$key} wajib diisi (maksimal {$maxLength} karakter).", 422);
    }
    return $value;
}

function required_int(array $data, string $key, int $minimum = 0): int
{
    $value = filter_var($data[$key] ?? null, FILTER_VALIDATE_INT);
    if ($value === false || $value < $minimum) {
        fail("Kolom {$key} harus berupa bilangan bulat minimal {$minimum}.", 422);
    }
    return (int)$value;
}

function get_ingredients(PDO $pdo, array $filters = []): array
{
    $sql = "SELECT b.id_bahan, b.kode_bahan, b.nama_bahan, b.id_kategori,
                   k.nama_kategori AS kategori, b.satuan, b.harga,
                   b.stok, b.stok_minimum
            FROM bahan_baku b
            INNER JOIN kategori k ON k.id_kategori = b.id_kategori";
    $conditions = [];
    $params = [];

    if (!empty($filters['search'])) {
        $conditions[] = '(b.kode_bahan LIKE ? OR b.nama_bahan LIKE ?)';
        $term = '%' . trim((string)$filters['search']) . '%';
        $params[] = $term;
        $params[] = $term;
    }
    if (!empty($filters['category'])) {
        $conditions[] = 'b.id_kategori = ?';
        $params[] = (int)$filters['category'];
    }
    if ($conditions) {
        $sql .= ' WHERE ' . implode(' AND ', $conditions);
    }
    $sql .= ' ORDER BY b.nama_bahan ASC';

    $statement = $pdo->prepare($sql);
    $statement->execute($params);
    return $statement->fetchAll();
}

function get_transactions(PDO $pdo, int $limit = 100): array
{
    $statement = $pdo->prepare(
        "SELECT t.id_transaksi, t.nomor_transaksi, t.tanggal, t.jenis,
                t.keterangan, p.nama AS nama_petugas,
                COUNT(d.id_detail) AS jumlah_detail,
                COALESCE(SUM(d.jumlah * d.harga_satuan), 0) AS total_nilai,
                GROUP_CONCAT(
                    CONCAT(b.nama_bahan, ' (', d.jumlah, ' ', b.satuan, ')')
                    ORDER BY b.nama_bahan SEPARATOR ', '
                ) AS rincian
         FROM transaksi t
         INNER JOIN pengguna p ON p.id_user = t.id_user
         LEFT JOIN detail_transaksi d ON d.id_transaksi = t.id_transaksi
         LEFT JOIN bahan_baku b ON b.id_bahan = d.id_bahan
         GROUP BY t.id_transaksi, t.nomor_transaksi, t.tanggal, t.jenis,
                  t.keterangan, p.nama
         ORDER BY t.tanggal DESC, t.id_transaksi DESC
         LIMIT ?"
    );
    $statement->bindValue(1, $limit, PDO::PARAM_INT);
    $statement->execute();
    return $statement->fetchAll();
}

try {
    /** @var PDO $pdo */
    $pdo = require __DIR__ . '/../config/database.php';
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    $action = $_GET['action'] ?? '';
    $input = in_array($method, ['POST', 'PUT', 'PATCH'], true) ? read_json() : [];

    if ($method === 'GET' && $action === 'dashboard') {
        $summary = $pdo->query(
            "SELECT
                (SELECT COUNT(*) FROM bahan_baku) AS total_bahan,
                (SELECT COUNT(*) FROM kategori) AS total_kategori,
                (SELECT COUNT(*) FROM bahan_baku WHERE stok <= stok_minimum) AS stok_menipis,
                (SELECT COUNT(*) FROM transaksi) AS total_transaksi,
                (SELECT COALESCE(SUM(stok * harga), 0) FROM bahan_baku) AS nilai_persediaan"
        )->fetch();
        $summary['bahan_menipis'] = $pdo->query(
            "SELECT b.id_bahan, b.kode_bahan, b.nama_bahan, b.stok,
                    b.stok_minimum, b.satuan, k.nama_kategori AS kategori
             FROM bahan_baku b
             INNER JOIN kategori k ON k.id_kategori = b.id_kategori
             WHERE b.stok <= b.stok_minimum
             ORDER BY b.stok ASC, b.nama_bahan ASC"
        )->fetchAll();
        $summary['transaksi_terbaru'] = get_transactions($pdo, 5);
        success($summary);
    }

    if ($method === 'GET' && $action === 'categories') {
        success($pdo->query(
            'SELECT id_kategori, nama_kategori FROM kategori ORDER BY nama_kategori'
        )->fetchAll());
    }

    if ($method === 'GET' && $action === 'ingredients') {
        success(get_ingredients($pdo, [
            'search' => $_GET['search'] ?? '',
            'category' => $_GET['category'] ?? '',
        ]));
    }

    if ($method === 'POST' && $action === 'ingredients') {
        $code = strtoupper(required_string($input, 'kode_bahan', 30));
        $name = required_string($input, 'nama_bahan', 120);
        $categoryId = required_int($input, 'id_kategori', 1);
        $unit = strtoupper(required_string($input, 'satuan', 30));
        $price = filter_var($input['harga'] ?? 0, FILTER_VALIDATE_FLOAT);
        $stock = required_int($input, 'stok', 0);
        $minimum = required_int($input, 'stok_minimum', 0);

        if ($price === false || $price < 0) {
            fail('Harga harus berupa angka nol atau lebih.', 422);
        }

        $statement = $pdo->prepare(
            'INSERT INTO bahan_baku
             (kode_bahan, nama_bahan, id_kategori, satuan, harga, stok, stok_minimum)
             VALUES (?, ?, ?, ?, ?, ?, ?)'
        );
        $statement->execute([$code, $name, $categoryId, $unit, $price, $stock, $minimum]);
        success(['id_bahan' => (int)$pdo->lastInsertId()], 201);
    }

    if (in_array($method, ['PUT', 'PATCH'], true) && $action === 'ingredients') {
        $id = required_int($input, 'id_bahan', 1);
        $code = strtoupper(required_string($input, 'kode_bahan', 30));
        $name = required_string($input, 'nama_bahan', 120);
        $categoryId = required_int($input, 'id_kategori', 1);
        $unit = strtoupper(required_string($input, 'satuan', 30));
        $price = filter_var($input['harga'] ?? null, FILTER_VALIDATE_FLOAT);
        $minimum = required_int($input, 'stok_minimum', 0);

        if ($price === false || $price < 0) {
            fail('Harga harus berupa angka nol atau lebih.', 422);
        }

        $statement = $pdo->prepare(
            'UPDATE bahan_baku
             SET kode_bahan = ?, nama_bahan = ?, id_kategori = ?,
                 satuan = ?, harga = ?, stok_minimum = ?
             WHERE id_bahan = ?'
        );
        $statement->execute([$code, $name, $categoryId, $unit, $price, $minimum, $id]);
        if ($statement->rowCount() === 0) {
            $check = $pdo->prepare('SELECT id_bahan FROM bahan_baku WHERE id_bahan = ?');
            $check->execute([$id]);
            if (!$check->fetch()) {
                fail('Bahan baku tidak ditemukan.', 404);
            }
        }
        success(['updated' => true]);
    }

    if ($method === 'DELETE' && $action === 'ingredients') {
        $id = required_int($_GET, 'id', 1);
        $statement = $pdo->prepare('DELETE FROM bahan_baku WHERE id_bahan = ?');
        $statement->execute([$id]);
        if ($statement->rowCount() === 0) {
            fail('Bahan baku tidak ditemukan.', 404);
        }
        success(['deleted' => true]);
    }

    if ($method === 'GET' && $action === 'transactions') {
        success(get_transactions($pdo, 100));
    }

    if ($method === 'POST' && $action === 'transactions') {
        $type = strtoupper(required_string($input, 'jenis', 10));
        if (!in_array($type, ['MASUK', 'KELUAR'], true)) {
            fail('Jenis transaksi hanya MASUK atau KELUAR.', 422);
        }
        $ingredientId = required_int($input, 'id_bahan', 1);
        $quantity = required_int($input, 'jumlah', 1);
        $note = trim((string)($input['keterangan'] ?? ''));
        $note = $note === '' ? null : text_slice($note, 0, 255);

        $pdo->beginTransaction();

        $ingredientQuery = $pdo->prepare(
            'SELECT id_bahan, stok, harga FROM bahan_baku WHERE id_bahan = ? FOR UPDATE'
        );
        $ingredientQuery->execute([$ingredientId]);
        $ingredient = $ingredientQuery->fetch();

        if (!$ingredient) {
            $pdo->rollBack();
            fail('Bahan baku tidak ditemukan.', 404);
        }
        if ($type === 'KELUAR' && $quantity > (int)$ingredient['stok']) {
            $pdo->rollBack();
            fail('Stok tidak mencukupi. Stok tersedia: ' . $ingredient['stok'] . '.', 422);
        }

        $userId = $pdo->query(
            "SELECT id_user FROM pengguna
             ORDER BY CASE WHEN role = 'ADMIN' THEN 0 ELSE 1 END, id_user
             LIMIT 1"
        )->fetchColumn();

        if (!$userId) {
            $pdo->rollBack();
            fail('Data pengguna belum tersedia. Jalankan database/seeds/seed_data.sql terlebih dahulu.', 409);
        }

        $transactionNumber = 'TRX' . date('YmdHis') . strtoupper(bin2hex(random_bytes(2)));
        $insertTransaction = $pdo->prepare(
            'INSERT INTO transaksi (nomor_transaksi, jenis, id_user, keterangan)
             VALUES (?, ?, ?, ?)'
        );
        $insertTransaction->execute([$transactionNumber, $type, $userId, $note]);
        $transactionId = (int)$pdo->lastInsertId();

        $insertDetail = $pdo->prepare(
            'INSERT INTO detail_transaksi (id_transaksi, id_bahan, jumlah, harga_satuan)
             VALUES (?, ?, ?, ?)'
        );
        $insertDetail->execute([
            $transactionId,
            $ingredientId,
            $quantity,
            $ingredient['harga'],
        ]);

        if ($type === 'MASUK') {
            $updateStock = $pdo->prepare(
                'UPDATE bahan_baku SET stok = stok + ? WHERE id_bahan = ?'
            );
            $updateStock->execute([$quantity, $ingredientId]);
        } else {
            $updateStock = $pdo->prepare(
                'UPDATE bahan_baku SET stok = stok - ? WHERE id_bahan = ? AND stok >= ?'
            );
            $updateStock->execute([$quantity, $ingredientId, $quantity]);
            if ($updateStock->rowCount() !== 1) {
                $pdo->rollBack();
                fail('Stok berubah atau tidak mencukupi. Silakan muat ulang dan coba kembali.', 409);
            }
        }

        $pdo->commit();
        success(['id_transaksi' => $transactionId, 'nomor_transaksi' => $transactionNumber], 201);
    }

    if ($method === 'GET' && $action === 'reports') {
        $categories = $pdo->query(
            "SELECT k.id_kategori, k.nama_kategori,
                    COUNT(b.id_bahan) AS jumlah_bahan,
                    COALESCE(SUM(b.stok), 0) AS total_stok,
                    COALESCE(SUM(b.stok * b.harga), 0) AS nilai_persediaan
             FROM kategori k
             LEFT JOIN bahan_baku b ON b.id_kategori = k.id_kategori
             GROUP BY k.id_kategori, k.nama_kategori
             ORDER BY k.nama_kategori"
        )->fetchAll();

        $movement = $pdo->query(
            "SELECT jenis, COUNT(*) AS jumlah_transaksi,
                    COALESCE(SUM(d.jumlah), 0) AS total_unit
             FROM transaksi t
             LEFT JOIN detail_transaksi d ON d.id_transaksi = t.id_transaksi
             GROUP BY jenis"
        )->fetchAll();

        $lowStock = $pdo->query(
            "SELECT b.kode_bahan, b.nama_bahan, b.stok, b.stok_minimum,
                    b.satuan, k.nama_kategori AS kategori
             FROM bahan_baku b
             INNER JOIN kategori k ON k.id_kategori = b.id_kategori
             WHERE b.stok <= b.stok_minimum
             ORDER BY b.nama_bahan"
        )->fetchAll();

        success([
            'kategori' => $categories,
            'pergerakan' => $movement,
            'stok_menipis' => $lowStock,
        ]);
    }

    fail('Endpoint tidak ditemukan.', 404);
} catch (PDOException $exception) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('Inventory API database error: ' . $exception->getMessage());
    $sqlState = (string)$exception->getCode();
    if ($sqlState === '23000') {
        fail('Data gagal disimpan karena kode duplikat atau masih digunakan pada transaksi.', 409);
    }
    fail('Terjadi kesalahan database. Periksa struktur tabel dan data MySQL.', 500);
} catch (Throwable $exception) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('Inventory API error: ' . $exception->getMessage());
    fail('Terjadi kesalahan pada server.', 500);
}
