const LOW=5;let cart=[];
const extra=t=>(t||[]).reduce((n,x)=>n+Number(x.price||0),0);
const profit=s=>s.total-(Number(s.cost||0)+(s.toppings||[]).reduce((n,x)=>n+Number(x.cost||0),0))*s.qty;
const sum=(a,f)=>a.reduce((n,x)=>n+f(x),0);
window.matchProduct=p=>p.name.toLowerCase().includes($('#q').value.trim().toLowerCase())&&(!$('#cat').value||p.category===$('#cat').value);
const range=()=>state.sales.filter(s=>s.date>=$('#from').value&&s.date<=$('#to').value);
const rows=a=>a.map(([k,v])=>`<div class="product-row"><div class="product-details"><b>${escapeHtml(k)}</b></div><div class="product-price">${v}</div></div>`).join('')||'<div class="empty-state">ไม่มีข้อมูลในช่วงวันที่นี้</div>';
for(const [id,label] of [['dayProfit','กำไรขั้นต้นวันนี้'],['monthProfit','กำไรขั้นต้นเดือนนี้']])$('#statsGrid').insertAdjacentHTML('beforeend',`<article class="stat-card"><div class="stat-top"><span>${label}</span></div><strong id="${id}"></strong><small>ยอดขายหักต้นทุนสินค้า</small></article>`);
const baseRender=render;
render=function(){
  const cats=[...new Set(state.products.map(p=>p.category).filter(Boolean))],cur=$('#cat').value;
  $('#cat').innerHTML='<option value="">ทุกหมวดหมู่</option>'+cats.map(c=>`<option>${escapeHtml(c)}</option>`).join('');
  $('#cat').value=cats.includes(cur)?cur:'';
  baseRender();
  const day=todayKey();
  $('#dayProfit').textContent=baht(sum(state.sales.filter(s=>s.date===day),profit));
  $('#monthProfit').textContent=baht(sum(state.sales.filter(s=>s.date.startsWith(day.slice(0,7))),profit));
  const low=state.products.filter(p=>p.stock<=LOW);
  $('#lowStock').hidden=view!=='dashboard'||!low.length;
  $('#lowStock').textContent='สต็อกใกล้หมด: '+low.map(p=>`${p.name} (${p.stock})`).join(', ');
  $('#search').hidden=!['dashboard','products'].includes(view);
  const isReport=view==='report';
  $('#report').hidden=!isReport;$('.content-grid').style.display=isReport?'none':'';
  if(!isReport)return;
  $('#pageTitle').textContent='รายงาน';$('#pageSubtitle').textContent='สรุปยอดขายตามช่วงวันที่';
  $('#statsGrid').style.display='none';$('#addProductOpen').style.display='none';
  const a=range(),methods=['เงินสด','โอนเงิน','อื่น ๆ'],top={};
  a.forEach(s=>top[s.name]=(top[s.name]||0)+s.qty);
  $('#reportBody').innerHTML=rows([['ยอดขายรวม',baht(sum(a,s=>s.total))],['กำไรขั้นต้น',baht(sum(a,profit))],...methods.map(m=>[m,baht(sum(a.filter(s=>s.method===m),s=>s.total))])])+'<h3>สินค้าขายดี</h3>'+rows(Object.entries(top).sort((x,y)=>y[1]-x[1]).slice(0,10).map(([k,v])=>[k,v+' ชิ้น']));
};
$('#q').oninput=$('#cat').onchange=$('#from').onchange=$('#to').onchange=()=>render();
$('#from').value=todayKey().slice(0,8)+'01';$('#to').value=todayKey();
$('#csv').onclick=()=>{
  const cell=v=>{let t=String(v??'');if(typeof v==='string'&&/^[=+\-@]/.test(t))t="'"+t;return `"${t.replace(/"/g,'""')}"`};
  const data=[['วันที่','เวลา','สินค้า','topping','จำนวน','ยอดขาย','กำไรขั้นต้น','ช่องทาง'],...range().map(s=>[s.date,new Date(s.createdAt).toLocaleTimeString('th-TH'),s.name,(s.toppings||[]).map(t=>t.name).join(', '),s.qty,s.total,profit(s),s.method])];
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+data.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv'}));a.download=`sales-${$('#from').value}-${$('#to').value}.csv`;a.click();
};
function renderCart(){
  const total=sum(cart,c=>c.total);
  $('#cartOpen').hidden=!cart.length;$('#cartOpen').textContent=`ตะกร้า ${sum(cart,c=>c.qty)} ชิ้น ${baht(total)}`;
  $('#cartList').innerHTML=cart.map((c,i)=>`<div class="saved-topping-row"><span>${escapeHtml(c.name)} × ${c.qty} ${escapeHtml(c.toppings.map(t=>t.name).join(', '))}</span><b>${baht(c.total)}</b><button type="button" data-i="${i}" aria-label="นำออก">×</button></div>`).join('')+`<p><b>รวม ${baht(total)}</b></p>`;
}
$('#confirmSale').textContent='ใส่ตะกร้า';
$('#confirmSale').onclick=()=>{
  const p=selectedProduct;
  if(sum(cart.filter(c=>c.productId===p.id),c=>c.qty)+saleQty>p.stock){toast('สต็อกไม่พอ');return}
  cart.push({productId:p.id,name:p.name,icon:p.icon||iconFor(p.name),price:p.price,cost:Number(p.cost)||0,toppings:selectedToppings.map(t=>({...t})),qty:saleQty,total:(p.price+extra(selectedToppings))*saleQty});
  closeDialog('saleDialog');renderCart();toast('ใส่ตะกร้าแล้ว');
};
$('#cartOpen').onclick=()=>openDialog('cartDialog');
$('#cartList').onclick=e=>{const b=e.target.closest('[data-i]');if(b){cart.splice(+b.dataset.i,1);renderCart()}};
$('#checkout').onclick=()=>{
  if(!cart.length)return;
  const short=cart.find(c=>(state.products.find(p=>p.id===c.productId)?.stock??0)<sum(cart.filter(x=>x.productId===c.productId),x=>x.qty));
  if(short){toast('สต็อกไม่พอ: '+short.name);return}
  const orderId=crypto.randomUUID(),method=$('#cartMethod').value,total=sum(cart,c=>c.total);
  cart.forEach(c=>{state.products.find(p=>p.id===c.productId).stock-=c.qty;state.sales.push({...c,id:crypto.randomUUID(),orderId,method,date:todayKey(),createdAt:Date.now()})});
  cart=[];renderCart();closeDialog('cartDialog');persist();toast('บันทึกการขายแล้ว '+baht(total));
};
if(state.sales.some(s=>s.image)){state.sales.forEach(s=>delete s.image);persist()}else render();
