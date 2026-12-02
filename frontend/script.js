const inventory = [
  {code:"BK001",name:"Tepung Terigu",category:"Bahan Kering",stock:50,min:10,unit:"KG"},
  {code:"BK002",name:"Telur Ayam",category:"Bahan Kering",stock:15,min:20,unit:"BUTIR"},
  {code:"BK003",name:"Beras",category:"Bahan Kering",stock:75,min:15,unit:"KG"},
  {code:"BB001",name:"Daging Sapi",category:"Bahan Basah",stock:20,min:5,unit:"KG"},
  {code:"BB002",name:"Ayam",category:"Bahan Basah",stock:8,min:10,unit:"KG"},
  {code:"BB003",name:"Ikan",category:"Bahan Basah",stock:15,min:5,unit:"KG"}
];
const transactions = [
  {type:"in",name:"Pembelian bahan baku",detail:"Tepung Terigu · 10 KG",date:"20 Nov 2026"},
  {type:"in",name:"Pembelian bahan baku",detail:"Telur Ayam · 20 BUTIR",date:"20 Nov 2026"},
  {type:"out",name:"Penggunaan produksi",detail:"Ayam · 3 KG",date:"21 Nov 2026"}
];
const $ = id => document.getElementById(id);
function renderInventory(){
  const term=$("searchInput").value.trim().toLowerCase();
  const category=$("categoryFilter").value;
  const rows=inventory.filter(x=>(!category||x.category===category)&&(!term||x.name.toLowerCase().includes(term)||x.code.toLowerCase().includes(term)));
  $("inventoryTable").innerHTML=rows.map(x=>`<tr><td>${x.code}</td><td><strong>${x.name}</strong></td><td><span class="category-pill">${x.category}</span></td><td>${x.stock} ${x.unit}</td><td><span class="status-pill ${x.stock<=x.min?"status-low":"status-good"}">${x.stock<=x.min?"Stok Menipis":"Tersedia"}</span></td></tr>`).join("")||'<tr><td colspan="5">Bahan tidak ditemukan.</td></tr>';
  $("totalItems").textContent=inventory.length;
  $("totalCategories").textContent=new Set(inventory.map(x=>x.category)).size;
  $("lowStock").textContent=inventory.filter(x=>x.stock<=x.min).length;
  $("totalTransactions").textContent=transactions.length;
  $("itemSelect").innerHTML=inventory.map((x,i)=>`<option value="${i}">${x.name} — stok ${x.stock} ${x.unit}</option>`).join("");
}
function renderTransactions(){
  $("transactionList").innerHTML=transactions.slice(-5).reverse().map(x=>`<div class="transaction-entry"><div class="transaction-symbol ${x.type==="in"?"in-symbol":"out-symbol"}">${x.type==="in"?"↓":"↑"}</div><div><strong>${x.name}</strong><small>${x.detail} · ${x.date}</small></div><span class="transaction-amount">${x.type==="in"?"+ Masuk":"− Keluar"}</span></div>`).join("");
}
function transact(type){
  const item=inventory[Number($("itemSelect").value)];
  const qty=Number($("quantityInput").value);
  if(!item||!Number.isInteger(qty)||qty<=0){$("formMessage").textContent="Masukkan jumlah bilangan bulat lebih dari nol.";return;}
  if(type==="out"&&qty>item.stock){$("formMessage").textContent="Stok tidak mencukupi. Transaksi dibatalkan.";return;}
  item.stock += type==="in"?qty:-qty;
  transactions.push({type,name:type==="in"?"Stok masuk":"Stok keluar",detail:item.name+" · "+qty+" "+item.unit,date:new Date().toLocaleDateString("id-ID",{day:"2-digit",month:"short",year:"numeric"})});
  $("quantityInput").value="";
  $("formMessage").textContent="Simulasi transaksi berhasil. Perubahan hanya tersimpan selama halaman terbuka.";
  renderInventory();renderTransactions();
}
function showModal(show){$("modalBackdrop").hidden=!show;}
$("searchInput").addEventListener("input",renderInventory);
$("categoryFilter").addEventListener("change",renderInventory);
$("stockIn").addEventListener("click",()=>transact("in"));
$("stockOut").addEventListener("click",()=>transact("out"));
$("addButton").addEventListener("click",()=>showModal(true));
$("closeModal").addEventListener("click",()=>showModal(false));
$("cancelModal").addEventListener("click",()=>showModal(false));
$("modalBackdrop").addEventListener("click",e=>{if(e.target===$("modalBackdrop"))showModal(false);});
$("itemForm").addEventListener("submit",e=>{
  e.preventDefault();
  const code=$("newCode").value.trim().toUpperCase();
  if(inventory.some(x=>x.code===code)){alert("Kode bahan sudah digunakan.");return;}
  const stock=Number($("newStock").value),min=Number($("newMinimum").value);
  if(!Number.isInteger(stock)||!Number.isInteger(min)||stock<0||min<0){alert("Stok dan stok minimum harus bilangan bulat non-negatif.");return;}
  inventory.push({code,name:$("newName").value.trim(),category:$("newCategory").value,unit:$("newUnit").value.trim().toUpperCase(),stock,min});
  e.target.reset();showModal(false);renderInventory();
});
$("menuToggle").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
document.querySelectorAll(".nav-link").forEach(link=>link.addEventListener("click",()=>{$("sidebar").classList.remove("open");document.querySelectorAll(".nav-link").forEach(x=>x.classList.remove("active"));link.classList.add("active");}));
$("todayLabel").textContent=new Intl.DateTimeFormat("id-ID",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(new Date());
renderInventory();renderTransactions();
