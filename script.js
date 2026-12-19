// Smart Parking Management System - script.js

// ---------- LOGIN / LOGOUT / SETTINGS / MULTI-ADMIN ----------
function getAdmins(){
  try{
    let list = JSON.parse(localStorage.getItem('parking_admins') || 'null');
    if(Array.isArray(list) && list.length){ return list; }
    // Migrate old single admin (parking_user / parking_pass) or default
    let u = localStorage.getItem('parking_user') || 'admin';
    let p = localStorage.getItem('parking_pass') || 'admin123';
    list = [{user:u, pass:p}];
    try{ localStorage.setItem('parking_admins', JSON.stringify(list)); }catch(e){}
    return list;
  }catch(e){ return [{user:'admin', pass:'admin123'}]; }
}
function saveAdmins(list){
  try{ localStorage.setItem('parking_admins', JSON.stringify(list)); }catch(e){}
  // Keep legacy keys in sync with first admin
  try{ if(list[0]){ localStorage.setItem('parking_user', list[0].user); localStorage.setItem('parking_pass', list[0].pass); } }catch(e){}
}
function getCurrentAdminName(){
  try{ return sessionStorage.getItem('parking_login_user') || getAdmins()[0].user; }catch(e){ return 'admin'; }
}
function getVehiclesKey(){ return 'parking_data_' + getCurrentAdminName(); }
function getVehiclesKeyFor(u){ return 'parking_data_' + u; }
function loadVehiclesForCurrentAdmin(){
  let key = getVehiclesKey();
  try{
    let stored = localStorage.getItem(key);
    if(stored !== null){ let arr = JSON.parse(stored); if(Array.isArray(arr)) return arr; }
    // First time for this admin - copy old shared data as starting point, then it becomes separate
    let old = JSON.parse(localStorage.getItem('parking_v2') || 'null');
    if(Array.isArray(old) && old.length){
      try{ localStorage.setItem(key, JSON.stringify(old)); }catch(e){}
      return old;
    }
  }catch(e){}
  return [];
}
function getSavedLogin(){
  let admins = getAdmins();
  let cur = getCurrentAdminName();
  let found = admins.find(a=>a.user===cur) || admins[0];
  return {user: found.user, pass: found.pass};
}
function doLogin(){
  let u = document.getElementById('loginUser').value.trim();
  let p = document.getElementById('loginPass').value;
  let admins = getAdmins();
  if(!u){ let m=document.getElementById('loginMsg'); m.textContent='Enter username'; m.className='alert show error'; return; }
  if(!p){ let m=document.getElementById('loginMsg'); m.textContent='Enter password'; m.className='alert show error'; return; }
  let found = admins.find(a=>a.user===u && a.pass===p);
  if(found){
    try{ sessionStorage.setItem('parking_logged_in','yes'); sessionStorage.setItem('parking_login_user', u); }catch(e){}
    document.getElementById('loginMsg').className='alert';
    document.getElementById('loginPass').value='';
    showApp(u);
  } else {
    let m=document.getElementById('loginMsg'); m.textContent='Wrong Username or Password!'; m.className='alert show error';
  }
}
function showApp(user){
  document.getElementById('loginPage').style.display='none';
  document.getElementById('appWrap').style.display='block';
  let name = user || getCurrentAdminName();
  document.getElementById('welcomeUser').textContent='👤 ' + name + ' ▼';
  if(document.getElementById('settingsUser')) document.getElementById('settingsUser').value=name;
  if(document.getElementById('adminCurrent')) document.getElementById('adminCurrent').value=name;
  renderAdminList();
  renderAdminSwitchList();
  try{ vehicles = loadVehiclesForCurrentAdmin(); }catch(e){}
  goHome();
  renderAll();
}
function doLogout(){
  try{ sessionStorage.removeItem('parking_logged_in'); sessionStorage.removeItem('parking_login_user'); }catch(e){}
  document.getElementById('appWrap').style.display='none';
  document.getElementById('loginPage').style.display='flex';
  document.getElementById('loginUser').value='';
  document.getElementById('loginPass').value='';
  document.getElementById('loginMsg').textContent='Logged out. Login again.';
  document.getElementById('loginMsg').className='alert show success';
}
function goHome(){
  let btn = document.querySelectorAll('nav button')[0];
  showPage('dashboard', btn);
}
function changePassword(){
  let oldP = document.getElementById('oldPass').value;
  let newP = document.getElementById('newPass').value;
  let conf = document.getElementById('confirmPass').value;
  let msg = document.getElementById('settingsMsg');
  let admins = getAdmins();
  let cur = getCurrentAdminName();
  let me = admins.find(a=>a.user===cur);
  if(!oldP || !newP || !conf){ msg.textContent='Fill all fields.'; msg.className='alert show error'; return; }
  if(!me || oldP !== me.pass){ msg.textContent='Current password is wrong.'; msg.className='alert show error'; return; }
  if(newP.length < 4){ msg.textContent='New password must be at least 4 characters.'; msg.className='alert show error'; hideAdminMsgSoon(); return; }
  if(newP !== conf){ msg.textContent='New password and Confirm password do not match.'; msg.className='alert show error'; hideAdminMsgSoon(); return; }
  me.pass = newP;
  saveAdmins(admins);
  document.getElementById('oldPass').value=''; document.getElementById('newPass').value=''; document.getElementById('confirmPass').value='';
  msg.textContent='✅ Password changed! Login with new password next time.';
  msg.className='alert show success';
  setTimeout(()=>{ msg.className='alert'; },4000);
}
function hideAdminMsgSoon(){ setTimeout(()=>{ let mm=document.getElementById('adminMsg'); if(mm){ mm.textContent=''; mm.className='alert'; } }, 3000); }
function addNewAdmin(){
  let newU = document.getElementById('newAdminUser').value.trim();
  let newP = document.getElementById('newAdminPass').value;
  let conf = document.getElementById('newAdminConfirm').value;
  let msg = document.getElementById('adminMsg');
  if(!newU || !newP || !conf){ msg.textContent='Fill all fields.'; msg.className='alert show error'; hideAdminMsgSoon(); return; }
  if(newU.length < 3){ msg.textContent='Admin username must be at least 3 characters.'; msg.className='alert show error'; hideAdminMsgSoon(); return; }
  if(newP.length < 4){ msg.textContent='New password must be at least 4 characters.'; msg.className='alert show error'; hideAdminMsgSoon(); return; }
  if(newP !== conf){ msg.textContent='New password and Confirm password do not match.'; msg.className='alert show error'; hideAdminMsgSoon(); return; }
  let admins = getAdmins();
  if(admins.some(a=>a.user.toLowerCase()===newU.toLowerCase())){ msg.textContent='This username already exists.'; msg.className='alert show error'; hideAdminMsgSoon(); return; }
  admins.push({user:newU, pass:newP});
  saveAdmins(admins);
  try{ localStorage.setItem(getVehiclesKeyFor(newU), JSON.stringify([])); }catch(e){}
  document.getElementById('newAdminUser').value=''; document.getElementById('newAdminPass').value=''; document.getElementById('newAdminConfirm').value='';
  msg.textContent='✅ New Admin ' + newU + ' added successfully'; msg.className='alert show success'; hideAdminMsgSoon();
  msg.className='alert show success';
  renderAdminList();
  setTimeout(()=>{ msg.className='alert'; },4000);
}
let pendingDeleteAdmin = null;
function deleteAdmin(username){ askDeleteAdmin(username); }
function askDeleteAdmin(username){
  let cur = getCurrentAdminName();
  let m = document.getElementById('adminMsg');
  if(username === cur){ m.textContent='You cannot delete your own account.'; m.className='alert show error'; return; }
  if(getAdmins().length <= 1){ m.textContent='At least 1 admin must remain.'; m.className='alert show error'; return; }
  pendingDeleteAdmin = username;
  document.getElementById('delAdminName').textContent = username;
  document.getElementById('delAdminPass').value = '';
  document.getElementById('delAdminBox').style.display = 'block';
  setTimeout(()=>{ document.getElementById('delAdminPass').focus(); },50);
}
function cancelDeleteAdmin(){
  pendingDeleteAdmin = null;
  document.getElementById('delAdminBox').style.display = 'none';
  document.getElementById('delAdminPass').value = '';
}
function confirmDeleteAdmin(){
  if(!pendingDeleteAdmin) return;
  let username = pendingDeleteAdmin;
  let pw = document.getElementById('delAdminPass').value;
  let m = document.getElementById('adminMsg');
  if(!pw){ m.textContent='Enter your password to delete admin.'; m.className='alert show error'; setTimeout(()=>{ m.textContent=''; m.className='alert'; }, 3000); return; }
  let admins = getAdmins();
  let target = admins.find(a=>a.user===username);
  if(!target || pw !== target.pass){ m.textContent='Wrong password! Admin not deleted.'; m.className='alert show error'; setTimeout(()=>{ m.textContent=''; m.className='alert'; }, 3000); return; }
  admins = admins.filter(a=>a.user!==username);
  saveAdmins(admins);
  try{ localStorage.removeItem(getVehiclesKeyFor(username)); }catch(e){}
  pendingDeleteAdmin = null;
  document.getElementById('delAdminBox').style.display = 'none';
  document.getElementById('delAdminPass').value = '';
  renderAdminList();
  renderAdminSwitchList();
  m.textContent=username + ' deleted.'; m.className='alert show success'; setTimeout(()=>{ m.textContent=''; m.className='alert'; }, 3000);
}
function renderAdminList(){
  let el = document.getElementById('adminList');
  if(!el) return;
  let admins = getAdmins();
  let cur = getCurrentAdminName();
  el.innerHTML = '';
  admins.forEach(a=>{
    let div = document.createElement('div');
    div.className='admin-row';
    let isMe = a.user===cur;
    div.innerHTML = '<span>👤 <b>'+a.user+'</b>'+(isMe?'<span class="admin-you">You</span>':'')+'</span>' + (isMe?'':'<button class="admin-del" onclick="deleteAdmin(\''+a.user+'\')">Delete</button>');
    el.appendChild(div);
  });
}

