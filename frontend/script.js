const API_URL = "../backend/api/index.php";
const PAGE_META = {
  dashboard: ["Dashboard", "Ringkasan persediaan bahan baku catering."],
  bahan: ["Data Bahan Baku", "Kelola master bahan, kategori, harga, dan batas stok minimum."],
  transaksi: ["Transaksi Stok", "Catat bahan masuk dan keluar serta lihat riwayatnya."],
  laporan: ["Laporan Inventori", "Pantau nilai persediaan, pergerakan, dan kebutuhan pengadaan."]
};
const state = {categories:[], ingredients:[], transactions:[], dashboard:null, reports:null, editingId:null, toastTimer:null};
const $ = id => document.getElementById(id);
const money = value => new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(Number(value||0));
const number = value => new Intl.NumberFormat("id-ID").format(Number(value||0));
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function showToast(message, type="success"){
  const toast=$("toast");toast.textContent=message;toast.className="toast show "+type;
  clearTimeout(state.toastTimer);state.toastTimer=setTimeout(()=>toast.className="toast",4500);
}
function setConnection(message,type="info"){
  const box=$("connectionAlert");box.textContent=message;box.className="alert alert-"+type;box.hidden=false;
}
async function api(action,{method="GET",params={},body=null}={}){
  const url=new URL(API_URL,window.location.href);url.searchParams.set("action",action);
  Object.entries(params).forEach(([key,value])=>{if(value!==""&&value!==null&&value!==undefined)url.searchParams.set(key,value);});
  const options={method,headers:{Accept:"application/json"}};
  if(body!==null){options.headers["Content-Type"]="application/json";options.body=JSON.stringify(body);}
  let response;
  try{response=await fetch(url.toString(),options);}catch(error){throw new Error("API tidak dapat dihubungi. Jalankan Apache dan MySQL, lalu buka aplikasi melalui http://localhost (bukan file:///).");}
  let payload;
  try{payload=await response.json();}catch(error){throw new Error("Respons server bukan JSON. Pastikan Apache menjalankan PHP dan alamat API benar.");}
  if(!response.ok||!payload.success)throw new Error(payload.message||"Permintaan ke server gagal.");
  return payload.data;
}
function navigate(page,updateHash=true){
  if(!PAGE_META[page])page="dashboard";
  document.querySelectorAll(".page-view").forEach(view=>view.classList.toggle("active",view.id==="page-"+page));
  document.querySelectorAll(".nav-link").forEach(link=>link.classList.toggle("active",link.dataset.page===page));
  $("pageTitle").textContent=PAGE_META[page][0];$("breadcrumbTitle").textContent=PAGE_META[page][0];$("pageSubtitle").textContent=PAGE_META[page][1];
  $("sidebar").classList.remove("open");
  if(updateHash)history.replaceState(null,"","#"+page);
  loadPage(page);
}
async function loadPage(page){
  try{
    if(page==="dashboard")await loadDashboard();
    if(page==="bahan")await loadIngredients();
    if(page==="transaksi"){await loadIngredients();await loadTransactions();}
    if(page==="laporan")await loadReports();
  }catch(error){setConnection(error.message,"error");}
}
async function loadCategories(){
  state.categories=await api("categories");
  const optionList=state.categories.map(c=>`<option value="${c.id_kategori}">${esc(c.nama_kategori)}</option>`).join("");
  $("ingredientCategory").innerHTML=optionList;
  $("ingredientCategoryFilter").innerHTML='<option value="">Semua kategori</option>'+optionList;
}
async function loadIngredients(){
  if(!state.categories.length)await loadCategories();
  state.ingredients=await api("ingredients",{params:{search:$("ingredientSearch").value,category:$("ingredientCategoryFilter").value}});
  renderIngredients();renderTransactionIngredientSelect();
}
function statusBadge(item){return Number(item.stok)<=Number(item.stok_minimum)?'<span class="status-pill status-low">Stok menipis</span>':'<span class="status-pill status-good">Tersedia</span>';}
function renderIngredients(){
  const rows=state.ingredients;
  $("ingredientTable").innerHTML=rows.length?rows.map(item=>`<tr>
    <td>${esc(item.kode_bahan)}</td><td><strong>${esc(item.nama_bahan)}</strong></td>
    <td><span class="category-pill">${esc(item.kategori)}</span></td><td>${money(item.harga)}</td>
    <td>${number(item.stok)} ${esc(item.satuan)}</td><td>${number(item.stok_minimum)} ${esc(item.satuan)}</td><td>${statusBadge(item)}</td>
    <td><div class="action-group"><button class="action-btn" data-edit="${item.id_bahan}">Edit</button><button class="action-btn delete" data-delete="${item.id_bahan}">Hapus</button></div></td></tr>`).join(""):'<tr><td colspan="8">Belum ada data bahan baku.</td></tr>';
}
function renderTransactionIngredientSelect(){
  const current=$("transactionIngredient").value;
  $("transactionIngredient").innerHTML=state.ingredients.map(item=>`<option value="${item.id_bahan}">${esc(item.nama_bahan)} — stok ${number(item.stok)} ${esc(item.satuan)}</option>`).join("");
  if(state.ingredients.some(item=>String(item.id_bahan)===current))$("transactionIngredient").value=current;
}
async function loadDashboard(){
  const data=await api("dashboard");state.dashboard=data;
  $("totalItems").textContent=number(data.total_bahan);$("totalCategories").textContent=number(data.total_kategori);
  $("lowStock").textContent=number(data.stok_menipis);$("totalTransactions").textContent=number(data.total_transaksi);
  $("inventoryValue").textContent=money(data.nilai_persediaan);
  $("dashboardLowStock").innerHTML=data.bahan_menipis.length?data.bahan_menipis.map(item=>`<tr><td>${esc(item.kode_bahan)}</td><td><strong>${esc(item.nama_bahan)}</strong></td><td>${number(item.stok)} ${esc(item.satuan)}</td><td>${number(item.stok_minimum)} ${esc(item.satuan)}</td><td>${statusBadge(item)}</td></tr>`).join(""):'<tr><td colspan="5">Tidak ada bahan dengan stok menipis.</td></tr>';
  renderRecentTransactions(data.transaksi_terbaru);
  setConnection("Terhubung ke API PHP dan database MySQL.","success");
}
function renderRecentTransactions(rows){
  $("dashboardTransactions").innerHTML=rows.length?rows.map(item=>`<div class="transaction-entry"><div class="transaction-symbol ${item.jenis==="MASUK"?"in-symbol":"out-symbol"}">${item.jenis==="MASUK"?"↓":"↑"}</div><div><strong>${esc(item.nomor_transaksi)}</strong><small>${esc(item.rincian||item.keterangan||"Transaksi inventori")} · ${esc(item.tanggal)}</small></div><span class="transaction-amount">${item.jenis==="MASUK"?"+ Masuk":"− Keluar"}</span></div>`).join(""):'<p class="muted">Belum ada riwayat transaksi.</p>';
}
async function loadTransactions(){
  state.transactions=await api("transactions");
  $("transactionTable").innerHTML=state.transactions.length?state.transactions.map(item=>`<tr><td><strong>${esc(item.nomor_transaksi)}</strong></td><td>${esc(item.tanggal)}</td><td><span class="type-pill ${item.jenis==="MASUK"?"type-in":"type-out"}">${esc(item.jenis)}</span></td><td>${esc(item.rincian||item.keterangan||"-")}</td><td>${esc(item.nama_petugas)}</td><td>${money(item.total_nilai)}</td></tr>`).join(""):'<tr><td colspan="6">Belum ada transaksi.</td></tr>';
}
async function loadReports(){
  const data=await api("reports");state.reports=data;
  const totalValue=data.kategori.reduce((sum,item)=>sum+Number(item.nilai_persediaan),0);
  $("reportValue").textContent=money(totalValue);$("reportLowStock").textContent=number(data.stok_menipis.length);
  const incoming=data.pergerakan.find(x=>x.jenis==="MASUK");const outgoing=data.pergerakan.find(x=>x.jenis==="KELUAR");
  $("reportIn").textContent=number(incoming?.jumlah_transaksi||0);$("reportOut").textContent=number(outgoing?.jumlah_transaksi||0);
  $("categoryReport").innerHTML=data.kategori.map(item=>`<div class="category-card"><h3>${esc(item.nama_kategori)}</h3><div class="category-metrics"><div><span>Jenis bahan</span><strong>${number(item.jumlah_bahan)}</strong></div><div><span>Total stok</span><strong>${number(item.total_stok)}</strong></div><div><span>Nilai stok</span><strong>${money(item.nilai_persediaan)}</strong></div></div></div>`).join("");
  $("reportLowStockTable").innerHTML=data.stok_menipis.length?data.stok_menipis.map(item=>`<tr><td>${esc(item.kode_bahan)}</td><td><strong>${esc(item.nama_bahan)}</strong></td><td>${esc(item.kategori)}</td><td>${number(item.stok)} ${esc(item.satuan)}</td><td>${number(item.stok_minimum)} ${esc(item.satuan)}</td></tr>`).join(""):'<tr><td colspan="5">Semua bahan berada di atas stok minimum.</td></tr>';
}
function openIngredientModal(item=null){
  state.editingId=item?Number(item.id_bahan):null;$("ingredientForm").reset();
  $("ingredientModalTitle").textContent=item?"Ubah Bahan Baku":"Tambah Bahan Baku";
  $("ingredientCode").value=item?.kode_bahan||"";$("ingredientName").value=item?.nama_bahan||"";
  $("ingredientCategory").value=item?.id_kategori||state.categories[0]?.id_kategori||"";
  $("ingredientUnit").value=item?.satuan||"";$("ingredientPrice").value=item?.harga||0;
  $("ingredientStock").value=item?.stok||0;$("ingredientMinimum").value=item?.stok_minimum||0;
  $("ingredientStock").disabled=!!item;
  $("ingredientStock").title=item?"Stok diubah melalui transaksi masuk/keluar.":"";
  $("ingredientModal").hidden=false;
}
function closeIngredientModal(){$("ingredientModal").hidden=true;}
async function saveIngredient(event){
  event.preventDefault();
  const payload={
    kode_bahan:$("ingredientCode").value.trim(),nama_bahan:$("ingredientName").value.trim(),
    id_kategori:Number($("ingredientCategory").value),satuan:$("ingredientUnit").value.trim(),
    harga:Number($("ingredientPrice").value),stok:Number($("ingredientStock").value),
    stok_minimum:Number($("ingredientMinimum").value)
  };
  const button=$("saveIngredientButton");button.disabled=true;
  try{
    if(state.editingId){payload.id_bahan=state.editingId;await api("ingredients",{method:"PUT",body:payload});}
    else await api("ingredients",{method:"POST",body:payload});
    closeIngredientModal();showToast(state.editingId?"Data bahan berhasil diperbarui.":"Bahan baku berhasil ditambahkan.");
    await loadIngredients();await loadDashboard();
  }catch(error){showToast(error.message,"error");}
  finally{button.disabled=false;}
}
async function deleteIngredient(id){
  const item=state.ingredients.find(x=>Number(x.id_bahan)===Number(id));
  if(!item||!confirm(`Hapus bahan "${item.nama_bahan}"? Bahan yang sudah memiliki riwayat transaksi tidak dapat dihapus.`))return;
  try{await api("ingredients",{method:"DELETE",params:{id}});showToast("Bahan baku berhasil dihapus.");await loadIngredients();await loadDashboard();}
  catch(error){showToast(error.message,"error");}
}
async function saveTransaction(event){
  event.preventDefault();
  const button=$("saveTransactionButton");button.disabled=true;
  const payload={jenis:$("transactionType").value,id_bahan:Number($("transactionIngredient").value),jumlah:Number($("transactionQuantity").value),keterangan:$("transactionNote").value.trim()};
  try{
    const result=await api("transactions",{method:"POST",body:payload});
    $("transactionForm").reset();showToast(`Transaksi ${result.nomor_transaksi} berhasil disimpan dan stok sudah diperbarui.`);
    await loadIngredients();await loadTransactions();await loadDashboard();
  }catch(error){showToast(error.message,"error");}
  finally{button.disabled=false;}
}
function exportReport(){
  if(!state.reports)return;
  const rows=[["Kategori","Jumlah Bahan","Total Stok","Nilai Persediaan"],...state.reports.kategori.map(x=>[x.nama_kategori,x.jumlah_bahan,x.total_stok,x.nilai_persediaan])];
  const csv=rows.map(row=>row.map(value=>'"'+String(value??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");
  const blob=new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8;"});const url=URL.createObjectURL(blob);
  const link=document.createElement("a");link.href=url;link.download="laporan-inventori-catering.csv";link.click();URL.revokeObjectURL(url);
}
document.querySelectorAll("[data-page]").forEach(link=>link.addEventListener("click",event=>{event.preventDefault();navigate(link.dataset.page);}));
document.querySelectorAll("[data-go]").forEach(button=>button.addEventListener("click",()=>navigate(button.dataset.go)));
$("menuToggle").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
$("addIngredientButton").addEventListener("click",async()=>{try{if(!state.categories.length)await loadCategories();openIngredientModal();}catch(error){showToast(error.message,"error");}});
$("closeIngredientModal").addEventListener("click",closeIngredientModal);$("cancelIngredientModal").addEventListener("click",closeIngredientModal);
$("ingredientModal").addEventListener("click",event=>{if(event.target===$("ingredientModal"))closeIngredientModal();});
$("ingredientForm").addEventListener("submit",saveIngredient);
$("ingredientTable").addEventListener("click",event=>{
  const edit=event.target.closest("[data-edit]");const del=event.target.closest("[data-delete]");
  if(edit){const item=state.ingredients.find(x=>Number(x.id_bahan)===Number(edit.dataset.edit));if(item)openIngredientModal(item);}
  if(del)deleteIngredient(del.dataset.delete);
});
$("ingredientSearch").addEventListener("input",()=>loadIngredients().catch(error=>showToast(error.message,"error")));
$("ingredientCategoryFilter").addEventListener("change",()=>loadIngredients().catch(error=>showToast(error.message,"error")));
$("refreshIngredients").addEventListener("click",()=>loadIngredients().catch(error=>showToast(error.message,"error")));
$("transactionForm").addEventListener("submit",saveTransaction);
$("refreshTransactions").addEventListener("click",()=>loadTransactions().catch(error=>showToast(error.message,"error")));
$("exportReport").addEventListener("click",exportReport);
$("todayLabel").textContent=new Intl.DateTimeFormat("id-ID",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(new Date());
const initialPage=location.hash.replace("#","");navigate(PAGE_META[initialPage]?initialPage:"dashboard",false);
