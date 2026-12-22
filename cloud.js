(()=>{
if(!window.firebase||!window.FIREBASE_CONFIG?.apiKey)return;
firebase.initializeApp(window.FIREBASE_CONFIG);
const auth=firebase.auth(),db=firebase.firestore(),names=['products','sales','costs'],button=$('#login');
db.enablePersistence().catch(()=>{});
let root=null,stops=[],known={};
const clean=o=>JSON.parse(JSON.stringify(o));
const messages={'auth/operation-not-allowed':'Firebase ยังไม่ได้เปิดใช้การเข้าสู่ระบบด้วยอีเมลและรหัสผ่าน','auth/invalid-email':'รูปแบบอีเมลไม่ถูกต้อง','auth/user-not-found':'ไม่พบบัญชีนี้ ลองสร้างบัญชีก่อน','auth/wrong-password':'รหัสผ่านไม่ถูกต้อง','auth/invalid-credential':'อีเมลหรือรหัสผ่านไม่ถูกต้อง','auth/email-already-in-use':'อีเมลนี้มีบัญชีแล้ว ลองเข้าสู่ระบบ','auth/weak-password':'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร','auth/too-many-requests':'ลองใหม่ภายหลัง เนื่องจากมีการลองเข้าสู่ระบบหลายครั้ง'};const fail=e=>{console.error(e);toast(messages[e.code]||('ซิงก์ไม่สำเร็จ: '+(e.code||e.message)))};
function push(){
  if(!root)return;
  const ops=[];
  for(const n of names){
    const now=new Map(state[n].map(x=>{x.createdAt??=Date.now();return[x.id,JSON.stringify(x)]}));
    now.forEach((v,id)=>{if(known[n].get(id)!==v)ops.push(b=>b.set(root.collection(n).doc(id),JSON.parse(v)))});
    known[n].forEach((v,id)=>{if(!now.has(id))ops.push(b=>b.delete(root.collection(n).doc(id)))});
    known[n]=now;
  }
  const units=JSON.stringify(state.units);
  if(known.units!==units){known.units=units;ops.push(b=>b.set(root.collection('meta').doc('units'),{list:clean(state.units)}))}
  for(let i=0;i<ops.length;i+=10){const b=db.batch();ops.slice(i,i+10).forEach(f=>f(b));b.commit().catch(fail)}
}
const save=()=>{try{localStorage.setItem(STORE_KEY,JSON.stringify(state))}catch{}render()};
function listen(){
  for(const n of names)stops.push(root.collection(n).onSnapshot(q=>{
    const old=new Map(state[n].map(x=>[x.id,x]));
    state[n]=q.docs.map(d=>Object.assign(old.get(d.id)||{},d.data())).sort((a,b)=>b.createdAt-a.createdAt);
    known[n]=new Map(state[n].map(x=>[x.id,JSON.stringify(x)]));save();
  },fail));
  stops.push(root.collection('meta').doc('units').onSnapshot(d=>{if(d.exists){state.units=d.data().list;known.units=JSON.stringify(state.units);save()}},fail));
}
auth.onAuthStateChanged(async user=>{
  stops.forEach(s=>s());stops=[];root=null;
  const email=$('#userEmail');email.hidden=!user;email.textContent=user?.email||'';button.textContent=user?'ออกจากระบบ':'เข้าสู่ระบบ';
  if(!user)return;
  try{
    const ref=db.collection('users').doc(user.uid),meta=await ref.collection('meta').doc('units').get();
    if(!meta.exists&&meta.metadata.fromCache)throw Error('ต้องต่ออินเทอร์เน็ตในการซิงก์ครั้งแรก');
    const owner=localStorage.getItem('khaidee-owner');
    known={products:new Map(),sales:new Map(),costs:new Map()};
    if(!meta.exists){
      if((owner&&owner!==user.uid)||!confirm('อัปโหลดข้อมูลในเครื่องนี้ขึ้นบัญชี '+user.email+' หรือไม่? (ยกเลิก = เริ่มบัญชีว่าง)'))names.forEach(n=>state[n]=[]);
      root=ref;push();
    }else{
      try{localStorage.setItem('khaidee-before-sync',JSON.stringify(state))}catch{}
      root=ref;
    }
    localStorage.setItem('khaidee-owner',user.uid);listen();
  }catch(e){fail(e)}
});
const authForm=$('#emailAuthForm');authForm.addEventListener('submit',async e=>{e.preventDefault();try{await auth.signInWithEmailAndPassword($('#authEmail').value.trim(),$('#authPassword').value);closeDialog('authDialog');authForm.reset()}catch(err){fail(err)}});$('#createAccount').onclick=async()=>{try{await auth.createUserWithEmailAndPassword($('#authEmail').value.trim(),$('#authPassword').value);closeDialog('authDialog');authForm.reset()}catch(err){fail(err)}};$('#resetPassword').onclick=async()=>{const email=$('#authEmail').value.trim();if(!email){toast('กรอกอีเมลก่อนเพื่อรับลิงก์ตั้งรหัสผ่านใหม่');$('#authEmail').focus();return}try{await auth.sendPasswordResetEmail(email);toast('ส่งลิงก์ตั้งรหัสผ่านใหม่แล้ว');}catch(err){fail(err)}};
window.onPersist=push;
button.hidden=false;
button.onclick=()=>auth.currentUser?auth.signOut():openDialog('authDialog');
})();
