const WHATSAPP_NUMBER = "5522981296994";
const ADMIN_PASSWORD = "1234"; // Troque esta senha antes de publicar.
const money = n => Number(n||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
let products = [];
let cart = JSON.parse(localStorage.getItem("dm_cart") || "[]");
let category = "Todos";
let adminUnlocked = false;

async function loadProducts(){
  const saved = localStorage.getItem("dm_products");
  try {
    const response = await fetch("products.json");
    if(!response.ok) throw new Error("Não foi possível carregar products.json");
    const original = await response.json();
    products = saved ? JSON.parse(saved) : original;
  } catch(e) {
    products = saved ? JSON.parse(saved) : [];
    toast("Não foi possível carregar o catálogo. Verifique products.json.");
  }
  renderCategories(); renderProducts(); renderCart();
}
function saveProducts(){localStorage.setItem("dm_products",JSON.stringify(products));}
function saveCart(){localStorage.setItem("dm_cart",JSON.stringify(cart));}
function toast(msg){const el=document.getElementById("toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2600);}
function activeProducts(){return products.filter(p=>p.active!==false);}
function renderCategories(){
  const cats=["Todos",...new Set(activeProducts().map(p=>p.category))];
  document.getElementById("categoryTabs").innerHTML=cats.map(c=>`<button class="${c===category?"active":""}" data-category="${esc(c)}">${esc(c)}</button>`).join("");
  document.querySelectorAll("[data-category]").forEach(b=>b.onclick=()=>{category=b.dataset.category;renderCategories();renderProducts();});
}
function renderProducts(){
  const term=document.getElementById("searchInput").value.trim().toLocaleLowerCase("pt-BR");
  const list=activeProducts().filter(p=>(category==="Todos"||p.category===category)&&(`${p.name} ${p.description} ${p.category}`).toLocaleLowerCase("pt-BR").includes(term));
  document.getElementById("productsGrid").innerHTML=list.map(p=>`<article class="product-card"><div class="product-photo"><img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" onerror="this.outerHTML='<span class=&quot;photo-missing&quot;>FOTO ${String(p.id).padStart(2,"0")}</span>'"></div><div class="product-info"><h3>${esc(p.name)}</h3><p>${esc(p.description||"")}</p><div class="product-foot"><span class="price">${money(p.price)}</span><button class="add-btn" aria-label="Adicionar ${esc(p.name)}" data-add="${p.id}">+</button></div></div></article>`).join("");
  document.getElementById("emptyState").hidden=list.length>0;
  document.querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>addToCart(Number(b.dataset.add)));
}
function addToCart(id){const p=products.find(x=>x.id===id);if(!p)return;const item=cart.find(x=>x.id===id);if(item)item.qty++;else cart.push({id,qty:1});saveCart();renderCart();toast(p.name+" adicionado à sacola.");}
function changeQty(id,delta){const item=cart.find(x=>x.id===id);if(!item)return;item.qty+=delta;if(item.qty<=0)cart=cart.filter(x=>x.id!==id);saveCart();renderCart();}
function subtotal(){return cart.reduce((sum,item)=>{const p=products.find(x=>x.id===item.id);return sum+(p?Number(p.price)*item.qty:0)},0);}
function renderCart(){
  document.getElementById("cartCount").textContent=cart.reduce((s,x)=>s+x.qty,0);
  document.getElementById("cartSubtotal").textContent=money(subtotal());
  document.getElementById("checkoutSubtotal").textContent=money(subtotal());
  document.getElementById("cartItems").innerHTML=cart.length?cart.map(item=>{const p=products.find(x=>x.id===item.id);if(!p)return "";return `<div class="cart-row"><div><b>${esc(p.name)}</b><small>${money(p.price)} cada</small><small><b>${money(p.price*item.qty)}</b></small></div><div class="qty"><button data-qty="${p.id}" data-delta="-1">−</button><b>${item.qty}</b><button data-qty="${p.id}" data-delta="1">+</button></div></div>`}).join(""):'<p class="muted" style="text-align:center;padding:35px 0">Sua sacola está vazia. Escolha algo delicioso!</p>';
  document.querySelectorAll("[data-qty]").forEach(b=>b.onclick=()=>changeQty(Number(b.dataset.qty),Number(b.dataset.delta)));
}
function openCart(){document.getElementById("cartDrawer").classList.add("open");document.getElementById("cartDrawer").setAttribute("aria-hidden","false");}
function closeCart(){document.getElementById("cartDrawer").classList.remove("open");document.getElementById("cartDrawer").setAttribute("aria-hidden","true");}
function openModal(id){document.getElementById(id).classList.add("show");}
function closeModal(id){document.getElementById(id).classList.remove("show");}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}

document.getElementById("searchInput").addEventListener("input",renderProducts);
document.getElementById("cartTop").onclick=openCart;
document.getElementById("closeCart").onclick=closeCart;
document.getElementById("closeCartBackdrop").onclick=closeCart;
document.getElementById("checkoutBtn").onclick=()=>{if(!cart.length){toast("Adicione pelo menos um produto.");return;}closeCart();openModal("checkoutModal");};
document.getElementById("payment").onchange=e=>document.getElementById("changeBox").hidden=e.target.value!=="Dinheiro";
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>closeModal(b.dataset.close));
document.querySelectorAll(".modal").forEach(m=>m.addEventListener("click",e=>{if(e.target===m)closeModal(m.id)}));
document.getElementById("checkoutForm").onsubmit=e=>{
  e.preventDefault();if(!cart.length){toast("Sua sacola está vazia.");return;}
  const f=new FormData(e.target), v=Object.fromEntries(f.entries());
  const lines=cart.map(item=>{const p=products.find(x=>x.id===item.id);return p?`${item.qty}x ${p.name} — ${money(p.price*item.qty)}`:"";}).filter(Boolean);
  const notes=document.getElementById("cartNotes").value.trim();
  const total=money(subtotal());
  const msg=[
    "🍔 *NOVO PEDIDO — DELÍCIA MINEIRA*","",
    `*Cliente:* ${v.name}`,`*Telefone:* ${v.phone}`,"",
    "*ENDEREÇO*",`${v.street}, nº ${v.number}`,`*Bairro:* ${v.neighborhood}`,`*Complemento / referência:* ${v.reference||"Não informado"}`,"",
    "*PEDIDO*",...lines,"",`*Subtotal:* ${total}`,"*Entrega:* A combinar pelo atendimento",`*Pagamento:* ${v.payment}`,
    ...(v.payment==="Dinheiro"?[`*Precisa de troco:* ${v.change}`,...(v.change==="Sim"?[`*Troco para:* ${v.changeFor||"A combinar"}`]:[])]:[]),
    `*Observações:* ${notes||"Nenhuma"}`,"","Pedido enviado pelo site."
  ].join("\n");
  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`,"_blank","noopener");
  cart=[];saveCart();renderCart();e.target.reset();document.getElementById("changeBox").hidden=true;document.getElementById("cartNotes").value="";closeModal("checkoutModal");
};
document.getElementById("openAdmin").onclick=()=>{openModal("adminModal");};
document.getElementById("loginAdmin").onclick=()=>{
  if(document.getElementById("adminPassword").value!==ADMIN_PASSWORD){toast("Senha incorreta.");return;}
  adminUnlocked=true;document.getElementById("adminLogin").hidden=true;document.getElementById("adminPanel").hidden=false;renderAdmin();
};
function renderAdmin(){
  document.getElementById("adminProducts").innerHTML=products.map(p=>`<div class="admin-product"><span><b>${esc(p.name)}</b><small style="display:block;color:#888">${esc(p.category)}</small></span><input type="number" min="0" step=".01" value="${Number(p.price).toFixed(2)}" data-price="${p.id}" aria-label="Preço"><label class="active-admin" style="display:flex;align-items:center;gap:5px"><input type="checkbox" data-active="${p.id}" ${p.active!==false?"checked":""}> Ativo</label><button data-edit="${p.id}">Editar</button><button class="delete-admin" data-delete="${p.id}">Excluir</button></div>`).join("");
  document.querySelectorAll("[data-price]").forEach(el=>el.onchange=()=>{const p=products.find(x=>x.id===Number(el.dataset.price));p.price=Math.max(0,Number(el.value));saveProducts();renderProducts();renderCart();});
  document.querySelectorAll("[data-active]").forEach(el=>el.onchange=()=>{const p=products.find(x=>x.id===Number(el.dataset.active));p.active=el.checked;saveProducts();renderCategories();renderProducts();});
  document.querySelectorAll("[data-edit]").forEach(el=>el.onclick=()=>{const p=products.find(x=>x.id===Number(el.dataset.edit));const f=document.getElementById("adminProductForm");Object.entries(p).forEach(([k,v])=>{if(f.elements[k])f.elements[k].value=v??"";});f.elements.id.value=p.id;document.getElementById("adminFormTitle").textContent="Editar produto: "+p.name;f.scrollIntoView({behavior:"smooth",block:"center"});});
  document.querySelectorAll("[data-delete]").forEach(el=>el.onclick=()=>{if(confirm("Excluir este produto deste navegador?")){products=products.filter(p=>p.id!==Number(el.dataset.delete));saveProducts();renderAdmin();renderCategories();renderProducts();}});
}
document.getElementById("adminProductForm").onsubmit=async e=>{
  e.preventDefault();const f=e.currentTarget, fd=new FormData(f), id=fd.get("id");
  let image=String(fd.get("image")||"").trim();
  const file=f.elements.photoFile.files[0];
  if(file) image=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file);});
  const record={id:id?Number(id):Math.max(0,...products.map(p=>p.id))+1,name:String(fd.get("name")).trim(),category:String(fd.get("category")).trim(),description:String(fd.get("description")).trim(),price:Math.max(0,Number(fd.get("price"))),image:image||"fotos/01.jpeg",active:true};
  const index=products.findIndex(p=>p.id===record.id);if(index>=0){record.active=products[index].active!==false;products[index]=record;}else products.push(record);
  saveProducts();f.reset();document.getElementById("adminFormTitle").textContent="Adicionar produto";renderAdmin();renderCategories();renderProducts();toast("Produto salvo neste navegador.");
};
document.getElementById("cancelEdit").onclick=()=>{document.getElementById("adminProductForm").reset();document.getElementById("adminFormTitle").textContent="Adicionar produto";};
document.getElementById("exportProducts").onclick=()=>{const blob=new Blob([JSON.stringify(products,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="products.json";a.click();URL.revokeObjectURL(a.href);};
document.getElementById("adminLogout").onclick=()=>{adminUnlocked=false;document.getElementById("adminLogin").hidden=false;document.getElementById("adminPanel").hidden=true;document.getElementById("adminPassword").value="";};
document.getElementById("year").textContent=new Date().getFullYear();
loadProducts();
