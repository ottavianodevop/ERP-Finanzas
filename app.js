(()=>{
const $=i=>document.getElementById(i),uid=()=>Math.random().toString(36).slice(2,9);
const money=n=>'$'+Math.round(n||0).toLocaleString('es-AR');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch{return d}};
const sum=a=>a.reduce((s,x)=>s+x.amount,0);

/* ═══ STORE: único lugar que lee/escribe datos (en Django se reemplaza por la API/ORM) ═══
   Modelo: months{"YYYY-MM":{fixed[],casual[],deposits[]}}, goals[] */
const cfg={name:'Yo',...load('fin_cfg',{}),clientId:'',folderId:''}; // clientId y folderId vienen de config.json
let db={months:{},goals:[],updated:0,...load('fin_data',{})};
let others=[],view=null,open=new Set(),screen='home',entryKind='fixed',token=null,tokExp=0,pushT;
const EMPTY={salary:0,fixed:[],casual:[],deposits:[]};
const cur=()=>view?view.data:db;
const mo=()=>cur().months[month]||EMPTY;
const own=()=>(db.months[month]??={salary:0,fixed:[],casual:[],deposits:[]});
const persist=()=>{db.updated=Date.now();localStorage.setItem('fin_data',JSON.stringify(db));render();clearTimeout(pushT);pushT=setTimeout(()=>token&&Date.now()<tokExp&&sync(),1500)};

/* ═══ Meses ═══ */
const n=new Date();let month=`${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,'0')}`;
const shift=(m,k)=>{const[y,x]=m.split('-').map(Number),d=new Date(y,x-1+k,1);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`};
const label=m=>{const[y,x]=m.split('-').map(Number);return new Date(y,x-1,1).toLocaleDateString('es-AR',{month:'long',year:'numeric'})};
const accum=g=>Object.entries(cur().months).filter(([k])=>k<=month).reduce((s,[,v])=>s+sum(v.deposits.filter(x=>x.goalId===g.id)),0);

/* ═══ Render ═══ */
function list(id,arr,kind){
  $(id).innerHTML=arr.length?arr.map(x=>`<div class="item"><div class="item-main"><div class="item-title">${esc(x.name)}</div>${x.cat?`<span class="chip">${esc(x.cat)}</span>`:''}</div><div class="item-amount">${money(x.amount)}</div><div class="item-actions edit"><button class="mini-btn" data-del="${kind}:${x.id}">×</button></div></div>`).join(''):'<div class="empty">Sin gastos cargados este mes</div>';
}
function render(){
  const m=mo(),d=cur(),ro=!!view;
  document.body.classList.toggle('ro',ro);
  $('mlabel').textContent=label(month);$('mlabel').classList.toggle('past',month!==`${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,'0')}`);
  $('who').textContent=ro?'FINANZAS DE '+view.name.toUpperCase():'CONTROL FINANCIERO';
  const f=sum(m.fixed),c=sum(m.casual);
  const sv=sum(m.deposits),sal=m.salary||0,av=sal-f-c-sv;$('salary').textContent=money(sal);$('tFixed').textContent=money(f);$('tSave').textContent=money(sv);$('tCasual').textContent=money(c);$('tAvail').textContent=money(av);$('tAvail').classList.toggle('neg',av<0);$('dFixed').textContent=money(f);$('dSave').textContent=money(sv);$('dCasual').textContent=money(c);$('salChip').textContent='Sueldo '+money(sal);
  $('viewer').classList.toggle('hidden',!others.length);
  $('viewSel').innerHTML=`<option value="">Mis finanzas (${esc(cfg.name)})</option>`+others.map((o,i)=>`<option value="${i}" ${view===o?'selected':''}>${esc(o.name)}</option>`).join('');
  list('fixedList',m.fixed,'fixed');list('casualList',m.casual,'casual');
  const [cy,cx]=month.split('-').map(Number);
  $('goalList').innerHTML=d.goals.length?d.goals.map(g=>{
    const a=accum(g),p=Math.min(100,Math.round(a/g.target*100));
    const [y,x]=g.deadline?g.deadline.slice(0,7).split('-').map(Number):[0,0];
    const left=g.deadline?Math.max(1,(y-cy)*12+x-cx+1):0,need=a<g.target&&left?(g.target-a)/left:0;
    return `<div class="item"><div class="item-main"><div class="item-title">${esc(g.name)}</div><div class="item-sub">Meta ${money(g.target)}${g.deadline?' · plazo '+g.deadline.slice(0,7):''}</div><div class="goal-progress"><i style="width:${p}%"></i></div><div class="goal-meta"><span>${money(a)} acumulados (${p}%)</span><span>${a>=g.target?'¡Cumplida!':need?'~'+money(need)+'/mes':''}</span></div></div><div class="item-actions edit"><button class="mini-btn" data-del="goal:${g.id}">×</button></div></div>`;
  }).join(''):'<div class="empty">Sin objetivos todavía</div>';
  $('depList').innerHTML=m.deposits.length?m.deposits.map(x=>`<div class="item"><div class="item-main"><div class="item-title">${esc(d.goals.find(g=>g.id===x.goalId)?.name||'(objetivo eliminado)')}</div></div><div class="item-amount positive">+${money(x.amount)}</div><div class="item-actions edit"><button class="mini-btn" data-del="dep:${x.id}">×</button></div></div>`).join(''):'<div class="empty">Sin aportes este mes</div>';
  $('depGoal').innerHTML=db.goals.map(g=>`<option value="${g.id}">${esc(g.name)}</option>`).join('');
  ['home','entry','detail'].forEach(k=>$(k).classList.toggle('hidden',screen!==k));
  document.querySelectorAll('.acc').forEach(a=>a.classList.toggle('open',open.has(a.dataset.sec)));
  document.querySelectorAll('[data-go]').forEach(b=>b.classList.toggle('on',open.has(b.dataset.go)));
  $('dMonth').textContent=label(month);
}

/* ═══ Eventos ═══ */
document.querySelectorAll('[data-toggle]').forEach(b=>b.onclick=()=>$(b.dataset.toggle).classList.toggle('hidden'));
$('salBtn').onclick=()=>{$('salIn').value=mo().salary||'';$('salForm').classList.toggle('hidden')};
$('salForm').onsubmit=e=>{e.preventDefault();if(view)return;own().salary=+$('salIn').value||0;$('salForm').classList.add('hidden');persist()};
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{const k=b.dataset.go;open.has(k)?open.delete(k):open.add(k);render()});
const show=(id,on)=>$(id).classList.toggle('hidden',!on);
function setSav(m){show('goalForm',entryKind==='savings'&&m==='goal');show('depForm',entryKind==='savings'&&m==='dep');$('segDep').classList.toggle('on',m==='dep');$('segGoal').classList.toggle('on',m==='goal')}
function openEntry(k){
  if(view){screen='detail';open.add(k);render();return}
  entryKind=k;screen='entry';
  $('entryTitle').textContent={fixed:'Gasto fijo',savings:'Ahorro',casual:'Gasto ocasional'}[k];
  show('fxForm',k==='fixed');show('csForm',k==='casual');show('savSeg',k==='savings');
  render();setSav(db.goals.length?'dep':'goal');scrollTo(0,0);
}
document.querySelectorAll('[data-entry]').forEach(b=>b.onclick=()=>openEntry(b.dataset.entry));
document.querySelectorAll('[data-screen]').forEach(b=>b.onclick=()=>{screen=b.dataset.screen;render();scrollTo(0,0)});
$('segDep').onclick=()=>setSav('dep');$('segGoal').onclick=()=>setSav('goal');
$('mlabel').onclick=()=>{$('mpick').value=month;try{$('mpick').showPicker()}catch{}};
$('mpick').onchange=e=>{if(e.target.value){month=e.target.value;render()}};
$('prev').onclick=()=>{month=shift(month,-1);render()};
$('next').onclick=()=>{month=shift(month,1);render()};
$('viewSel').onchange=e=>{view=e.target.value===''?null:others[+e.target.value];render()};
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-del]');if(!b||view)return;
  const[k,id]=b.dataset.del.split(':');
  if(k==='goal'){db.goals=db.goals.filter(g=>g.id!==id);Object.values(db.months).forEach(v=>v.deposits=v.deposits.filter(x=>x.goalId!==id))}
  else{const m=own();m[k==='dep'?'deposits':k]=m[k==='dep'?'deposits':k].filter(x=>x.id!==id)}
  persist();
});
document.querySelectorAll('form[data-kind]').forEach(f=>f.onsubmit=e=>{
  e.preventDefault();if(view)return;
  const v=Object.fromEntries(new FormData(f)),a=+v.amount||0,k=f.dataset.kind;
  if(k==='goal'){const g={id:uid(),name:v.name,target:+v.target,deadline:v.deadline};db.goals.push(g);if(a>0)own().deposits.push({id:uid(),goalId:g.id,amount:a})}
  else if(k==='dep'){if(!v.goalId)return;own().deposits.push({id:uid(),goalId:v.goalId,amount:a})}
  else own()[k].push({id:uid(),name:v.name,cat:v.cat,amount:a});
  f.reset();screen='home';persist();
});
$('copyPrev').onclick=()=>{
  const p=db.months[shift(month,-1)];
  if(!p||!p.fixed.length)return alert('No hay gastos fijos en el mes anterior.');
  const m=own();p.fixed.forEach(x=>m.fixed.push({...x,id:uid()}));persist();
};

/* ═══ Exportar ═══ */
const heads={Resumen:['Concepto','Monto'],Fijos:['Item','Categoría','Monto'],Ocasionales:['Item','Categoría','Monto'],Ahorros:['Motivo','Monto'],Objetivos:['Motivo','Meta','Acumulado','Plazo']};
function rows(){const m=mo(),d=cur(),f=sum(m.fixed),c=sum(m.casual),sv=sum(m.deposits);return{
  Resumen:[['Sueldo',m.salary||0],['Fijos',f],['Ocasionales',c],['Ahorrado',sv],['Disponible',(m.salary||0)-f-c-sv]],
  Fijos:m.fixed.map(x=>[x.name,x.cat||'',x.amount]),
  Ocasionales:m.casual.map(x=>[x.name,x.cat||'',x.amount]),
  Ahorros:m.deposits.map(x=>[d.goals.find(g=>g.id===x.goalId)?.name||'(eliminado)',x.amount]),
  Objetivos:d.goals.map(g=>[g.name,g.target,accum(g),g.deadline||''])}}
const XLSX_URL='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js',PDF_URL='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',ATB_URL='https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.5.28/jspdf.plugin.autotable.min.js',GIS_URL='https://accounts.google.com/gsi/client';
/* Las librerías externas se cargan solo cuando se necesitan; sin internet hay alternativa local */
const libs={};
const loadLib=u=>libs[u]??=new Promise((ok,no)=>{const e=document.createElement('script');e.src=u;e.onload=ok;e.onerror=()=>{delete libs[u];no(new Error('offline'))};document.head.appendChild(e)});
const download=(name,text,type)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
$('xlsBtn').onclick=async()=>{
  const r=rows();
  try{await loadLib(XLSX_URL);const wb=XLSX.utils.book_new();for(const k in r)XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([heads[k],...r[k]]),k);XLSX.writeFile(wb,`finanzas_${month}.xlsx`)}
  catch{const q=v=>`"${String(v).replace(/"/g,'""')}"`;
    download(`finanzas_${month}.csv`,'\ufeff'+Object.keys(r).map(k=>k+'\n'+[heads[k],...r[k]].map(x=>x.map(q).join(';')).join('\n')).join('\n\n'),'text/csv');
    setStatus('Sin internet: descargué un CSV (se abre en Excel)')}
};
$('pdfBtn').onclick=async()=>{
  try{
    await loadLib(PDF_URL);await loadLib(ATB_URL);
    const doc=new jspdf.jsPDF(),r=rows();doc.setFontSize(16);doc.text('Finanzas · '+label(month),14,18);let y=26;
    for(const k in r){if(!r[k].length)continue;doc.setFontSize(11);doc.text(k,14,y);
      doc.autoTable({startY:y+3,head:[heads[k]],body:r[k].map(x=>x.map(v=>typeof v==='number'?money(v):v)),headStyles:{fillColor:[34,40,34],textColor:[245,197,24]}});
      y=doc.lastAutoTable.finalY+10;if(y>260){doc.addPage();y=20}}
    doc.save(`finanzas_${month}.pdf`);
  }catch{setStatus('Sin internet: elegí "Guardar como PDF" en la impresión');window.print()}
};

