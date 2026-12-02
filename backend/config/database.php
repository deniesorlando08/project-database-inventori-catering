<?php
declare(strict_types=1);

/*
 * Konfigurasi koneksi MySQL untuk XAMPP/phpMyAdmin.
 * Sesuaikan DB_USER dan DB_PASS dengan konfigurasi MySQL lokal.
 * Jangan pernah memasukkan password database produksi ke repository publik.
 */
$localConfigPath = __DIR__ . '/database.local.php';
$localConfig = is_file($localConfigPath) ? require $localConfigPath : [];
$localConfig = is_array($localConfig) ? $localConfig : [];

$host = getenv('DB_HOST') ?: ($localConfig['host'] ?? '127.0.0.1');
$port = getenv('DB_PORT') ?: ($localConfig['port'] ?? '3306');
$name = getenv('DB_NAME') ?: ($localConfig['name'] ?? 'db_inventori_catering');
$user = getenv('DB_USER') ?: ($localConfig['user'] ?? 'root');
$pass = getenv('DB_PASS') !== false ? getenv('DB_PASS') : ($localConfig['pass'] ?? '');

$dsn = "mysql:host={$host};port={$port};dbname={$name};charset=utf8mb4";

try {
    $pdo = new PDO($dsn, $user, $pass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
} catch (PDOException $exception) {
    error_log('Database connection failed: ' . $exception->getMessage());
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'success' => false,
        'message' => 'Koneksi database gagal. Periksa MySQL aktif, nama database, dan konfigurasi backend/config/database.php.',
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

return $pdo;