let switchTarget = null;
function toggleAdminSwitch(e){
  if(e) e.stopPropagation();
  let box = document.getElementById('adminSwitchBox');
  let isOpen = box.style.display !== 'none';
  if(isOpen){ box.style.display='none'; return; }
  document.getElementById('adminSwitchLogin').style.display='none';
  document.getElementById('switchMsg').className='alert';
  switchTarget = null;
  renderAdminSwitchList();
  box.style.display='block';
}
function renderAdminSwitchList(){
  let el = document.getElementById('adminSwitchList');
  if(!el) return;
  let admins = getAdmins();
  let cur = getCurrentAdminName();
  el.innerHTML='';
  admins.forEach(a=>{
    let div = document.createElement('div');
    div.className='switch-row'+(a.user===cur?' active':'');
    div.innerHTML='<span>👤 <b>'+a.user+'</b>'+(a.user===cur?' <span class="admin-you">You</span>':'')+'</span>'+(a.user===cur?'<span style="font-size:12px;color:#166534;font-weight:700">✓ Current</span>':'<button class="switch-btn" onclick="event.stopPropagation();selectSwitchAdmin(\''+a.user+'\')">Switch</button>');
    div.onclick=(ev)=>{ ev.stopPropagation(); selectSwitchAdmin(a.user); };
    el.appendChild(div);
  });
}
function selectSwitchAdmin(username){
  let cur = getCurrentAdminName();
  if(username===cur){ document.getElementById('adminSwitchBox').style.display='none'; return; }
  switchTarget = username;
  document.getElementById('switchTargetName').textContent=username;
  document.getElementById('switchPass').value='';
  document.getElementById('switchMsg').className='alert';
  document.getElementById('adminSwitchLogin').style.display='block';
  setTimeout(()=>{ document.getElementById('switchPass').focus(); },50);
}
function doFastSwitch(){
  if(!switchTarget) return;
  let p = document.getElementById('switchPass').value;
  let msg = document.getElementById('switchMsg');
  if(!p){ msg.textContent='Enter password'; msg.className='alert show error'; return; }
  let admins = getAdmins();
  let found = admins.find(a=>a.user===switchTarget && a.pass===p);
  if(!found){ msg.textContent='Wrong Password!'; msg.className='alert show error'; return; }
  try{ sessionStorage.setItem('parking_logged_in','yes'); sessionStorage.setItem('parking_login_user', switchTarget); }catch(e){}
  document.getElementById('adminSwitchBox').style.display='none';
  document.getElementById('adminSwitchLogin').style.display='none';
  document.getElementById('switchPass').value='';
  switchTarget=null;
  showApp(found.user);
}
document.addEventListener('click', function(e){
  let box=document.getElementById('adminSwitchBox');
  let wrap=document.querySelector('.admin-switch-wrap');
  if(box && box.style.display!=='none' && wrap && !wrap.contains(e.target)){ box.style.display='none'; }
});