/* ═══ Respaldo local (JSON en tu dispositivo) ═══ */
$('updBtn').onclick=async()=>{try{for(const r of await navigator.serviceWorker.getRegistrations())await r.unregister();for(const k of await caches.keys())await caches.delete(k)}catch{}location.reload()};
$('bkBtn').onclick=()=>download(`finanzas_${slug(cfg.name)}_${new Date().toISOString().slice(0,10)}.json`,JSON.stringify({name:cfg.name,...db},null,2),'application/json');
$('restoreIn').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  try{const d=JSON.parse(await f.text());if(!d.months||!d.goals)throw 0;
    if(!confirm('Esto reemplaza los datos guardados en este dispositivo. ¿Continuar?'))return;
    db={months:d.months,goals:d.goals,updated:Date.now()};persist();setStatus('Copia restaurada','ok')}
  catch{alert('El archivo no es una copia válida.')}
  e.target.value='';
};

/* ═══ Google Drive (carpeta compartida) ═══ */
const D='https://www.googleapis.com/drive/v3/files',U='https://www.googleapis.com/upload/drive/v3/files';
const slug=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'yo';
const fname=()=>`finanzas_${slug(cfg.name)}.json`;
const folder=()=>(cfg.folderId.match(/folders\/([\w-]+)/)||[,cfg.folderId.trim()])[1];
const setStatus=(t,cls='')=>{for(const i of['status','status2']){$(i).textContent=t;$(i).className=cls}};
function auth(){return new Promise((ok,no)=>{
  if(token&&Date.now()<tokExp)return ok(token);
  if(!cfg.clientId||!cfg.folderId)return no(new Error('Falta Client ID o carpeta (pestaña Datos)'));
  loadLib(GIS_URL).then(()=>{
  google.accounts.oauth2.initTokenClient({client_id:cfg.clientId,scope:'https://www.googleapis.com/auth/drive',
    callback:r=>{if(r.error)return no(new Error(r.error));token=r.access_token;tokExp=Date.now()+(r.expires_in-60)*1000;ok(token)}
  }).requestAccessToken({prompt:token?'':'consent'});
  }).catch(()=>no(new Error('Sin internet')));
})}
async function g(url,opt={}){const t=await auth(),r=await fetch(url,{...opt,headers:{Authorization:'Bearer '+t,...(opt.headers||{})}});if(!r.ok)throw new Error('Drive error '+r.status);return r}
const find=async q=>(await(await g(`${D}?q=${encodeURIComponent(q)}&fields=files(id,name)&pageSize=50`)).json()).files;
async function sync(){
  if(!navigator.onLine)return setStatus('Sin internet · tus datos están guardados en este dispositivo','err');
  setStatus('Sincronizando…');
  try{
    const f=folder(),mine=(await find(`'${f}' in parents and name='${fname()}' and trashed=false`))[0];
    if(mine){const rem=await(await g(`${D}/${mine.id}?alt=media`)).json();
      if((rem.updated||0)>(db.updated||0)){db={months:rem.months||{},goals:rem.goals||[],updated:rem.updated};localStorage.setItem('fin_data',JSON.stringify(db))}}
    const body=JSON.stringify({name:cfg.name,...db});
    if(mine)await g(`${U}/${mine.id}?uploadType=media`,{method:'PATCH',headers:{'Content-Type':'application/json'},body});
    else{const b='b'+uid(),meta=JSON.stringify({name:fname(),parents:[f],mimeType:'application/json'});
      await g(`${U}?uploadType=multipart`,{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+b},body:`--${b}\r\nContent-Type: application/json\r\n\r\n${meta}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${b}--`})}
    const prev=view?.name;others=[];
    for(const o of await find(`'${f}' in parents and name contains 'finanzas_' and trashed=false`)){
      if(o.name===fname())continue;const d=await(await g(`${D}/${o.id}?alt=media`)).json();
      others.push({name:d.name||o.name.replace(/^finanzas_|\.json$/g,''),data:{months:d.months||{},goals:d.goals||[]}})}
    view=others.find(o=>o.name===prev)||null;
    $('badge').textContent='● drive';setStatus('Sincronizado '+new Date().toLocaleTimeString('es-AR',{hour:'2-digit',minute:'2-digit'}),'ok');render();
  }catch(e){setStatus(e.message,'err')}
}
$('syncBtn').onclick=()=>$('syncDlg').showModal();
$('closeDlg').onclick=()=>$('syncDlg').close();
$('syncDlg').addEventListener('click',e=>{if(e.target===$('syncDlg'))$('syncDlg').close()});
$('saveCfg').onclick=()=>{
  cfg.name=$('cfgName').value.trim()||'Yo';
  localStorage.setItem('fin_cfg',JSON.stringify({name:cfg.name}));render();
  if(cfg.clientId&&cfg.folderId)sync();else setStatus('Nombre guardado · falta completar config.json','err');
};
$('cfgName').value=cfg.name==='Yo'?'':cfg.name;
render();
navigator.storage?.persist?.();
fetch('config.json').then(r=>r.json()).then(c=>{cfg.clientId=(c.clientId||'').trim();cfg.folderId=(c.folderId||'').trim();if(cfg.clientId&&cfg.folderId){setStatus('Solo local · Drive opcional: tocá Sincronizar');if(navigator.onLine)loadLib(GIS_URL).catch(()=>{})}}).catch(()=>{});
})();
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'))navigator.serviceWorker.register('sw.js').catch(()=>{});
{const q=new URLSearchParams(location.search).get('add');if(['fixed','savings','casual'].includes(q))openEntry(q)}
