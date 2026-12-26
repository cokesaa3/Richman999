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
  const a=range(),methods=['เงินสด','โอนเงิน','อื่น ๆ'],top={},daily={};
  a.forEach(s=>{
    top[s.name]=(top[s.name]||0)+s.qty;
    const d=daily[s.date]||(daily[s.date]={date:s.date,count:0,qty:0,total:0,profit:0});
    d.count+=1;d.qty+=Number(s.qty||0);d.total+=Number(s.total||0);d.profit+=profit(s);
  });
  const fmtDate=d=>new Date(d+'T00:00:00').toLocaleDateString('th-TH',{weekday:'short',day:'numeric',month:'short',year:'numeric'});
  const dailyList=Object.values(daily).sort((x,y)=>y.date.localeCompare(x.date));
  const dailyHtml=dailyList.length?dailyList.map(d=>`<div class="product-row daily-row"><div class="product-details"><b>${escapeHtml(fmtDate(d.date))}</b><small>${d.count} รายการ · ${d.qty} ชิ้น · กำไรขั้นต้น ${baht(d.profit)}</small></div><div class="product-price">${baht(d.total)}</div></div>`).join(''):'<div class="empty-state">ไม่มีข้อมูลในช่วงวันที่นี้</div>';
  $('#reportBody').innerHTML=rows([['ยอดขายรวม',baht(sum(a,s=>s.total))],['กำไรขั้นต้น',baht(sum(a,profit))],...methods.map(m=>[m,baht(sum(a.filter(s=>s.method===m),s=>s.total))])])+'<h3 class="report-section-title">สรุปยอดขายรายวัน</h3><div class="daily-summary-list">'+dailyHtml+'</div><h3 class="report-section-title">สินค้าขายดี</h3>'+rows(Object.entries(top).sort((x,y)=>y[1]-x[1]).slice(0,10).map(([k,v])=>[k,v+' ชิ้น']));
};
$('#q').oninput=$('#cat').onchange=$('#from').onchange=$('#to').onchange=()=>render();
$('#from').value=todayKey().slice(0,8)+'01';$('#to').value=todayKey();
$('#csv').onclick=()=>{
  const cell=v=>{let t=String(v??'');if(typeof v==='string'&&/^[=+\-@]/.test(t))t="'"+t;return `"${t.replace(/"/g,'""')}"`};
  const data=[['วันที่','เวลา','สินค้า','topping','จำนวน','ยอดขาย','กำไรขั้นต้น','ช่องทาง'],...range().map(s=>[s.date,new Date(s.createdAt).toLocaleTimeString('th-TH'),s.name,(s.toppings||[]).map(t=>t.name).join(', '),s.qty,s.total,profit(s),s.method])];
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+data.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv'}));a.download=`sales-${$('#from').value}-${$('#to').value}.csv`;a.click();
};

if(state.sales.some(s=>s.image)){state.sales.forEach(s=>delete s.image);persist()}else render();