function checkAuthOnLoad(){
  let logged = false;
  try{ logged = sessionStorage.getItem('parking_logged_in') === 'yes'; }catch(e){}
  let user = getCurrentAdminName();
  if(logged){ showApp(user); }
  else {
    document.getElementById('loginPage').style.display='flex';
    document.getElementById('appWrap').style.display='none';
    document.getElementById('loginUser').value='';
  }
}

let vehicles = loadVehiclesForCurrentAdmin();
if(vehicles.length===0){
  // Only seed demo data on very first run - new admins start empty with 50 free slots
  let hasAnyData = false;
  try{ for(let i=0;i<localStorage.length;i++){ if(localStorage.key(i) && localStorage.key(i).indexOf('parking_data_')===0){ hasAnyData=true; break; } } }catch(e){}
  let hasOld = false;
  try{ hasOld = !!JSON.parse(localStorage.getItem('parking_v2') || 'null'); }catch(e){}
  if(!hasAnyData && !hasOld){
    let now = new Date();
    let mk = (id,plate,owner,type,slot,hrs,phone)=>{ let e=new Date(now.getTime()-hrs*3600000); return {id,plate,owner,type,slot,entry:e.toISOString(),exit:null,charges:0,status:'Parked',phone} };
    vehicles=[mk('PKT-1001','LEA-123','XYZ','Car',5,2,'0300-1111111'),mk('PKT-1002','GG-456','Ayesha Khan','Bike',12,1,'0300-2222222'),mk('PKT-1003','LXR-789','Ali Raza','Truck',32,3,'0300-3333333'),mk('PKT-1004','LEB-321','Fatima Noor','Electric Car',45,1.5,'0300-4444444'),mk('PKT-1005','GG-999','Hamza Ali','Car',8,4,'0300-5555555'),mk('PKT-1006','LEA-555','Sara Ahmed','Bike',15,0.5,'0300-6666666'),mk('PKT-1007','LHR-777','Usman Malik','Bus',40,2,'0300-7777777'),mk('PKT-1008','GG-111','Mahnoor','Car',3,1,'0300-8888888')];
    save();
  }
}
function save(){ try{localStorage.setItem(getVehiclesKey(), JSON.stringify(vehicles));}catch(e){} }
function rates(t){ if(t==='Bike') return 50; if(t==='Car') return 100; if(t==='Truck') return 200; if(t==='Bus') return 250; if(t==='Electric Car') return 120; if(t==='Emergency') return 0; return 100; }
function fmt(d){ return new Date(d).toLocaleString('en-PK',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}); }
function showPage(id,btn){ document.querySelectorAll('.section').forEach(s=>s.classList.remove('active')); document.getElementById(id).classList.add('active'); document.querySelectorAll('nav button').forEach(b=>b.classList.remove('active')); if(btn) btn.classList.add('active'); renderAll(); }
function showMsg(id,txt,ok){ let el=document.getElementById(id); el.textContent=txt; el.className='alert show '+(ok?'success':'error'); setTimeout(()=>{el.className='alert'},4000); }
function freeSlot(){ for(let i=2;i<=50;i++){ if(!vehicles.some(v=>v.slot===i && v.status==='Parked')) return i; } if(!vehicles.some(v=>v.slot===1 && v.status==='Parked')) return 1; return null; }
function isSlotFree(s){ return !vehicles.some(v=>v.slot===s && v.status==='Parked'); }
function recommendSlot(type){ if(type==='Emergency'){ if(isSlotFree(1)) return 1; return freeSlot(); } if(type==='Electric Car'){ for(let i=44;i<=50;i++){ if(isSlotFree(i)) return i; } } if(type==='Truck'||type==='Bus'){ for(let i=31;i<=43;i++){ if(isSlotFree(i)) return i; } } if(type==='Bike'){ for(let i=2;i<=20;i++){ if(isSlotFree(i)) return i; } } if(type==='Car'){ for(let i=2;i<=30;i++){ if(isSlotFree(i)) return i; } } return freeSlot(); }
function updateSlotReco(){ let sel=document.getElementById('vtype'); let el=document.getElementById('slotReco'); if(!sel||!el) return; let t=sel.value; let s=recommendSlot(t); if(!s){ el.innerHTML='⚠️ Parking Full! Koi slot khaali nahi.'; return; } let note=t==='Emergency'?'Priority Slot 1 - FREE':t==='Electric Car'?'Electric Charging Area (44-50)':(t==='Truck'||t==='Bus')?'Large Slot Area (31-43)':t==='Bike'?'Small Slot Area (2-20)':'Standard Slot (2-30)'; el.innerHTML='💡 Recommended Slot: <b>Slot '+s+'</b> • '+note; }
function normPhone(s){ return (s||'').replace(/\D/g,''); }
function receiptUrl(v){ try{ let data={id:v.id,plate:v.plate,owner:v.owner,type:v.type,slot:v.slot,entry:v.entry,exit:v.exit||null,charges:v.charges||0,status:v.status,charged:!!v.charged}; let b64=btoa(unescape(encodeURIComponent(JSON.stringify(data)))); let base=(window.location.href||'').split('?')[0].split('#')[0]; return base+'?receipt='+encodeURIComponent(b64); }catch(e){ return v.id+' | '+v.plate+' | Slot '+v.slot; } }
function qrUrl(v){ return 'https://api.qrserver.com/v1/create-qr-code/?size=120x120&data='+encodeURIComponent(receiptUrl(v)); }
function calcBill(v, charged){ let entry=new Date(v.entry); let now=v.exit?new Date(v.exit):new Date(); let hrs=Math.max(1, Math.ceil((now-entry)/3600000)); let base=hrs*rates(v.type); let extra=(v.type==='Electric Car' && charged)?50:0; return {hrs:hrs, base:base, extra:extra, total:base+extra, entry:entry, now:now}; }
function openReceiptWindow(inner){ doPrint(inner); }
function doPrint(inner){ let pa=document.getElementById('printArea'); if(!pa) return; pa.innerHTML='<div class="receipt-box">'+inner+'</div>'; document.body.classList.add('printing'); setTimeout(function(){ window.print(); setTimeout(function(){ document.body.classList.remove('printing'); pa.innerHTML=''; }, 400); }, 120); }
let qrReceiptData=null;
function decodeReceiptParam(){ try{ let p=new URLSearchParams(window.location.search); let r=p.get('receipt'); if(!r) return null; let json=decodeURIComponent(escape(atob(decodeURIComponent(r)))); return JSON.parse(json); }catch(e){ return null; } }
function showQRReceipt(){ let data=decodeReceiptParam(); if(!data) return; qrReceiptData=data; let v={id:data.id,plate:data.plate,owner:data.owner,type:data.type,slot:data.slot,entry:data.entry,exit:data.exit||null,charges:data.charges||0,charged:!!data.charged,status:data.status||'Parked'}; let isExit=v.status==='Exited'; let b=calcBill(v, !!v.charged); let inner=receiptInner(v, isExit, b, !!v.charged); let overlay=document.getElementById('qrReceiptOverlay'); let content=document.getElementById('qrReceiptContent'); if(overlay&&content){ content.innerHTML='<div class="receipt-box">'+inner+'</div>'; overlay.style.display='flex'; } }
function printQRReceipt(){ if(!qrReceiptData) return; let d=qrReceiptData; let v={id:d.id,plate:d.plate,owner:d.owner,type:d.type,slot:d.slot,entry:d.entry,exit:d.exit||null,charges:d.charges||0,charged:!!d.charged,status:d.status||'Parked'}; let b=calcBill(v, !!v.charged); doPrint(receiptInner(v, v.status==='Exited', b, !!v.charged)); }
function closeQRReceipt(){ let o=document.getElementById('qrReceiptOverlay'); if(o) o.style.display='none'; try{ let url=window.location.href.split('?')[0]; window.history.replaceState({},'',url); }catch(e){} qrReceiptData=null; }
function receiptInner(v, isExit, b, charged){ let rows='<tr><td>Ticket ID</td><td><b>'+v.id+'</b></td></tr><tr><td>Owner</td><td><b>'+v.owner+'</b></td></tr><tr><td>Vehicle</td><td><b>'+v.plate+' - '+v.type+'</b></td></tr><tr><td>Slot</td><td><b>'+v.slot+'</b></td></tr><tr><td>Entry</td><td><b>'+fmt(b.entry)+'</b></td></tr>'; if(isExit){ rows+='<tr><td>Exit</td><td><b>'+fmt(b.now)+'</b></td></tr><tr><td>Total Hours</td><td><b>'+b.hrs+' hour(s)</b></td></tr><tr><td>Rate</td><td><b>Rs. '+rates(v.type)+' / hr</b></td></tr>'; if(b.extra) rows+='<tr><td>Charging Fee</td><td><b>Rs. 50</b></td></tr>'; rows+='<tr><td>Total Paid</td><td><b>Rs. '+b.total+'</b></td></tr>'; } else { rows+='<tr><td>Rate</td><td><b>'+(v.type==='Emergency'?'FREE - Emergency Priority':'Rs. '+rates(v.type)+' / hr')+'</b></td></tr><tr><td>Status</td><td><b>Parked - Pay on Exit</b></td></tr>'; } return '<h2>🅿️ Smart Parking</h2><p class=c>Digital Parking Receipt</p><table>'+rows+'</table><img src="'+qrUrl(v)+'"><p class=c style="font-size:12px;color:#888">Thank you! Drive Safe.</p>'; }
function printReceiptFor(id){ let v=vehicles.find(x=>x.id===id); if(!v) return; let isExit=v.status==='Exited'; let b=calcBill(v, !!v.charged); openReceiptWindow(receiptInner(v, isExit, b, !!v.charged)); }
function printExitBill(){ if(!currentExit) return; let v=currentExit; let b=calcBill(v, currentExitCharged); openReceiptWindow(receiptInner(v, true, b, currentExitCharged)); }
function parkVehicle(){
  let owner=document.getElementById('owner').value.trim();
  let plate=document.getElementById('plate').value.trim().toUpperCase();
  let type=document.getElementById('vtype').value;
  let phone=document.getElementById('phone').value.trim();
  if(!owner||!plate){ showMsg('parkMsg','Please enter Owner Name and Vehicle Plate.',false); return; }
  if(vehicles.some(v=>v.plate===plate && v.type===type && v.status==='Parked')){ showMsg('parkMsg','This vehicle ('+plate+' - '+type+') is already parked!',false); return; }
  let slot=recommendSlot(type); if(!slot){ showMsg('parkMsg','Parking Full! No slot available.',false); return; }
  let id='PKT-'+(1000+vehicles.length+1+Math.floor(Math.random()*10));
  let entry=new Date();
  let rec={id,plate,owner,type,slot,entry:entry.toISOString(),exit:null,charges:0,status:'Parked',phone};
  vehicles.unshift(rec); save();
  document.getElementById('slotInput').value='Slot '+slot;
  document.getElementById('ticketBox').innerHTML='<div class="bill"><div><span>Ticket ID</span><b>'+id+'</b></div><div><span>Owner</span><b>'+owner+'</b></div><div><span>Vehicle</span><b>'+plate+' - '+type+'</b></div><div><span>Slot</span><b>'+slot+'</b></div><div><span>Entry Time</span><b>'+fmt(entry)+'</b></div><div><span>Rate</span><b>'+(type==='Emergency'?'FREE - Emergency Priority':'Rs. '+rates(type)+' / hour')+'</b></div></div><div class="qr-box"><img src="'+qrUrl(rec)+'"></div><p style="margin-top:10px;color:#16a34a;font-weight:700">✅ Vehicle Parked Successfully!</p><button class="btn2" onclick="printReceiptFor(\''+id+'\')">🖨️ Print Receipt</button>'; updateSlotReco();
  showMsg('parkMsg','Vehicle parked! Slot '+slot+' | Ticket '+id,true);
  document.getElementById('owner').value=''; document.getElementById('plate').value='';
  renderAll();
}
let currentExit=null;
let currentExitCharged=false;
function searchExit(){
  let q=document.getElementById('searchExit').value.trim().toUpperCase();
  if(!q){ showMsg('exitMsg','Enter Plate, Ticket ID or Phone',false); return; }
  let qPhone=normPhone(q);
  let matches=vehicles.filter(x=>((x.plate===q||x.id===q||(qPhone && normPhone(x.phone)===qPhone)) && x.status==='Parked'));
  if(!matches.length){ showMsg('exitMsg','Vehicle not found or already exited.',false); document.getElementById('billBox').innerHTML='<p>Not found. Check All Records.</p>'; return; }
  if(matches.length>1){ let list=matches.map(m=>'<button class="btn2" style="margin:4px 4px 0 0" onclick="setCurrentExitById(\''+m.id+'\')">'+m.plate+' - '+m.type+' • Slot '+m.slot+' • '+m.id+'</button>').join(''); document.getElementById('billBox').innerHTML='<p style="font-weight:700">Same plate ki '+matches.length+' gariyan parked hain. Kis ko exit karna hai?</p>'+list; return; }
  let v=matches[0];
  currentExit=v;
  currentExitCharged=false;
  renderExitBill();
}
function setCurrentExitById(id){ let v=vehicles.find(x=>x.id===id && x.status==='Parked'); if(!v) return; currentExit=v; currentExitCharged=false; renderExitBill(); }
function renderExitBill(){
  if(!currentExit) return;
  let v=currentExit;
  let entry=new Date(v.entry); let now=new Date(); let hrs=Math.max(1, Math.ceil((now-entry)/3600000));
  let base=hrs*rates(v.type); let extra=(v.type==='Electric Car' && currentExitCharged)?50:0; let total=base+extra;
  let chargeQ = '';
  if(v.type==='Electric Car'){
    chargeQ = '<div style="margin-top:12px;padding:12px;background:#fff7ed;border:1px dashed #f97316;border-radius:10px"><b>Car Charged?</b><div style="display:flex;gap:8px"><button class="btn2" style="background:'+(currentExitCharged?'#16a34a':'#0f172a')+'" onclick="setCharging(true)">✅ Yes, Charged (+ Rs. 50)</button><button class="btn3" style="background:'+(!currentExitCharged?'#16a34a':'#e2e8f0')+'" onclick="setCharging(false)">❌ No, Not Charged</button></div><p style="font-size:13px;margin-top:8px">Selected: <b>'+(currentExitCharged?'Yes - Charging Rs. 50 added':'No - No charging fee')+'</b></p></div>';
  }
  let overstayHtml = hrs>=6 ? '<div style="padding:10px;background:#fee2e2;border:1px solid #f87171;border-radius:9px;font-weight:700;color:#991b1b;margin-bottom:10px">⚠️ Overstay! Ye gari '+hrs+' ghante se parked hai (6+ hours).</div>' : '';
  let emergHtml = v.type==='Emergency' ? '<div style="padding:10px;background:#dbeafe;border:1px solid #93c5fd;border-radius:9px;font-weight:700;color:#1e40af;margin-bottom:10px">🚑 Emergency Vehicle - FREE Priority Parking</div>' : '';
  document.getElementById('billBox').innerHTML=overstayHtml+emergHtml+'<div class="bill"><div><span>Ticket</span><b>'+v.id+'</b></div><div><span>Vehicle</span><b>'+v.plate+' - '+v.type+'</b></div><div><span>Owner</span><b>'+v.owner+'</b></div><div><span>Slot</span><b>'+v.slot+'</b></div><div><span>Entry</span><b>'+fmt(entry)+'</b></div><div><span>Exit</span><b>'+fmt(now)+'</b></div><div><span>Total Hours</span><b>'+hrs+' hour(s)</b></div><div><span>Rate</span><b>'+(v.type==='Emergency'?'FREE':'Rs. '+rates(v.type)+' / hr')+'</b></div>'+(extra?'<div><span>Charging Fee</span><b>Rs. 50</b></div>':'')+'<div><span>Total Bill</span><b>Rs. '+total+'</b></div></div>'+chargeQ+'<div class="qr-box"><img src="'+qrUrl(v)+'"></div><div style="display:flex;gap:8px;margin-top:12px"><button class="btn" style="margin-top:0" onclick="payExit('+total+','+hrs+')">Pay Rs. '+total+' & Exit</button><button class="btn2" onclick="printExitBill()">🖨️ Print Receipt</button></div>';
}
function setCharging(val){ currentExitCharged = !!val; renderExitBill(); }
function payExit(total,hrs){
  if(!currentExit) return;
  let exitedId = currentExit.id; let exitedSlot = currentExit.slot;
  currentExit.charged = currentExitCharged; currentExit.status='Exited'; currentExit.exit=new Date().toISOString(); currentExit.charges=total;
  save(); document.getElementById('billBox').innerHTML='<p style="color:#16a34a;font-weight:800;font-size:16px">✅ Payment Successful! Vehicle Exited.</p><p style="margin-top:8px">Slot '+exitedSlot+' is now free. Total Paid: Rs. '+total+'</p><div style="display:flex;gap:8px;margin-top:12px"><button class="btn2" onclick="undoExit(\''+exitedId+'\')">↩ Undo Exit - Park Again</button><button class="btn2" onclick="printReceiptFor(\''+exitedId+'\')">🖨️ Print Receipt</button></div>';
  currentExit=null; renderAll();
}
function undoExit(id){
  let v = vehicles.find(x=>x.id===id);
  if(!v || v.status!=='Exited') return;
  let occupied = vehicles.some(x=>x.id!==id && x.slot===v.slot && x.status==='Parked');
  if(occupied){
    let ns = freeSlot();
    if(!ns){ alert('No free slot to restore this vehicle.'); return; }
    v.slot = ns;
  }
  v.status='Parked'; v.exit=null; v.charges=0;
  save(); renderAll();
  document.getElementById('billBox').innerHTML='<p style="color:#16a34a;font-weight:800;font-size:16px">↩ Exit reversed! Vehicle is Parked again.</p><p style="margin-top:8px">'+v.plate+' - Slot '+v.slot+' • Entry: '+fmt(v.entry)+'</p>';
}
function renderSlots(){
  let g=document.getElementById('slotsGrid'); g.innerHTML='';
  for(let i=1;i<=50;i++){
    let v=vehicles.find(x=>x.slot===i && x.status==='Parked');
    let d=document.createElement('div');
    if(v){ d.className='slot '+(v.type==='Electric Car'?'elec':'occ'); d.innerHTML='Slot '+i+'<small>'+v.plate+'</small>'; d.onclick=()=>{ document.getElementById('slotDetail').innerHTML='<div class="card"><b>Slot '+i+' - Occupied</b><p style="margin-top:6px">'+v.owner+' | '+v.plate+' | '+v.type+'<br>Entry: '+fmt(v.entry)+' | Ticket: '+v.id+'</p><button class="btn2" style="margin-top:10px" onclick="quickExit(\''+v.id+'\')">Exit This Vehicle</button></div>'; }; }
    else { let isElec=(i>=44&&i<=50); let isEmer=(i===1); d.className='slot '+(isElec?'elec':(isEmer?'emerg':'free')); d.innerHTML='Slot '+i+'<small>'+(isElec?'Electric':(isEmer?'Emergency':'Available'))+'</small>'; d.onclick=()=>{ document.getElementById('slotInput').value='Slot '+i; showPage('park',document.querySelectorAll('nav button')[1]); document.getElementById('slotDetail').innerHTML=''; }; }
    g.appendChild(d);
  }
}
function quickExit(q){ document.getElementById('searchExit').value=q; showPage('exit',document.querySelectorAll('nav button')[2]); searchExit(); }
function renderRecords(){
  let q=(document.getElementById('searchRec').value||'').toUpperCase();
  let f=document.getElementById('filterRec').value;
  let body=document.getElementById('recordsBody'); body.innerHTML='';
  vehicles.filter(v=>{
    let matchQ=!q||v.plate.includes(q)||v.owner.toUpperCase().includes(q)||v.id.includes(q)||normPhone(v.phone).includes(normPhone(q));
    let matchF=f==='All'||v.status===f||v.type===f;
    return matchQ&&matchF;
  }).forEach(v=>{
    let tr=document.createElement('tr');
    let hrsP = v.status==='Parked' ? Math.floor((new Date()-new Date(v.entry))/3600000) : 0; let overBadge = (v.status==='Parked' && hrsP>=6) ? ' <span class="badge overstay">Overstay '+hrsP+'h</span>' : '';
    tr.innerHTML='<td><b>'+v.id+'</b></td><td>'+v.plate+'</td><td>'+v.owner+'</td><td>'+v.type+'</td><td>'+v.slot+'</td><td>'+fmt(v.entry)+'</td><td>'+(v.exit?fmt(v.exit):'-')+'</td><td><span class="badge '+(v.status==='Parked'?'parked':'exited')+'">'+v.status+'</span>'+overBadge+'</td><td>Rs. '+(v.charges||0)+'</td><td>'+(v.status==='Parked'?'<button class="btn2" onclick="quickExit(\''+v.id+'\')">Exit</button>':'<button class="btn2" onclick="undoExit(\''+v.id+'\')">↩ Undo</button>')+' <button class="btn2" onclick="printReceiptFor(\''+v.id+'\')">🧾 Receipt</button> <button class="btn3" onclick="delRec(\''+v.id+'\')">Delete</button></td>';
    body.appendChild(tr);
  });
  if(body.innerHTML==='') body.innerHTML='<tr><td colspan="10" style="text-align:center;padding:20px">No records found</td></tr>';
}
function delRec(id){ vehicles=vehicles.filter(v=>v.id!==id); save(); renderAll(); }
function addDemo(){ let types=['Car','Bike','Truck','Bus','Electric Car']; let names=['Bilal','Zainab','Danish','Hira','Saad']; let n=names[Math.floor(Math.random()*names.length)]; let plate='LEA-'+Math.floor(100+Math.random()*900); let slot=freeSlot(); if(!slot){alert('Parking Full');return;} vehicles.unshift({id:'PKT-'+(2000+vehicles.length),plate,owner:n,type:types[Math.floor(Math.random()*types.length)],slot,entry:new Date().toISOString(),exit:null,charges:0,status:'Parked',phone:'0300-0000000'}); save(); renderAll(); }
function resetAll(){ if(confirm('Reset all data for this admin only?')){ vehicles=[]; try{ localStorage.setItem(getVehiclesKey(), JSON.stringify([])); }catch(e){} renderAll(); } }

function selectPrice(el, name, rate){
  document.querySelectorAll('.price').forEach(p=>p.classList.remove('selected'));
  el.classList.add('selected');
}

function renderAll(){
  let parked=vehicles.filter(v=>v.status==='Parked');
  let avail=50-parked.length;
  let rev=vehicles.filter(v=>v.status==='Exited').reduce((s,v)=>s+(v.charges||0),0);
  document.getElementById('statAvail').textContent=avail;
  document.getElementById('statOcc').textContent=parked.length;
  document.getElementById('statRev').textContent='Rs. '+rev;
  document.getElementById('statToday').textContent=vehicles.length;
  document.getElementById('repRev').textContent='Rs. '+rev;
  document.getElementById('repTotal').textContent=vehicles.length;
  document.getElementById('repParked').textContent=parked.length;
  let counts={}; vehicles.forEach(v=>counts[v.type]=(counts[v.type]||0)+1);
  let top=Object.keys(counts).sort((a,b)=>counts[b]-counts[a])[0]||'Car';
  document.getElementById('repTop').textContent=top;
  let lowEl=document.getElementById('lowAlert'); if(lowEl){ if(avail===0){ lowEl.style.display='block'; lowEl.className='low-alert danger'; lowEl.textContent='🚨 Parking Full! Koi slot khaali nahi.'; } else if(avail<=5){ lowEl.style.display='block'; lowEl.className='low-alert warn'; lowEl.textContent='⚠️ Low Availability! Sirf '+avail+' slots bachay hain.'; } else { lowEl.style.display='none'; } }
  document.getElementById('repText').textContent='Total '+vehicles.length+' vehicles have used this parking. '+parked.length+' are currently parked and '+avail+' slots are free. Total revenue collected is Rs. '+rev+'. Most popular vehicle type is '+top+'.';
  let bars=document.getElementById('typeBars'); bars.innerHTML='';
  ['Car','Bike','Truck','Bus','Electric Car','Emergency'].forEach(t=>{ let c=counts[t]||0; let pct=vehicles.length?Math.round(c/vehicles.length*100):0; bars.innerHTML+='<div style="margin-bottom:10px"><div style="display:flex;justify-content:space-between;font-size:13px"><b>'+t+'</b><span>'+c+' ('+pct+'%)</span></div><div style="height:8px;background:#e2e8f0;border-radius:10px;overflow:hidden;margin-top:4px"><div style="width:'+pct+'%;height:100%;background:#f97316"></div></div></div>'; });
  let rec=document.getElementById('recentList'); rec.innerHTML='';
  vehicles.slice(0,5).forEach(v=>{ let oh=v.status==='Parked'?Math.floor((new Date()-new Date(v.entry))/3600000):0; let ob=(v.status==='Parked' && oh>=6)?' <span class="badge overstay">Overstay</span>':''; rec.innerHTML+='<div style="padding:8px 0;border-bottom:1px solid #f1f5f9;font-size:13px"><b>'+v.plate+'</b> - '+v.type+' • Slot '+v.slot+' • <span class="badge '+(v.status==='Parked'?'parked':'exited')+'">'+v.status+'</span>'+ob+'<br><small style="color:#64748b">'+v.owner+' • '+fmt(v.entry)+'</small></div>'; });
  try{ updateSlotReco(); }catch(e){}
  renderSlots(); renderRecords();
}
setInterval(()=>{ let el=document.getElementById('clock'); if(el) el.textContent=new Date().toLocaleString('en-PK',{weekday:'short',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',second:'2-digit'}); },1000);
renderAll();
checkAuthOnLoad();
setTimeout(function(){ try{ showQRReceipt(); }catch(e){} }, 80);
