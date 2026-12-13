/* ===== App: utilidades ===== */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const clone=o=>o==null?o:JSON.parse(JSON.stringify(o));
const NF1=new Intl.NumberFormat('es-CL',{maximumFractionDigits:1}),NF0=new Intl.NumberFormat('es-CL',{maximumFractionDigits:0});
const nf=n=>NF1.format(n),nf0=n=>NF0.format(Math.round(n));
const pnum=s=>{if(s==null||s==='')return null;const n=parseFloat(String(s).replace(',','.'));return isFinite(n)?n:null};
const pint=s=>{const n=pnum(s);return n==null?null:Math.max(0,Math.round(n))};
const p2=n=>String(n).padStart(2,'0');
const dkey=t=>{const d=new Date(t);return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())};
const mkey=t=>{const d=new Date(t);return d.getFullYear()+'-'+p2(d.getMonth()+1)};
const sod=t=>{const d=new Date(t);d.setHours(0,0,0,0);return d.getTime()};
const wstart=t=>{const d=new Date(sod(t));d.setDate(d.getDate()-((d.getDay()+6)%7));return d.getTime()};
const dow=t=>(new Date(t).getDay()+6)%7+1;
const DN=['L','M','X','J','V','S','D'],DNL=['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'];
const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const fdate=(t,o)=>new Date(t).toLocaleDateString('es-CL',o||{weekday:'short',day:'numeric',month:'short'});
const ftime=t=>new Date(t).toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit',hour12:false});
const pl=(n,a,b)=>n+' '+(n===1?a:b);
const fwhen=t=>{const d=new Date(t),n=new Date(),y=new Date(n);y.setDate(n.getDate()-1);const sd=(a,b)=>a.toDateString()===b.toDateString();return(sd(d,n)?'hoy':sd(d,y)?'ayer':'el '+fdate(t,{weekday:'long'}))+' a las '+ftime(t)};
const fdur=ms=>{const s=Math.max(0,Math.round(ms/1000)),h=s/3600|0,m=(s%3600)/60|0,x=s%60;return h?h+':'+p2(m)+':'+p2(x):m+':'+p2(x)};
const fmin=ms=>{const m=Math.max(1,Math.round(ms/6e4));return m>=60?(m/60|0)+' h '+p2(m%60)+' min':m+' min'};
const ago=t=>{const d=Math.round((sod(Date.now())-sod(t))/864e5);return d<=0?'hoy':d===1?'ayer':d<7?'hace '+d+' días':d<35?'hace '+Math.round(d/7)+' sem.':'hace '+Math.max(1,Math.round(d/30))+' meses'};
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const SA=!(window.claude&&window.claude.use),APPV=window.APPV||'',TABS=['rut','ex','pro','his'];
const SWOK=SA&&'serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1'),NTOK=SWOK&&'Notification' in window;
const IC={rot:'<path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4.5h4.5"/>',video:'<rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="M16 10.5l5-3v9l-5-3z"/>',plus:'<path d="M12 5v14M5 12h14"/>',check:'<path d="M5 12.5l4.5 4.5L19 7"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',back:'<path d="M15 5l-7 7 7 7"/>',down:'<path d="M6 9l6 6 6-6"/>',up:'<path d="M6 15l6-6 6 6"/>',
right:'<path d="M9 5l7 7-7 7"/>',dots:'<circle cx="5" cy="12" r="1.8" class="f"/><circle cx="12" cy="12" r="1.8" class="f"/><circle cx="19" cy="12" r="1.8" class="f"/>',
gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
play:'<path d="M8 5.5v13l10.5-6.5z" class="f"/>',pause:'<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" class="f"/>',
trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',edit:'<path d="M4 20h4L19 9l-4-4L4 16v4z"/>',copy:'<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h10"/>',
timer:'<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4.5l3 2M9.5 2.5h5"/>',trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8"/>',
list:'<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',bell:'<path d="M3 10v4M6.5 7.5v9M17.5 7.5v9M21 10v4M6.5 12h11"/>',
chart:'<path d="M4 4v16h16M8 15l3.5-4 3 3L20 7.5"/>',cal:'<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
search:'<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',folder:'<path d="M3.5 7.5A1.5 1.5 0 0 1 5 6h4l2 2h8a1.5 1.5 0 0 1 1.5 1.5V17a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 17z"/>',
dl:'<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',ul:'<path d="M12 16V5M7 10l5-5 5 5M5 20h14"/>',repeat:'<path d="M17 3l3 3-3 3M4 11V9a3 3 0 0 1 3-3h13M7 21l-3-3 3-3M20 13v2a3 3 0 0 1-3 3H4"/>',share:'<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/>',cam:'<path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13.5" r="3.5"/>'};
const ic=(n,c='')=>'<svg class="ico '+c+'" viewBox="0 0 24 24" aria-hidden="true">'+IC[n]+'</svg>';

/* ===== Ejercicios ===== */
const EXM={};EX.forEach(e=>{e.ty=e.ty||'w';e.m2=e.m2||[];EXM[e.id]=e});
const ALIAS=new Map();EX.forEach(e=>{[e.n,...e.al].forEach(a=>{const k=norm(a);if(k&&!ALIAS.has(k))ALIAS.set(k,e.id)})});
const TYN={w:'Peso y repeticiones',bw:'Repeticiones (peso corporal)',t:'Tiempo',c:'Cardio: minutos y distancia'};
const COLS={w:['kg','r'],bw:['kg','r'],t:['s'],c:['min','km']},COLN={w:{kg:'Kg',r:'Reps'},bw:{kg:'+Kg',r:'Reps'},t:{s:'Seg'},c:{min:'Min',km:'Km'}};
function exOf(id){
  if(EXM[id])return EXM[id];const c=S.ex[id];
  if(c){const b=c.base&&EXM[c.base];return{id:c.id,n:c.n||'Ejercicio',g:c.g||'otro',q:c.q||'',ty:c.ty||'w',m:c.m||[],m2:[],a:b?b.a:null,s:[],e:[],note:c.note||'',custom:1,base:c.base||''}}
  return{id,n:'Ejercicio borrado',g:'otro',q:'',ty:'w',m:[],m2:[],a:null,s:[],e:[],gone:1};
}
const allEx=()=>[...EX,...Object.keys(S.ex).map(exOf)];
const vbOf=ex=>(ex&&ex.a&&ex.a.vb)||'0 0 240 200';
const phB=A=>{if(A.fn||A.seq)return .12;const L=tline(A);return L.S[0].dur/L.T*.72};
const TH={};
function thumbSVG(ex){
  if(!ex.a)return '<svg class="stage" viewBox="0 0 240 200" aria-hidden="true"><text x="120" y="118" text-anchor="middle" class="ini">'+esc((ex.n||'?').trim().slice(0,2).toUpperCase())+'</text></svg>';
  return '<svg class="stage" viewBox="'+vbOf(ex)+'" aria-hidden="true">'+(TH[ex.id+'|'+(ex.base||'')]||(TH[ex.id+'|'+(ex.base||'')]=figMarkup(ex.a,phB(ex.a),null)))+'</svg>';
}
// nombres de los músculos finos del modelo 3D
const NM3={pecho_sup:'Pecho superior',pecho_med:'Pecho medio e inferior',serrato:'Serrato',recto_abd:'Recto abdominal',oblicuos:'Oblicuos',dorsal:'Dorsales',espalda_media:'Espalda media',
  trap_sup:'Trapecio superior',trap_med:'Trapecio medio',trap_inf:'Trapecio inferior',gluteo_mayor:'Glúteo mayor',gluteo_medio:'Glúteo medio',tfl:'Tensor de la fascia lata',
  delt_ant:'Deltoides anterior',delt_lat:'Deltoides lateral',delt_post:'Deltoides posterior',braquial:'Braquial',tri_larga:'Tríceps (cabeza larga)',tri_lat:'Tríceps (cabeza lateral)',
  braquiorradial:'Braquiorradial',flexores:'Flexores de la muñeca',extensores:'Extensores de la muñeca',recto_fem:'Recto femoral',vasto_ext:'Parte externa del cuádriceps',
  vasto_int:'Parte interna del cuádriceps',aductores:'Aductores',isquio_lat:'Isquiotibiales laterales',isquio_med:'Isquiotibiales mediales',gemelos:'Gemelos',soleo:'Sóleo',tibial:'Tibial',serrato_:''};
const nm3=k=>NM3[k]||MUS[k]||k;
const roleRow=(c,t,l)=>l&&l.length?'<p><i style="background:'+c+'"></i><b>'+t+'</b><span>'+l.map(k=>esc(nm3(k))).join(', ')+'</span></p>':'';
const vidUrl=ex=>'https://www.youtube.com/results?search_query='+encodeURIComponent(ex.n+' técnica correcta');
const musTxt=ex=>(ex.m||[]).map(m=>MUS[m]).filter(Boolean).join(', ');

/* ===== Datos y guardado ===== */
const DEF_PROF={rest:90,goal:5,sound:1};
let S={rt:{},ex:{},wo:{},prof:{...DEF_PROF},body:{e:[]},act:null};
let PEND=new Map(),VER=0,DB=null,BASE='',READY={},MODE='wait',INFL=new Set(),FAILS=0,ERR=0,HADC=false,RETRY=0,DLS=null;
const LSK='mis-rutinas.v1',GROUPS=['prof','body','act','rt','ex','wm'];
const LSG=k=>{try{return JSON.parse(localStorage.getItem(LSK+k)||'null')}catch(e){return null}},LSS=(k,v)=>{try{localStorage.setItem(LSK+k,JSON.stringify(v))}catch(e){}};
function loadCache(){const s=LSG('.s'),a=LSG('.a'),p=LSG('.p');if(s&&typeof s==='object')S={...S,...s,act:null,prof:{...DEF_PROF,...(s.prof||{})}};if(a&&Array.isArray(a.items))S.act=a;if(Array.isArray(p))PEND=new Map(p);if(!S.body||!Array.isArray(S.body.e))S.body={e:[]};for(const g of['rt','ex','wo'])if(!S[g]||typeof S[g]!=='object')S[g]={};return!!(s||a)}
let cT=0,aT=0,pT=0;
const saveS=()=>{const{act,...o}=S;LSS('.s',o)},saveA=()=>LSS('.a',S.act),saveP=()=>LSS('.p',[...PEND]);
function cacheSave(g){if(g==='act'){clearTimeout(aT);aT=setTimeout(saveA,250)}else if(g!=='p'){clearTimeout(cT);cT=setTimeout(saveS,400)}clearTimeout(pT);pT=setTimeout(saveP,250)}
function cacheNow(){clearTimeout(cT);clearTimeout(aT);clearTimeout(pT);saveS();saveA();saveP()}
document.addEventListener('visibilitychange',()=>{if(document.hidden){cacheNow();flush()}});
function dirty(k,ms){PEND.set(k,{v:++VER});cacheSave(k==='act'?'act':'');schedFlush(ms);setSync()}
let flT=0;const schedFlush=(ms=600)=>{clearTimeout(flT);flT=setTimeout(flush,ms)};
function refOf(k){const i=k.indexOf(':'),g=i<0?k:k.slice(0,i),id=k.slice(i+1);
  if(g==='rt')return DB.collection(BASE+'/profile/routines').doc(id);if(g==='ex')return DB.collection(BASE+'/profile/exercises').doc(id);
  if(g==='wm')return DB.collection(BASE+'/profile/wmonths').doc(id);if(g==='prof')return DB.doc(BASE+'/profile');if(g==='body')return DB.doc(BASE+'/body');return DB.doc(BASE+'/active')}
function dataOf(k){const i=k.indexOf(':'),g=i<0?k:k.slice(0,i),id=k.slice(i+1);
  if(g==='rt')return S.rt[id]?clone(S.rt[id]):null;if(g==='ex')return S.ex[id]?clone(S.ex[id]):null;
  if(g==='wm'){const w={};let n=0;for(const x of Object.values(S.wo))if(mkey(x.start)===id){w[x.id]=x;n++}return n?clone({w}):null}
  if(g==='prof')return clone(S.prof);if(g==='body')return clone(S.body);return S.act?clone(S.act):null}
function flush(){
  if(!DB)return;
  for(const[k,e]of PEND){
    const g=k.split(':')[0];if(!READY[g]||INFL.has(k))continue;if(INFL.size>=3)break;
    INFL.add(k);
    (async()=>{let ok=false;
      try{const d=dataOf(k),r=refOf(k);if(d==null)await r.delete();else await r.set(d);ok=true;FAILS=0;if(PEND.get(k)?.v===e.v){PEND.delete(k);cacheSave('p')}}
      catch(err){const c=err&&err.code;
        if(c==='invalid_argument'||c==='transform_error'){PEND.delete(k);cacheSave('p');toast('No se pudo guardar un cambio.')}
        else if(c==='quota_exceeded'){toast('Se llenó el espacio de guardado. Descarga un respaldo y borra entrenos antiguos.');retry(60000)}
        else{FAILS++;retry(Math.min(30000,1500*FAILS))}}
      finally{INFL.delete(k);setSync();if(ok&&PEND.size)schedFlush(40)}})();
  }
  setSync();
}
const retry=ms=>{clearTimeout(RETRY);RETRY=setTimeout(flush,ms)};
function syncState(){if(MODE==='local')return SA?['ok','Guardado en este teléfono']:['local','Solo en este navegador'];if(ERR)return['off','Sin conexión con tu cuenta'];if(MODE==='wait')return['wait','Conectando…'];if(FAILS)return['off','Sin conexión: se guardará al volver la señal'];if(PEND.size)return['saving','Guardando…'];return['ok','Guardado en tu cuenta']}
function setSync(){const[c,t]=syncState();for(const el of $$('[data-sync]')){el.className='sync s-'+c;el.textContent=t}}
function merge(g,snap){
  const has=k=>PEND.has(k);
  if(g==='prof'){if(!has('prof'))S.prof={...DEF_PROF,...(snap.exists?clone(snap.data()):{})}}
  else if(g==='body'){if(!has('body'))S.body=snap.exists?clone(snap.data()):{e:[]};if(!Array.isArray(S.body.e))S.body.e=[]}
  else if(g==='act'){if(!has('act')){const d=snap.exists?clone(snap.data()):null;S.act=d&&Array.isArray(d.items)?d:null}}
  else if(g==='rt'||g==='ex'){const cur=S[g],nx={};
    for(const d of snap.docs)if(!has(g+':'+d.id)){const v=clone(d.data());v.id=d.id;nx[d.id]=v}
    for(const k of PEND.keys()){const[gg,id]=k.split(':');if(gg===g&&cur[id])nx[id]=cur[id]}
    S[g]=nx}
  else if(g==='wm'){const nx={},pm=new Set([...PEND.keys()].filter(k=>k.startsWith('wm:')).map(k=>k.slice(3)));
    for(const d of snap.docs){if(pm.has(d.id))continue;const w=(d.data()||{}).w||{};for(const id in w)nx[id]=clone(w[id])}
    for(const x of Object.values(S.wo))if(pm.has(mkey(x.start)))nx[x.id]=x;S.wo=nx}
  cacheSave(g==='act'?'act':'');changed(g);
}
let loadT=0;
async function connect(){
  loadT=setTimeout(()=>{if(MODE==='wait'){MODE='slow';setSync();refresh()}},10000);
  if(!window.claude||!window.claude.use){goLocal();return}
  try{
    const[db,user]=await Promise.all([window.claude.use('db'),window.claude.use('user')]);
    const id=db&&user?await user.id():null;
    if(!db||!id){goLocal();return}
    DB=db;BASE='data/users/'+id;
    const on=(g,ref)=>{try{ref.onSnapshot(s=>{merge(g,s);if(!s.metadata.fromCache&&!READY[g]){READY[g]=1;if(GROUPS.every(x=>READY[x])){MODE='live';clearTimeout(loadT);checkImport()}refresh();schedFlush(30)}setSync()},err=>{ERR=1;setSync()})}catch(e){ERR=1}};
    on('prof',DB.doc(BASE+'/profile'));on('body',DB.doc(BASE+'/body'));on('act',DB.doc(BASE+'/active'));
    on('rt',DB.collection(BASE+'/profile/routines'));on('ex',DB.collection(BASE+'/profile/exercises'));on('wm',DB.collection(BASE+'/profile/wmonths'));
    try{DLS=await window.claude.use('downloads')}catch(e){}
  }catch(e){goLocal()}
}
function goLocal(){MODE='local';clearTimeout(loadT);setSync();refresh()}

/* ===== Datos derivados ===== */
let HIST={},BEST={},LAST={};
const e1=s=>!(s.kg>0&&s.r>0)?0:s.r===1?s.kg:s.kg*(1+Math.min(s.r,30)/30);
function derive(){
  HIST={};BEST={};LAST={};
  const ws=Object.values(S.wo).sort((a,b)=>b.start-a.start);
  for(const w of ws){if(w.rid&&!LAST[w.rid])LAST[w.rid]=w.start;for(const it of w.items||[])(HIST[it.ex]=HIST[it.ex]||[]).push({w,t:w.start,sets:it.sets||[]})}
  for(const id in HIST){const b={e1:0,kg:0,r:0,s:0,vol:0,t:0,set:null,n:HIST[id].length};
    for(const h of HIST[id]){let v=0;for(const s of h.sets){if(s.t==='w')continue;const x=e1(s);if(x>b.e1){b.e1=x;b.t=h.t;b.set=s}if((s.kg||0)>b.kg)b.kg=s.kg;if((s.r||0)>b.r)b.r=s.r;if((s.s||0)>b.s)b.s=s.s;v+=(s.kg||0)*(s.r||0)}if(v>b.vol)b.vol=v}
    BEST[id]=b}
}
const volOf=w=>(w.items||[]).reduce((a,it)=>a+(exOf(it.ex).ty==='w'?it.sets.reduce((b,s)=>b+(s.t==='w'?0:(s.kg||0)*(s.r||0)),0):0),0);
const setsOf=w=>(w.items||[]).reduce((a,it)=>a+it.sets.filter(s=>s.t!=='w').length,0);
function prevSets(ex,wid){const h=HIST[ex];if(!h)return null;for(const x of h)if(x.w.id!==wid)return x.sets;return null}
function prevAt(prev,j,sets){if(!prev)return null;const t=sets[j].t;let n=0;for(let i=0;i<j;i++)if((sets[i].t==='w')===(t==='w'))n++;const pool=prev.filter(s=>(s.t==='w')===(t==='w'));return pool[n]||null}
function fmtSet(ty,s){if(!s)return'—';
  if(ty==='w')return(s.kg!=null?nf(s.kg)+' kg':'—')+' × '+(s.r??'—');
  if(ty==='bw')return(s.r??'—')+' reps'+(s.kg?' +'+nf(s.kg)+' kg':'');
  if(ty==='t')return(s.s??'—')+' s';return(s.min!=null?nf(s.min)+' min':'—')+(s.km?' · '+nf(s.km)+' km':'')}
const sortedRt=()=>{const L=Object.values(S.rt),fo={};for(const r of L){const f=r.f||'';fo[f]=Math.min(fo[f]??1e9,r.o||0)}return L.sort((a,b)=>(fo[a.f||'']-fo[b.f||''])||(a.f||'').localeCompare(b.f||'','es')||(a.o||0)-(b.o||0)||(a.name||'').localeCompare(b.name||'','es'))};

/* ===== Plantillas de su semana ===== */
const TPL=[
 {n:'Pierna A · cuádriceps',d:[1],x:[['squat',4,'6–8',150],['legpress',3,'10–12',120],['lunge',3,'10 por pierna',90],['legext',3,'12–15',60],['calf',4,'12–15',60]]},
 {n:'Pecho, hombro y tríceps',d:[2,5],x:[['bench',4,'6–8',150],['incline_db',3,'8–10',120],['pecdeck',3,'12',90],['ohp',3,'8',120],['lateral',4,'12–15',60],['pushdown',3,'10–12',60],['skull',3,'10',60]]},
 {n:'Espalda y bíceps',d:[3,5],x:[['pullup',4,'6–10',120],['bb_row',4,'8',120],['latpull',3,'10',90],['cable_row',3,'10–12',90],['face_pull',3,'15',60],['bb_curl',3,'8–10',60],['hammer',3,'10–12',60]]},
 {n:'Pierna B · femoral y glúteo',d:[4],x:[['rdl',4,'8',150],['hipthrust',4,'8–10',120],['legcurl',3,'10–12',90],['bulgarian',3,'10 por pierna',90],['abductor',3,'15',60],['calf',4,'12–15',60]]}];
const lowB=rr=>{const m=String(rr||'').match(/\d+/);return m?+m[0]:null};
const maxO=()=>Object.values(S.rt).reduce((a,r)=>Math.max(a,r.o||0),0);

/* ===== Figuras animadas ===== */
const PL=new Set();let RAF=0;
function mountFigs(root){
  for(const el of $$('[data-fig]',root)){if(el._m)continue;el._m=1;const ex=exOf(el.dataset.fig),svg=$('svg',el);
    if(!ex.a||!svg){if(svg)svg.outerHTML=thumbSVG(ex);continue}
    const p={host:el,svg,A:ex.a,ex,ph:RM?phB(ex.a):0,last:0,drawn:0,play:!RM,spd:1,mus:el.dataset.mus?new Set([...ex.m,...ex.m2]):null};
    el._p=p;PL.add(p);drawP(p);if(el.dataset.mus&&GL3())up3(p)}
  kick();
}
/* ===== Modelo 3D (cuerpo esculpido): se descarga la primera vez que abres un ejercicio ===== */
let M3=null,GL=null;
const GL3=()=>{if(GL===null)try{const c=document.createElement('canvas');GL=!!(c.getContext('webgl2')||c.getContext('webgl'))}catch(e){GL=false}return GL};
function up3(p){if(!M3)M3=import('./m3d.js').catch(e=>{M3=null;throw e});
  M3.then(mod=>{if(!p.host.isConnected)return;const ex=p.ex,w=document.createElement('div');w.className='p3';
    w.innerHTML='<canvas role="img" aria-label="Modelo 3D: '+esc(ex.n)+'. Arrástralo con el dedo para girarlo."></canvas><span class="p3tip">Gíralo con el dedo</span><button class="ib p3rv" data-act="p3Reset" aria-label="Volver a la vista inicial">'+ic('rot')+'</button>';
    p.svg.before(w);const ref=ex.base&&EXM[ex.base],q={id:ex.base||ex.id,n:ex.n,a:ex.a,r3:ex.custom?{m:ex.m,m2:[],m3:[]}:ex.r3,m:ex.m,m2:ex.m2};
    const m3=mod.make3D($('canvas',w),{skAt,s0Of,onReady:e=>{if(e||!p.host.isConnected){w.remove();m3.dispose();p.m3=null;return}p.svg.hidden=true;w.classList.add('on');p.host.classList.add('is3d');drawP(p)}});
    m3.set(q);p.m3=m3;p.p3=w;kick()}).catch(()=>{})}
const kick=()=>{if(!RAF)RAF=requestAnimationFrame(loop)};
function layer(){const t=SHEETS[SHEETS.length-1];return t?t.el:$('#view')}
function loop(ts){RAF=0;let any=false;const L=layer();
  for(const p of PL){if(!p.svg.isConnected){PL.delete(p);if(p.m3){p.m3.dispose();p.m3=null}continue}if(!p.play||document.hidden||!L.contains(p.svg)){p.last=0;continue}
    any=true;const dt=p.last?Math.min(.1,(ts-p.last)/1000):0;p.last=ts;p.ph=(p.ph+dt*p.spd/(tline(p.A).T||1))%1;if(ts-p.drawn>=33){p.drawn=ts;drawP(p)}}
  if(any)RAF=requestAnimationFrame(loop)}
function drawP(p){if(p.m3&&p.p3&&p.p3.classList.contains('on'))p.m3.draw(skAt(p.A,p.ph),performance.now()/1000);else figPaint(p.svg,p.A,p.ph,p.mus);const cue=$('.cue',p.host);if(cue){const c=poseAt(p.A,p.ph).cue||'';if(cue.textContent!==c)cue.textContent=c}const sc=$('.scrub',p.host);if(sc&&document.activeElement!==sc)sc.value=Math.round(p.ph*1000)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)kick()});

/* ===== Interfaz: base ===== */
let TAB='rut';const SHEETS=[];
const EXQ={q:'',g:''},PRO={ex:'',m:''},HIS={m:mkey(Date.now()),n:40};
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('on'),2800)}
function ask(title,text,btns){return new Promise(res=>{const el=document.createElement('div');el.className='dlg';
  el.innerHTML='<div class="dlg-b" role="dialog" aria-modal="true" aria-label="'+esc(title)+'"><h2>'+esc(title)+'</h2>'+(text?'<p>'+esc(text)+'</p>':'')+'<div class="dlg-a">'+btns.map((b,i)=>'<button class="btn '+(b[2]??'alt')+' wide" data-i="'+i+'">'+esc(b[0])+'</button>').join('')+'</div></div>';
  const done=v=>{if(el._d)return;el._d=1;if(RM)el.remove();else{el.classList.add('out');setTimeout(()=>el.remove(),170)}res(v)};el.addEventListener('click',e=>{const b=e.target.closest('button[data-i]');if(b)done(btns[+b.dataset.i][1]);else if(e.target===el)done(null)});
  el.addEventListener('keydown',e=>{if(e.key==='Escape')done(null)});$('#dlg').append(el);$('button',el).focus()})}
function menu(title,items){return new Promise(res=>{const el=document.createElement('div');el.className='dlg menu';
  el.innerHTML='<div class="dlg-b" role="dialog" aria-modal="true" aria-label="'+esc(title)+'">'+(title?'<p class="menu-t">'+esc(title)+'</p>':'')+items.map((b,i)=>'<button class="mi '+(b[2]||'')+'" data-i="'+i+'">'+esc(b[0])+'</button>').join('')+'<button class="mi cancel" data-i="-1">Cancelar</button></div>';
  const done=v=>{if(el._d)return;el._d=1;if(RM)el.remove();else{el.classList.add('out');setTimeout(()=>el.remove(),170)}res(v)};el.addEventListener('click',e=>{const b=e.target.closest('button[data-i]');if(b)done(+b.dataset.i<0?null:items[+b.dataset.i][1]);else if(e.target===el)done(null)});
  el.addEventListener('keydown',e=>{if(e.key==='Escape')done(null)});$('#dlg').append(el);$('button',el).focus()})}
const top=()=>SHEETS[SHEETS.length-1];
function openSheet(kind,data){const el=document.createElement('div');el.className='sheet sh-'+kind;el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');
  $('#sheets').append(el);const s={kind,data,el};SHEETS.push(s);renderSheet(s);mini();return s}
function renderSheet(s,keep){const b=$('.sh-body',s.el),y=b?b.scrollTop:0;s.el.innerHTML=SH[s.kind].html(s.data,s);mountFigs(s.el);SH[s.kind].after&&SH[s.kind].after(s.data,s);if(keep){const b2=$('.sh-body',s.el);if(b2)b2.scrollTop=y}kick()}
function closeSheet(s=top()){if(!s)return;const el=s.el;if(RM)el.remove();else{el.classList.add('out');setTimeout(()=>el.remove(),200)}SHEETS.splice(SHEETS.indexOf(s),1);mini();kick();if(!SHEETS.length)refresh()}
const findSheet=k=>SHEETS.find(s=>s.kind===k);
let rfT=0;function refresh(){if(rfT)return;rfT=requestAnimationFrame(()=>{rfT=0;const a=document.activeElement;if(a&&$('#view').contains(a)&&a.matches('input,textarea,select')){a.addEventListener('blur',refresh,{once:true});return}renderView()})}
function changed(g){if(g==='wm')derive();if(g==='act'){const s=findSheet('log');if(s&&!S.act&&s.data.mode==='live'){closeSheet(s);toast('El entreno se cerró en otro dispositivo.')}mini()}refresh()}
function renderView(){const v=$('#view'),y=v.scrollTop;v.innerHTML=({rut:vRut,ex:vEx,pro:vPro,his:vHis})[TAB]();mountFigs(v);if(TAB==='pro')drawCharts(v);v.scrollTop=y;for(const b of $$('#tabs button'))b.classList.toggle('on',b.dataset.t===TAB);{const tb=$('#tabs');if(tb)tb.style.setProperty('--ti',Math.max(0,TABS.indexOf(TAB)))}setSync();mini()}
function mini(){const m=$('#mini');const show=!!S.act&&!findSheet('log');m.hidden=!show;if(show){$('.mini-n',m).textContent=S.act.name||'Entreno';tick()}}

/* ===== Pantalla: Rutinas ===== */
function vRut(){
  const rts=sortedRt();
  let h='<div class="wrap"><header class="hd"><h1>Rutinas</h1><div class="acts"><span data-sync></span><button class="ib" data-act="settings" aria-label="Ajustes">'+ic('gear')+'</button></div></header>';
  if(MODE==='wait'&&!HADC&&!rts.length)return h+'<p class="mute load">Cargando tus rutinas…</p></div>';
  if(MODE==='slow'&&!rts.length)h+='<p class="alert">Todavía no conecto con tu cuenta. Puedes usar la app igual: guardo todo aquí y lo subo apenas haya señal.</p>';
  h+=weekStrip();
  if(!rts.length)return h+emptyRut()+'</div>';
  if(SA&&INSTALL)h+='<div class="alert bkr"><span>Instálala en tu teléfono para abrirla como una app más.</span><button class="btn sm" data-act="appInstall">Instalar</button></div>';
  if(SA&&Object.keys(S.wo).length&&Date.now()-(S.prof.bk||0)>14*864e5)h+='<div class="alert bkr"><span>'+(S.prof.bk?'Tu último respaldo es de '+esc(ago(S.prof.bk))+'.':'Aún no guardas un respaldo de tus datos.')+'</span><button class="btn sm" data-act="bkDl">Respaldar</button></div>';
  if(S.act&&Date.now()-(S.act.la||S.act.start)>3*36e5)h+='<div class="alert bkr stale"><span>Tu entreno «'+esc(S.act.name||'Entreno')+'» quedó abierto. '+(S.act.la?'Tu última serie fue '+esc(fwhen(S.act.la)):'Empezó '+esc(fwhen(S.act.start)))+'.</span><button class="btn sm" data-act="finish">Terminar</button></div>';
  h+=todayCard(rts)+rList(rts);
  h+='<div class="row2"><button class="btn alt" data-act="newRoutine">'+ic('plus')+' Nueva rutina</button><button class="btn alt" data-act="startEmpty">'+ic('play')+' Entreno libre</button></div>';
  return h+'</div>';
}
function weekStrip(){
  const ws=wstart(Date.now()),days=new Set(Object.values(S.wo).filter(w=>w.start>=ws).map(w=>dow(w.start))),td=dow(Date.now()),g=S.prof.goal||5,n=days.size;
  return '<section class="wk"><div class="wk-t"><h2>Esta semana</h2><p><b>'+n+'</b> de '+g+' entrenos</p></div><ol class="wk-d">'+DN.map((d,i)=>'<li class="'+(days.has(i+1)?'on ':'')+(i+1===td?'td':'')+'" aria-label="'+DNL[i]+(days.has(i+1)?': entrenaste':'')+'">'+d+'</li>').join('')+'</ol><div class="bar" aria-hidden="true"><i style="width:'+Math.min(100,n/g*100)+'%"></i></div></section>';
}
function todayCard(rts){
  const td=dow(Date.now()),c=rts.filter(r=>(r.days||[]).includes(td)&&(r.items||[]).length);if(!c.length)return'';
  c.sort((a,b)=>((LAST[a.id]??Infinity)-(LAST[b.id]??Infinity))||0);const r=c[0],ex0=r.items[0].ex,done=Object.values(S.wo).some(w=>dkey(w.start)===dkey(Date.now()));
  return '<section class="today"><div class="today-f" data-fig="'+esc(ex0)+'"><svg class="stage" viewBox="'+vbOf(exOf(ex0))+'" role="img" aria-label="'+esc(exOf(ex0).n)+'"></svg></div><div class="today-t"><p class="kick">Hoy toca · '+DNL[td-1]+'</p><h2>'+esc(r.name)+'</h2><p class="mute">'+pl(r.items.length,'ejercicio','ejercicios')+(LAST[r.id]?' · última vez '+ago(LAST[r.id]):'')+(done?' · ya entrenaste hoy':'')+'</p><button class="btn" data-act="startRoutine" data-id="'+esc(r.id)+'">'+ic('play')+' Empezar</button></div></section>';
}
function rList(rts){
  const gr=new Map();for(const r of rts){const f=r.f||'';if(!gr.has(f))gr.set(f,[]);gr.get(f).push(r)}
  const multi=gr.size>1||!gr.has('');let h='<section class="rl"><h2 class="sec">Mis rutinas <span class="mute">'+rts.length+'</span></h2>';
  for(const[f,l]of gr){if(multi)h+='<h3 class="grp">'+ic('folder')+esc(f||'Sin carpeta')+'</h3>';h+='<div class="rts">'+l.map(rCard).join('')+'</div>'}
  return h+'</section>';
}
function rCard(r){
  const days=[...(r.days||[])].sort().map(d=>DNL[d-1]).join(', '),names=(r.items||[]).map(it=>exOf(it.ex).n),ld=LAST[r.id];
  return '<article class="rc"><div class="rc-h"><h3>'+esc(r.name)+'</h3><button class="ib" data-act="rtMenu" data-id="'+esc(r.id)+'" aria-label="Opciones de la rutina">'+ic('dots')+'</button></div>'+
  '<p class="mute">'+esc([days,pl((r.items||[]).length,'ejercicio','ejercicios'),ld?'hecha '+ago(ld):'sin hacer aún'].filter(Boolean).join(' · '))+'</p>'+
  '<p class="rc-x">'+esc(names.slice(0,4).join(', ')+(names.length>4?' y '+(names.length-4)+' más':''))+'</p>'+
  '<div class="rc-a"><button class="btn sm" data-act="startRoutine" data-id="'+esc(r.id)+'">'+ic('play')+' Empezar</button><button class="btn sm alt" data-act="editRoutine" data-id="'+esc(r.id)+'">'+ic('edit')+' Editar</button></div></article>';
}
function emptyRut(){
  return '<section class="empty"><div class="hero" data-fig="squat"><svg class="stage" viewBox="0 0 240 200" role="img" aria-label="Figura haciendo una sentadilla"></svg></div>'+
  '<h2>Tus rutinas, sin límite</h2><p>Arma tu semana en un toque con tu división de pierna, pecho y espalda. Después cambias ejercicios, series y pesos como quieras.</p>'+
  '<button class="btn wide" data-act="addTemplates">Agregar mi semana (4 rutinas)</button><p class="small mute">'+TPL.map(t=>esc(t.n)).join(' · ')+'</p>'+
  '<div class="row2"><button class="btn alt" data-act="newRoutine">'+ic('plus')+' Rutina vacía</button><button class="btn alt" data-act="settings">'+ic('ul')+' Traer de Hevy</button></div></section>';
}

/* ===== Pantalla: Ejercicios ===== */
function vEx(){
  return '<div class="wrap"><header class="hd"><h1>Ejercicios</h1><button class="btn sm alt" data-act="newCustom">'+ic('plus')+' Crear</button></header>'+
  '<div class="search">'+ic('search')+'<input id="ex-q" type="search" data-in="exQ" placeholder="Buscar: press, pierna, bíceps…" value="'+esc(EXQ.q)+'" aria-label="Buscar ejercicio" autocomplete="off"></div>'+
  '<div class="scroll chips">'+gChips('exG',EXQ.g)+'</div><div id="ex-list">'+exList(EXQ)+'</div></div>';
}
function gChips(act,cur){const gs=['',...Object.keys(GRP).filter(g=>g!=='otro'||Object.keys(S.ex).length)];return gs.map(g=>'<button class="chip'+(g===cur?' on':'')+'" data-act="'+act+'" data-g="'+g+'" aria-pressed="'+(g===cur)+'">'+(g?GRP[g]:'Todos')+'</button>').join('')}
function filterEx(q){const t=norm(q.q);return allEx().filter(e=>(!q.g||e.g===q.g)&&(!t||norm(e.n+' '+(e.al||[]).join(' ')+' '+musTxt(e)+' '+(e.q||'')).includes(t)))}
function exList(q,pick){
  const L=filterEx(q);if(!L.length)return '<p class="mute pad">No encontré ese ejercicio. Puedes crearlo con «Crear».</p>';
  const by=new Map();for(const e of L){if(!by.has(e.g))by.set(e.g,[]);by.get(e.g).push(e)}
  let h='';for(const g of Object.keys(GRP))if(by.has(g)){h+='<h3 class="grp">'+GRP[g]+'</h3><div class="exl">'+by.get(g).map(e=>exRow(e,pick)).join('')+'</div>'}
  return h;
}
function exRow(e,pick){const b=BEST[e.id],sel=pick&&pick.sel.has(e.id);
  return '<button class="exr'+(sel?' sel':'')+'" data-act="'+(pick?'pkT':'exInfo')+'" data-ex="'+esc(e.id)+'" aria-pressed="'+(pick?!!sel:'false')+'"><span class="exr-f">'+thumbSVG(e)+'</span><span class="exr-t"><b>'+esc(e.n)+'</b><small>'+esc([musTxt(e),e.q].filter(Boolean).join(' · '))+'</small>'+(b&&!pick&&b.n?'<small class="acc">'+(e.ty==='w'&&b.kg?'Máx. '+nf(b.kg)+' kg · ':'')+b.n+(b.n===1?' vez':' veces')+'</small>':'')+'</span>'+(pick?'<span class="pk">'+ic('check')+'</span>':ic('right','chev'))+'</button>'}

/* ===== Pantalla: Progreso ===== */
function vPro(){
  const ws=Object.values(S.wo),now=Date.now();let h='<div class="wrap"><header class="hd"><h1>Progreso</h1></header>';
  if(!ws.length)h+='<section class="empty sm"><p class="big">Aún no hay entrenos guardados.</p><p class="mute">Cuando termines tu primer entreno, aquí verás tus récords, tus pesos subiendo y cuántas series le das a cada músculo.</p></section>';
  else{
    const m0=mkey(now),wk=wstart(now),mo=ws.filter(w=>mkey(w.start)===m0).length,vw=ws.filter(w=>w.start>=wk).reduce((a,w)=>a+volOf(w),0);
    let st=0;for(let k=0;k<200;k++){const a=wk-k*7*864e5,b=a+7*864e5;if(ws.some(w=>w.start>=a&&w.start<b))st++;else if(k>0)break}
    h+='<section class="kpi"><div><b>'+mo+'</b><span>'+(mo===1?'entreno':'entrenos')+' en '+MESES[new Date().getMonth()]+'</span></div><div><b>'+nf0(vw)+'</b><span>kg levantados esta semana</span></div><div><b>'+st+'</b><span>'+(st===1?'semana entrenando':'semanas seguidas entrenando')+'</span></div></section>';
    h+=weeksBars(ws);
    h+=exProgress();
    h+=prList();
    h+=muscleBars(ws);
  }
  h+=bodySec();
  return h+'</div>';
}
function weeksBars(ws){
  const wk=wstart(Date.now()),N=12,a=[];for(let i=N-1;i>=0;i--){const s=wk-i*7*864e5,e=s+7*864e5;a.push({s,n:new Set(ws.filter(w=>w.start>=s&&w.start<e).map(w=>dkey(w.start))).size})}
  const g=S.prof.goal||5,mx=Math.max(g,...a.map(x=>x.n));
  return '<section class="blkp"><h2 class="sec">Días entrenados por semana <span class="mute">· meta '+g+'</span></h2><div class="wb" role="img" aria-label="Días entrenados en las últimas 12 semanas, meta de '+g+' por semana"><div class="wb-a"><div class="wbg" style="bottom:'+(g/mx*100)+'%"></div>'+a.map(x=>'<div class="wbc"><i class="'+(x.n>=g?'ok':'')+'" style="height:'+(x.n/mx*100)+'%">'+(x.n?'<b>'+x.n+'</b>':'')+'</i></div>').join('')+'</div><div class="wb-l">'+a.map((x,i)=>'<small>'+(i%3===2||i===N-1?new Date(x.s).getDate()+'/'+(new Date(x.s).getMonth()+1):'')+'</small>').join('')+'</div></div><p class="small mute">Las barras rojas llegaron a tu meta. Semanas de lunes a domingo.</p></section>';
}
const MET={w:[['e1','1RM estimado'],['kg','Peso máximo'],['vol','Volumen']],bw:[['r','Reps máximas'],['tot','Reps totales']],t:[['s','Tiempo máximo']],c:[['min','Minutos'],['km','Kilómetros']]};
function exProgress(){
  const ids=Object.keys(HIST).filter(id=>exOf(id)&&!exOf(id).gone).sort((a,b)=>HIST[b].length-HIST[a].length);if(!ids.length)return'';
  if(!PRO.ex||!HIST[PRO.ex])PRO.ex=ids[0];const ex=exOf(PRO.ex),mets=MET[ex.ty];if(!mets.some(m=>m[0]===PRO.m))PRO.m=mets[0][0];
  const b=BEST[PRO.ex];
  const best=ex.ty==='w'?[['Mejor serie',b.set?fmtSet('w',b.set):'—'],['1RM estimado',b.e1?nf(b.e1)+' kg':'—'],['Veces',b.n]]:ex.ty==='bw'?[['Reps máximas',b.r||'—'],['Veces',b.n]]:ex.ty==='t'?[['Mejor tiempo',(b.s||0)+' s'],['Veces',b.n]]:[['Veces',b.n]];
  return '<section class="blkp"><h2 class="sec">Progreso por ejercicio</h2><select class="f" data-ch="proEx" aria-label="Ejercicio">'+ids.map(id=>'<option value="'+esc(id)+'"'+(id===PRO.ex?' selected':'')+'>'+esc(exOf(id).n)+'</option>').join('')+'</select>'+
  '<div class="scroll chips mt">'+mets.map(m=>'<button class="chip'+(m[0]===PRO.m?' on':'')+'" data-act="proM" data-m="'+m[0]+'" aria-pressed="'+(m[0]===PRO.m)+'">'+m[1]+'</button>').join('')+'</div>'+
  '<svg class="chart" data-chart="ex" role="img" aria-label="Gráfico de '+esc(ex.n)+'"></svg><dl class="best">'+best.map(x=>'<div><dt>'+x[0]+'</dt><dd>'+esc(x[1])+'</dd></div>').join('')+'</dl></section>';
}
function exSeries(id,m){
  return (HIST[id]||[]).slice().reverse().map(h=>{const ss=h.sets.filter(s=>s.t!=='w');let y=0;
    if(m==='e1')y=Math.max(0,...ss.map(e1));else if(m==='kg')y=Math.max(0,...ss.map(s=>s.kg||0));else if(m==='vol')y=ss.reduce((a,s)=>a+(s.kg||0)*(s.r||0),0);
    else if(m==='r')y=Math.max(0,...ss.map(s=>s.r||0));else if(m==='tot')y=ss.reduce((a,s)=>a+(s.r||0),0);else if(m==='s')y=Math.max(0,...ss.map(s=>s.s||0));
    else if(m==='min')y=ss.reduce((a,s)=>a+(s.min||0),0);else if(m==='km')y=ss.reduce((a,s)=>a+(s.km||0),0);
    return{x:h.t,y:Math.round(y*10)/10}}).filter(p=>p.y>0);
}
function prList(){
  const L=Object.keys(BEST).map(id=>({id,ex:exOf(id),b:BEST[id]})).filter(x=>!x.ex.gone&&x.ex.ty==='w'&&x.b.e1>0).sort((a,b)=>b.b.t-a.b.t).slice(0,10);if(!L.length)return'';
  return '<section class="blkp"><h2 class="sec">Récords personales</h2><ol class="prl">'+L.map(x=>'<li><button data-act="exInfo" data-ex="'+esc(x.id)+'"><span class="prl-n">'+esc(x.ex.n)+'<small>'+fdate(x.b.t,{day:'numeric',month:'short',year:'numeric'})+'</small></span><span class="prl-v"><b>'+fmtSet('w',x.b.set)+'</b><small>1RM est. '+nf(x.b.e1)+' kg</small></span></button></li>').join('')+'</ol></section>';
}
function muscleBars(ws){
  const from=sod(Date.now())-6*864e5,c={};for(const w of ws)if(w.start>=from)for(const it of w.items){const ex=exOf(it.ex),n=it.sets.filter(s=>s.t!=='w').length;for(const m of ex.m)c[m]=(c[m]||0)+n;for(const m of ex.m2)c[m]=(c[m]||0)+n*.5}
  const L=Object.entries(c).sort((a,b)=>b[1]-a[1]);if(!L.length)return '<section class="blkp"><h2 class="sec">Series por músculo · últimos 7 días</h2><p class="mute">Sin entrenos en los últimos 7 días.</p></section>';
  const mx=L[0][1];
  return '<section class="blkp"><h2 class="sec">Series por músculo · últimos 7 días</h2><div class="mb">'+L.map(([m,n])=>'<div class="mbr"><span>'+MUS[m]+'</span><div class="bar"><i style="width:'+(n/mx*100)+'%"></i></div><b>'+nf(n)+'</b></div>').join('')+'</div><p class="small mute">Los músculos secundarios cuentan como media serie.</p></section>';
}
function bodySec(){
  const e=[...S.body.e].sort((a,b)=>a.d<b.d?1:-1);
  return '<section class="blkp"><h2 class="sec">Peso corporal</h2><div class="bw"><input id="bw-kg" class="f" inputmode="decimal" placeholder="Tu peso en kg" aria-label="Peso corporal en kg"><input id="bw-d" class="f" type="date" value="'+dkey(Date.now())+'" aria-label="Fecha"><button class="btn" data-act="bwAdd">Anotar</button></div>'+
  (e.length?'<svg class="chart" data-chart="bw" role="img" aria-label="Gráfico de peso corporal"></svg><ul class="bwl">'+e.slice(0,6).map(x=>'<li><span>'+fdate(new Date(x.d+'T12:00').getTime(),{day:'numeric',month:'short',year:'numeric'})+'</span><b>'+nf(x.kg)+' kg</b><button class="ib" data-act="bwDel" data-d="'+esc(x.d)+'" aria-label="Borrar registro">'+ic('trash')+'</button></li>').join('')+'</ul>':'<p class="mute">Anota tu peso cada semana para ver cómo cambia.</p>')+'</section>';
}
const CHS=new Map();const RO=new ResizeObserver(es=>{for(const e of es){const f=CHS.get(e.target);if(!e.target.isConnected){RO.unobserve(e.target);CHS.delete(e.target)}else if(f)f()}});
function drawCharts(root){
  for(const[el]of CHS)if(!el.isConnected){RO.unobserve(el);CHS.delete(el)}
  for(const el of $$('[data-chart]',root)){let pts,unit='';
    if(el.dataset.chart==='ex'){pts=exSeries(PRO.ex,PRO.m);unit=({e1:' kg',kg:' kg',vol:' kg',s:' s',min:' min',km:' km'})[PRO.m]||''}
    else if(el.dataset.chart==='mini'){pts=exSeries(el.dataset.ex,el.dataset.m);unit=el.dataset.m==='r'?'':' kg'}
    else{pts=S.body.e.map(x=>({x:new Date(x.d+'T12:00').getTime(),y:x.kg})).sort((a,b)=>a.x-b.x);unit=' kg'}
    const f=()=>lineChart(el,pts,unit);CHS.set(el,f);RO.observe(el);f()}
}
function nice(r){const e=Math.pow(10,Math.floor(Math.log10(r||1))),f=r/e;return(f<1.5?1:f<3?2:f<7?5:10)*e}
function lineChart(svg,pts,unit){
  const W=Math.max(240,svg.clientWidth||320),H=190;svg.setAttribute('viewBox','0 0 '+W+' '+H);
  if(!pts.length){svg.innerHTML='<text x="'+W/2+'" y="'+H/2+'" text-anchor="middle" class="ct">Sin datos todavía</text>';return}
  const L=44,R=16,T=18,B=26;let x0=pts[0].x,x1=pts[pts.length-1].x;if(x1-x0<864e5){x0-=864e5*3;x1+=864e5*3}
  let y0=Math.min(...pts.map(p=>p.y)),y1=Math.max(...pts.map(p=>p.y));const st=nice((y1-y0||y1||1)/3);y0=Math.max(0,Math.floor((y0-st*.3)/st)*st);y1=Math.ceil((y1+st*.3)/st)*st;if(y1<=y0)y1=y0+st;
  const X=x=>L+(x-x0)/(x1-x0)*(W-L-R),Y=y=>T+(1-(y-y0)/(y1-y0))*(H-T-B);let g='';
  for(let v=y0;v<=y1+1e-9;v+=st)g+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(v)+'" y2="'+Y(v)+'" class="cg"/><text x="'+(L-6)+'" y="'+(Y(v)+4)+'" text-anchor="end" class="ct">'+esc(nf(v))+'</text>';
  const fd=t=>new Date(t).toLocaleDateString('es-CL',{day:'numeric',month:'short'});
  g+='<text x="'+L+'" y="'+(H-6)+'" class="ct">'+esc(fd(pts[0].x))+'</text><text x="'+(W-R)+'" y="'+(H-6)+'" text-anchor="end" class="ct">'+esc(fd(pts[pts.length-1].x))+'</text>';
  g+='<path d="M'+pts.map(p=>X(p.x).toFixed(1)+','+Y(p.y).toFixed(1)).join('L')+'" class="cl"/>';
  if(pts.length<=40)g+=pts.map(p=>'<circle cx="'+X(p.x).toFixed(1)+'" cy="'+Y(p.y).toFixed(1)+'" r="3" class="cd"/>').join('');
  const lp=pts[pts.length-1];g+='<circle cx="'+X(lp.x)+'" cy="'+Y(lp.y)+'" r="5.5" class="cd last"/><text x="'+Math.min(W-R,X(lp.x))+'" y="'+Math.max(12,Y(lp.y)-10)+'" text-anchor="end" class="cv">'+esc(nf(lp.y)+unit)+'</text>';
  svg.innerHTML=g;
}

/* ===== Pantalla: Historial ===== */
function vHis(){
  const ws=Object.values(S.wo).sort((a,b)=>b.start-a.start);
  let h='<div class="wrap"><header class="hd"><h1>Historial</h1><span class="mute">'+pl(ws.length,'entreno','entrenos')+'</span></header>'+calendar(ws);
  if(!ws.length)return h+'<p class="mute pad">Aquí aparecerá cada entreno que termines, con sus series y pesos.</p></div>';
  let cur='';for(const w of ws.slice(0,HIS.n)){const m=mkey(w.start);if(m!==cur){cur=m;const d=new Date(w.start);h+='<h3 class="grp cap">'+MESES[d.getMonth()]+' '+d.getFullYear()+'</h3>'}h+=woRow(w)}
  if(ws.length>HIS.n)h+='<button class="btn alt wide" data-act="hisMore">Ver más entrenos</button>';
  return h+'</div>';
}
function calendar(ws){
  const[y,m]=HIS.m.split('-').map(Number),first=new Date(y,m-1,1),days=new Date(y,m,0).getDate(),off=(first.getDay()+6)%7,td=dkey(Date.now());
  const by={};for(const w of ws){const k=dkey(w.start);(by[k]=by[k]||[]).push(w)}
  let c='';for(let i=0;i<off;i++)c+='<span></span>';
  for(let d=1;d<=days;d++){const k=y+'-'+p2(m)+'-'+p2(d),l=by[k];c+=l?'<button class="on'+(k===td?' td':'')+'" data-act="woOpen" data-id="'+esc(l[0].id)+'" aria-label="'+d+': '+esc(l.map(w=>w.name).join(', '))+'">'+d+'</button>':'<span class="'+(k===td?'td':'')+'">'+d+'</span>'}
  const n=Object.keys(by).filter(k=>k.startsWith(HIS.m)).length;
  return '<section class="cal"><div class="cal-h"><button class="ib" data-act="calM" data-d="-1" aria-label="Mes anterior">'+ic('back')+'</button><h2>'+MESES[m-1]+' '+y+'<small>'+n+(n===1?' día':' días')+' entrenados</small></h2><button class="ib" data-act="calM" data-d="1" aria-label="Mes siguiente">'+ic('right')+'</button></div><div class="cal-g">'+DN.map(d=>'<b>'+d+'</b>').join('')+c+'</div></section>';
}
function woRow(w){const pr=(w.items||[]).reduce((a,it)=>a+it.sets.filter(s=>s.pr).length,0),d=new Date(w.start);
  return '<button class="wo" data-act="woOpen" data-id="'+esc(w.id)+'"><span class="wo-d"><b>'+d.getDate()+'</b><small>'+DNL[(d.getDay()+6)%7]+'</small></span><span class="wo-t"><b>'+esc(w.name||'Entreno')+'</b><small>'+esc([ftime(w.start),w.end?fmin(w.end-w.start):'',volOf(w)?nf0(volOf(w))+' kg':'',pl(setsOf(w),'serie','series')].filter(Boolean).join(' · '))+'</small><small class="wo-x">'+esc((w.items||[]).map(it=>it.sets.length+'× '+exOf(it.ex).n).join(', '))+'</small></span>'+(pr?'<span class="prb">'+ic('trophy')+pr+'</span>':'')+'</button>'}

/* ===== Hojas ===== */
const SH={};
const shHd=(left,title,right)=>'<header class="sh-hd">'+left+'<h2>'+title+'</h2>'+(right||'<span class="sp"></span>')+'</header>';
const closeB=(lbl='Cerrar',i='back')=>'<button class="ib" data-act="close" aria-label="'+lbl+'">'+ic(i)+'</button>';

/* -- detalle de ejercicio -- */
SH.exd={html(d){const ex=exOf(d.id),b=BEST[ex.id],h=(HIST[ex.id]||[]).slice(0,5);
  let x=shHd(closeB('Volver'),esc(ex.n))+'<div class="sh-body">';
  if(ex.a)x+='<div class="player" data-fig="'+esc(ex.id)+'" data-mus="1"><svg class="stage" viewBox="'+vbOf(ex)+'" role="img" aria-label="Animación: '+esc(ex.n)+'"></svg><p class="cue" aria-live="off"></p><div class="pctl"><button class="ib pp" data-act="pPlay" aria-label="Pausar">'+ic(RM?'play':'pause')+'</button><input class="scrub" type="range" min="0" max="999" value="0" data-in="pScrub" aria-label="Mover la animación paso a paso"><button class="chip" data-act="pSpd" aria-label="Velocidad">1×</button><button class="chip on" data-act="pMus" aria-pressed="true">Músculos</button></div></div>';
  else x+='<div class="noanim">'+thumbSVG(ex)+'<p class="mute">Ejercicio propio sin animación. Puedes elegir una animación parecida en «Editar».</p></div>';
  x+='<a class="btn vid" href="'+vidUrl(ex)+'" target="_blank" rel="noopener">'+ic('video')+'Ver video del ejercicio</a>';
  const r3=!ex.custom&&ex.r3;
  if(r3)x+='<div class="roles">'+roleRow('var(--acc)','Principales',r3.m)+roleRow('#ffa0ab','Ayudan',r3.m2)+roleRow('#b39dff','Estabilizan',r3.m3)+'</div>';
  else x+='<div class="tags">'+ex.m.map(m=>'<span class="tag acc">'+MUS[m]+'</span>').join('')+ex.m2.map(m=>'<span class="tag">'+MUS[m]+'</span>').join('')+'</div>';
  x+='<p class="mute">'+esc([GRP[ex.g],ex.q,TYN[ex.ty]].filter(Boolean).join(' · '))+'</p>';
  if(ex.custom&&ex.note)x+='<p class="pre">'+esc(ex.note)+'</p>';
  if(ex.s.length)x+='<h3 class="sec">Cómo hacerlo</h3><ol class="steps">'+ex.s.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>';
  if(ex.e.length)x+='<h3 class="sec">Errores comunes</h3><ul class="errs">'+ex.e.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul>';
  x+='<h3 class="sec">Tu historial</h3>';
  if(b){const m=ex.ty==='w'?'e1':ex.ty==='bw'?'r':'';
    x+='<dl class="best">'+(ex.ty==='w'?'<div><dt>Mejor serie</dt><dd>'+esc(fmtSet('w',b.set))+'</dd></div><div><dt>1RM estimado</dt><dd>'+nf(b.e1)+' kg</dd></div>':'')+'<div><dt>Veces</dt><dd>'+b.n+'</dd></div></dl>'+
    (m&&h.length>1?'<svg class="chart" data-chart="mini" data-ex="'+esc(ex.id)+'" data-m="'+m+'" role="img" aria-label="Gráfico de progreso"></svg>':'')+
    '<ul class="hl">'+h.map(e=>'<li><span>'+fdate(e.t,{day:'numeric',month:'short'})+'</span><span>'+esc(e.sets.map(s=>fmtSet(ex.ty,s)).join(' · '))+'</span></li>').join('')+'</ul>';}
  else x+='<p class="mute">Todavía no lo registras. Cuando lo hagas, aquí verás tu mejor serie y tu avance.</p>';
  x+='<div class="row2 mt"><button class="btn alt" data-act="exToRoutine" data-ex="'+esc(ex.id)+'">'+ic('plus')+' A una rutina</button>'+(ex.custom?'<button class="btn alt" data-act="editCustom" data-ex="'+esc(ex.id)+'">'+ic('edit')+' Editar</button>':'')+'</div>';
  return x+'</div>'},
 after(d,s){drawCharts(s.el)}};

/* -- selector de ejercicios -- */
SH.pick={html(d){return shHd(closeB('Cancelar','x'),esc(d.title||'Agregar ejercicios'),'<button class="btn sm" data-act="pkDone"'+(d.sel.size?'':' disabled')+'>Agregar'+(d.sel.size?' ('+d.sel.size+')':'')+'</button>')+
  '<div class="sh-body"><div class="search">'+ic('search')+'<input id="pk-q" type="search" data-in="pkQ" placeholder="Buscar ejercicio" value="'+esc(d.q.q)+'" aria-label="Buscar ejercicio" autocomplete="off"></div><div class="scroll chips">'+gChips('pkG',d.q.g)+'</div><div id="pk-list">'+exList(d.q,d)+'</div><button class="btn alt wide mt" data-act="newCustom">'+ic('plus')+' Crear ejercicio propio</button></div>'}};
function pickEx(title,cb,single){openSheet('pick',{title,sel:new Set(),q:{q:'',g:''},cb,single})}

/* -- editor de rutina -- */
SH.red={html(d){const r=d.r,fl=[...new Set(Object.values(S.rt).map(x=>x.f).filter(Boolean))];
  let x=shHd('<button class="ib" data-act="redCancel" aria-label="Cancelar">'+ic('x')+'</button>',d.isNew?'Nueva rutina':'Editar rutina','<button class="btn sm" data-act="redSave">Guardar</button>')+'<div class="sh-body">';
  x+='<label class="l" for="re-n">Nombre</label><input id="re-n" class="f" data-in="reName" value="'+esc(r.name)+'" placeholder="Ej: Pierna A" autocomplete="off">';
  x+='<p class="l">Días que la haces</p><div class="days">'+DNL.map((n,i)=>'<button class="chip'+((r.days||[]).includes(i+1)?' on':'')+'" data-act="reDay" data-d="'+(i+1)+'" aria-pressed="'+(r.days||[]).includes(i+1)+'">'+n+'</button>').join('')+'</div>';
  x+='<label class="l" for="re-f">Carpeta (opcional)</label><input id="re-f" class="f" list="re-fl" data-in="reFolder" value="'+esc(r.f||'')+'" placeholder="Ej: Mi semana, Vacaciones…" autocomplete="off"><datalist id="re-fl">'+fl.map(f=>'<option value="'+esc(f)+'">').join('')+'</datalist>';
  x+='<h3 class="sec">Ejercicios <span class="mute">'+r.items.length+'</span></h3>';
  x+=r.items.map((it,i)=>reItem(r,it,i)).join('')||'<p class="mute">Agrega los ejercicios de esta rutina.</p>';
  x+='<button class="btn alt wide" data-act="reAddEx">'+ic('plus')+' Agregar ejercicios</button>';
  x+='<label class="l" for="re-no">Notas</label><textarea id="re-no" class="f" rows="2" data-in="reNote" placeholder="Ej: calentar 10 min en la bici">'+esc(r.note||'')+'</textarea>';
  if(!d.isNew)x+='<button class="btn bad wide mt" data-act="reDel">'+ic('trash')+' Eliminar rutina</button>';
  return x+'</div>'}};
const RESTS=[30,45,60,75,90,120,150,180,240,300];
function reItem(r,it,i){const ex=exOf(it.ex),cols=COLS[ex.ty];
  return '<section class="blk" data-i="'+i+'"><div class="blk-hd"><button class="thumb" data-act="exInfo" data-ex="'+esc(it.ex)+'" aria-label="Ver cómo se hace">'+thumbSVG(ex)+'</button><div class="blk-t"><h3>'+esc(ex.n)+'</h3><p class="mute">'+esc(musTxt(ex))+'</p></div>'+
  '<button class="ib" data-act="reMv" data-i="'+i+'" data-d="-1" aria-label="Subir"'+(i?'':' disabled')+'>'+ic('up')+'</button><button class="ib" data-act="reMv" data-i="'+i+'" data-d="1" aria-label="Bajar"'+(i<r.items.length-1?'':' disabled')+'>'+ic('down')+'</button><button class="ib" data-act="reRm" data-i="'+i+'" aria-label="Quitar ejercicio">'+ic('x')+'</button></div>'+
  '<div class="re-o">'+(ex.ty==='t'||ex.ty==='c'?'':'<label>Repeticiones meta<input class="f" data-in="reRr" data-i="'+i+'" value="'+esc(it.rr||'')+'" placeholder="Ej: 8–12"></label>')+'<label>Descanso<select class="f" data-ch="reRest" data-i="'+i+'">'+RESTS.map(s=>'<option value="'+s+'"'+((it.rest||S.prof.rest)==s?' selected':'')+'>'+fdur(s*1000)+'</option>').join('')+'</select></label></div>'+
  '<div class="sets c'+cols.length+' ed"><div class="sh"><span>Serie</span><span></span>'+cols.map(c=>'<span>'+COLN[ex.ty][c]+'</span>').join('')+'<span class="vh">Quitar</span></div>'+
  it.sets.map((s,j)=>'<div class="set" data-i="'+i+'" data-j="'+j+'"><button class="sn t-'+(s.t||'n')+'" data-act="reSetT" aria-label="Tipo de serie">'+setLab(it.sets,j)+'</button><span></span>'+cols.map(c=>'<input class="v" inputmode="'+(c==='r'||c==='s'?'numeric':'decimal')+'" data-in="reSet" data-k="'+c+'" value="'+(s[c]??'')+'" placeholder="'+(c==='kg'?'kg':c==='r'?lowB(it.rr)||'reps':'')+'" aria-label="'+COLN[ex.ty][c]+' serie '+(j+1)+'">').join('')+'<button class="ck" data-act="reSetRm" aria-label="Quitar serie">'+ic('x')+'</button></div>').join('')+
  '</div><button class="addset" data-act="reSetAdd" data-i="'+i+'">'+ic('plus')+' Agregar serie</button></section>'}
function setLab(sets,j){const t=sets[j].t||'n';if(t==='w')return'C';if(t==='f')return'F';if(t==='d')return'D';let n=0;for(let i=0;i<=j;i++)if(sets[i].t!=='w')n++;return String(n)}

/* -- registro del entreno -- */
const W=d=>d.mode==='edit'?d.w:S.act;
SH.log={html(d){const w=W(d);if(!w)return'';const ed=d.mode==='edit';
  let x='<header class="sh-hd">'+(ed?closeB('Cancelar','x'):'<button class="ib" data-act="minimize" aria-label="Minimizar">'+ic('down')+'</button>')+
  '<div class="lg-t"><input class="lg-n" data-in="lgName" value="'+esc(w.name)+'" aria-label="Nombre del entreno"><small class="mute">'+(ed?esc(fdate(w.start,{weekday:'long',day:'numeric',month:'long'})):'<span data-clock>'+fdur(Date.now()-w.start)+'</span>')+'</small></div>'+
  '<button class="btn sm" data-act="'+(ed?'edSave':'finish')+'">'+(ed?'Guardar':'Terminar')+'</button></header><div class="sh-body lg">';
  if(ed)x+='<div class="row2"><label class="l2">Inicio<input class="f" type="datetime-local" data-in="edStart" value="'+dtl(w.start)+'"></label><label class="l2">Duración (min)<input class="f" inputmode="numeric" data-in="edDur" value="'+Math.round(((w.end||w.start)-w.start)/6e4)+'"></label></div>';
  x+='<div class="lg-sum" id="lgsum">'+lgSum(w)+'</div>'+w.items.map((it,i)=>blk(w,it,i)).join('');
  x+='<button class="btn alt wide" data-act="lgAdd">'+ic('plus')+' Agregar ejercicio</button>';
  x+='<label class="l" for="lg-no">Nota del entreno</label><textarea id="lg-no" class="f" rows="2" data-in="lgNote" placeholder="Cómo te sentiste, molestias, etc.">'+esc(w.note||'')+'</textarea>';
  if(!ed)x+='<button class="btn bad wide mt" data-act="discard">'+ic('trash')+' Descartar entreno</button>';
  x+='</div>';if(!ed)x+='<div class="rest" id="rest" hidden></div>';return x},
 after(d){if(d.mode!=='edit')restUI()}};
const dtl=t=>{const d=new Date(t);return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())+'T'+p2(d.getHours())+':'+p2(d.getMinutes())};
function lgSum(w){let v=0,n=0;for(const it of w.items){const ty=exOf(it.ex).ty;for(const s of it.sets)if(s.d&&s.t!=='w'){n++;if(ty==='w')v+=(s.kg||0)*(s.r||0)}}
  return '<span><b>'+nf0(v)+'</b> kg</span><span><b>'+n+'</b> '+(n===1?'serie hecha':'series hechas')+'</span><span><b>'+w.items.length+'</b> '+(w.items.length===1?'ejercicio':'ejercicios')+'</span>'}
function blk(w,it,i){const ex=exOf(it.ex),ty=ex.ty,cols=COLS[ty],prev=prevSets(it.ex,w.id),rest=it.rest||S.prof.rest;
  return '<section class="blk" data-i="'+i+'"><div class="blk-hd"><button class="thumb" data-act="exInfo" data-ex="'+esc(it.ex)+'" aria-label="Ver cómo se hace '+esc(ex.n)+'">'+thumbSVG(ex)+'</button><div class="blk-t"><h3>'+esc(ex.n)+'</h3><p class="mute">'+esc([it.rr?it.rr+' reps':'','descanso '+fdur(rest*1000)].filter(Boolean).join(' · '))+'</p></div><button class="ib" data-act="blkMenu" data-i="'+i+'" aria-label="Opciones de '+esc(ex.n)+'">'+ic('dots')+'</button></div>'+
  '<input class="f note" data-in="blkNote" data-i="'+i+'" value="'+esc(it.note||'')+'" placeholder="Nota (ej: asiento en 4)" aria-label="Nota del ejercicio">'+
  '<div class="sets c'+cols.length+'"><div class="sh"><span>Serie</span><span>Anterior</span>'+cols.map(c=>'<span>'+COLN[ty][c]+'</span>').join('')+'<span class="vh">Hecha</span></div>'+
  it.sets.map((s,j)=>setRow(ty,it,s,j,i,prev,cols)).join('')+'</div><button class="addset" data-act="addSet" data-i="'+i+'">'+ic('plus')+' Agregar serie</button></section>'}
function ph(s,p,c){const tk={kg:'tk',r:'tr',s:'ts',min:'tmin',km:'tkm'}[c];const v=s[tk]??(p?p[c]:null);return v==null?'':String(v)}
function setRow(ty,it,s,j,i,prev,cols){const p=prevAt(prev,j,it.sets);
  return '<div class="set'+(s.d?' done':'')+(s.pr?' pr':'')+'" data-i="'+i+'" data-j="'+j+'"><button class="sn t-'+(s.t||'n')+'" data-act="setMenu" aria-label="Serie '+(j+1)+(s.pr?', récord nuevo':'')+': cambiar tipo o borrar">'+(s.pr?'PR':setLab(it.sets,j))+'</button>'+
  '<button class="prev" data-act="usePrev"'+(p?'':' disabled')+' aria-label="Copiar la vez anterior">'+esc(p?fmtSet(ty,p):'—')+'</button>'+
  cols.map(c=>'<input class="v" inputmode="'+(c==='r'||c==='s'?'numeric':'decimal')+'" data-in="setVal" data-k="'+c+'" value="'+(s[c]??'')+'" placeholder="'+esc(ph(s,p,c))+'" aria-label="'+COLN[ty][c]+' serie '+(j+1)+'">').join('')+
  '<button class="ck" data-act="toggleSet" aria-pressed="'+!!s.d+'" aria-label="Marcar serie '+(j+1)+' como hecha">'+ic('check')+'</button></div>'}
function logRow(i,j){const s=findSheet('log');if(!s)return;const w=W(s.data),it=w.items[i],ex=exOf(it.ex),row=$('.set[data-i="'+i+'"][data-j="'+j+'"]',s.el);if(!row)return;
  row.outerHTML=setRow(ex.ty,it,it.sets[j],j,i,prevSets(it.ex,w.id),COLS[ex.ty]);const g=$('#lgsum',s.el);if(g)g.innerHTML=lgSum(w)}
function logBlk(i){const s=findSheet('log');if(!s)return;const w=W(s.data),el=$('.blk[data-i="'+i+'"]',s.el);if(el){el.outerHTML=blk(w,w.items[i],i);mountFigs(s.el)}const g=$('#lgsum',s.el);if(g)g.innerHTML=lgSum(w)}
function touch(d){if(d.mode!=='edit'&&S.act){S.act.upd=Date.now();dirty('act',800)}}

/* -- resumen al terminar -- */
SH.done={html(d){const w=S.wo[d.id];if(!w)return'';const prs=[];for(const it of w.items)for(const s of it.sets)if(s.pr)prs.push(exOf(it.ex).n+': '+fmtSet(exOf(it.ex).ty,s));const r=w.rid&&S.rt[w.rid];
  return shHd('<span class="sp"></span>','Entreno guardado')+'<div class="sh-body"><div class="done-h">'+ic('check','big')+'<h2>¡Buen trabajo!</h2><p class="mute">'+esc(w.name)+' · '+fdate(w.start,{weekday:'long',day:'numeric',month:'long'})+'</p></div>'+
  '<section class="kpi"><div><b>'+fmin(w.end-w.start)+'</b><span>duración</span></div><div><b>'+nf0(volOf(w))+'</b><span>kg de volumen</span></div><div><b>'+setsOf(w)+'</b><span>'+(setsOf(w)===1?'serie':'series')+'</span></div></section>'+tmeB(w)+gradeB(w)+
  (prs.length?'<h3 class="sec">'+ic('trophy')+' Récords nuevos</h3><ul class="errs">'+prs.map(p=>'<li>'+esc(p)+'</li>').join('')+'</ul>':'')+
  (r?'<label class="tog"><input type="checkbox" id="upd-rt" checked> Guardar en «'+esc(r.name)+'» los pesos y series de hoy</label>':'')+
  shareB(w)+'<button class="btn wide mt" data-act="doneOk">Listo</button></div>'}};

SH.done.after=(d,s)=>{const b=$('.grade b',s.el),w=S.wo[d.id];if(!b||!w||RM)return;const q=woGrade(w).q,t0=performance.now(),f=t=>{const k=Math.min(1,(t-t0)/800),e=1-Math.pow(1-k,3);b.textContent=fq(1+(q-1)*e);if(k<1&&b.isConnected)requestAnimationFrame(f)};requestAnimationFrame(f)};
/* -- detalle de un entreno -- */
SH.wod={html(d){const w=S.wo[d.id];if(!w)return shHd(closeB(),'Entreno')+'<div class="sh-body"><p class="mute">Este entreno ya no existe.</p></div>';
  let x=shHd(closeB('Volver'),esc(w.name||'Entreno'),'<button class="ib" data-act="woMenu" data-id="'+esc(w.id)+'" aria-label="Opciones">'+ic('dots')+'</button>')+'<div class="sh-body">';
  x+='<p class="mute">'+esc(fdate(w.start,{weekday:'long',day:'numeric',month:'long',year:'numeric'})+' · '+ftime(w.start))+'</p>';
  x+='<section class="kpi"><div><b>'+(w.end?fmin(w.end-w.start):'—')+'</b><span>duración</span></div><div><b>'+nf0(volOf(w))+'</b><span>kg de volumen</span></div><div><b>'+setsOf(w)+'</b><span>'+(setsOf(w)===1?'serie':'series')+'</span></div></section>'+tmeB(w)+gradeB(w);
  if(w.note)x+='<p class="pre">'+esc(w.note)+'</p>';
  for(const it of w.items){const ex=exOf(it.ex);x+='<section class="wd"><button class="wd-h" data-act="exInfo" data-ex="'+esc(it.ex)+'"><span class="thumb">'+thumbSVG(ex)+'</span><b>'+esc(ex.n)+'</b>'+ic('right','chev')+'</button>'+(it.note?'<p class="mute">'+esc(it.note)+'</p>':'')+
    '<ol class="wd-s">'+it.sets.map((s,j)=>'<li><span class="sn t-'+(s.t||'n')+'">'+setLab(it.sets,j)+'</span><span>'+esc(fmtSet(ex.ty,s))+'</span>'+(s.pr?'<span class="prb">'+ic('trophy')+'PR</span>':'')+'</li>').join('')+'</ol></section>'}
  x+='<div class="row2 mt"><button class="btn" data-act="woRepeat" data-id="'+esc(w.id)+'">'+ic('repeat')+' Repetir</button><button class="btn alt" data-act="woEdit" data-id="'+esc(w.id)+'">'+ic('edit')+' Editar</button></div>'+shareB(w);
  return x+'</div>'},
 after(d,s){}};

/* -- compartir en redes: nota del entreno e imagen -- */
function bestOf(ty,sets){let b=0;for(const s of sets||[]){if(s.t==='w')continue;const v=ty==='w'?e1(s):ty==='bw'?(s.r||0):ty==='t'?(s.s||0):(s.min||0)+10*(s.km||0);if(v>b)b=v}return b}
function prevBefore(ex,w){const h=HIST[ex];if(!h)return null;for(const x of h)if(x.w.id!==w.id&&x.t<w.start)return x.sets;return null}
function woGrade(w){const c=w.cp==null?1:Math.max(0,Math.min(1,+w.cp||0));let up=0,eq=0,dn=0,prs=0;
  for(const it of w.items||[]){const ty=exOf(it.ex).ty;prs+=it.sets.filter(s=>s.pr).length;const a=bestOf(ty,it.sets),pv=prevBefore(it.ex,w),b=pv?bestOf(ty,pv):0;if(!a||!b)continue;if(a>b*1.005)up++;else if(a>=b*.995)eq++;else dn++}
  const n=up+eq+dn,p=n?(up+eq*.5)/n:.5;return{q:Math.min(7,Math.round((4+1.5*c+p+Math.min(.5,.25*prs))*10)/10),c,known:w.cp!=null,up,eq,n,prs}}
const fq=q=>q.toFixed(1).replace('.',','),qLab=q=>q>=7?'¡Nota máxima!':q>=6?'Muy bueno':q>=5?'Bueno':'Suficiente';
const gradeB=w=>{const g=woGrade(w);return'<button class="grade" data-act="gradeInfo" data-id="'+esc(w.id)+'"><b>'+fq(g.q)+'</b><span>Nota del entreno<em>'+qLab(g.q)+'</em></span>'+ic('right','chev')+'</button>'};
const shareB=w=>'<button class="btn alt wide mt" data-act="shrOpen" data-id="'+esc(w.id)+'">'+ic('share')+' Compartir en redes</button>';
const CF='"Space Grotesk",system-ui,sans-serif',BF='"Space Grotesk",system-ui,sans-serif',RED='#ff5a6a',INK='#16060c',LINE='#f3ecf8';
const cap1=t=>t?t[0].toUpperCase()+t.slice(1):t,durC=ms=>{const m=Math.max(1,Math.round(ms/6e4));return m<60?m+' min':(m/60|0)+' h '+p2(m%60)};
function shrFonts(){if(!document.fonts||!document.fonts.load)return Promise.resolve();return Promise.all(['700 92px "Space Grotesk"','500 36px "Space Grotesk"','600 36px "Space Grotesk"','700 24px "Space Grotesk"'].map(f=>document.fonts.load(f).catch(()=>0)))}
function shrModel(w){const prs=[];for(const it of w.items||[]){const ex=exOf(it.ex);for(const s of it.sets)if(s.pr)prs.push([ex.n,fmtSet(ex.ty,s)])}
  return{name:(w.name||'').trim()||'Entreno',date:cap1(fdate(w.start,{weekday:'long',day:'numeric',month:'long'})),dur:w.end?durC(w.end-w.start):'—',vol:nf0(volOf(w)),sets:setsOf(w),prs,g:woGrade(w)}}
const fnt=(c,w,px,f)=>{c.font=w+' '+Math.round(px)+'px '+f};
const lsp=(c,v)=>{try{c.letterSpacing=v+'px'}catch(e){}};
function ell(c,t,max){if(c.measureText(t).width<=max)return t;while(t.length>1&&c.measureText(t+'…').width>max)t=t.slice(0,-1);return t.trimEnd()+'…'}
function wrapR(c,t,max){const out=[];let cur='';for(const x of t.split(/\s+/)){const nx=cur?cur+' '+x:x;if(!cur||c.measureText(nx).width<=max)cur=nx;else{out.push(cur);cur=x}}if(cur)out.push(cur);return out}
function wrapT(c,t,max,n){const out=wrapR(c,t,max);if(out.length>n){const k=out.slice(0,n);k[n-1]=out.slice(n-1).join(' ');return k.map(l=>ell(c,l,max))}return out.map(l=>ell(c,l,max))}
function fitTitle(c,t,max){for(const px of[92,84,76,68,60]){fnt(c,700,px,CF);const L=wrapR(c,t,max);if(L.length<=2&&L.every(l=>c.measureText(l).width<=max))return{px,L}}fnt(c,700,60,CF);return{px:60,L:wrapT(c,t,max,2)}}
function rrp(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function fitF(c,t,w,px,f,max){let s=px;fnt(c,w,s,f);while(s>28&&c.measureText(t).width>max){s-=4;fnt(c,w,s,f)}}
function shrBrand(c,x,y,px){fnt(c,700,px,CF);c.textAlign='left';c.fillStyle='#fff';c.fillText('Light',x,y);c.fillStyle=RED;c.fillText('W',x+c.measureText('Light').width,y)}
function shrBadge(c,x,y,s,g){c.save();c.shadowColor='transparent';c.fillStyle='#050208';rrp(c,x+8,y+8,s,s,26);c.fill();c.fillStyle=RED;rrp(c,x,y,s,s,26);c.fill();c.lineWidth=5;c.strokeStyle=LINE;c.stroke();c.fillStyle=INK;c.textAlign='center';
  fnt(c,700,24,BF);lsp(c,3);c.fillText('NOTA',x+s/2+1.5,y+46);lsp(c,0);fnt(c,700,104,CF);c.fillText(fq(g.q),x+s/2,y+142);fnt(c,600,24,BF);c.fillText(ell(c,qLab(g.q),s-24),x+s/2,y+s-24);c.restore()}
function shrHero(c,cx,cy,R,g){c.save();c.shadowColor='transparent';c.lineWidth=18;c.strokeStyle='rgba(255,255,255,.13)';c.beginPath();c.arc(cx,cy,R,0,Math.PI*2);c.stroke();
  c.strokeStyle=RED;c.lineCap='round';c.beginPath();c.arc(cx,cy,R,-Math.PI/2,-Math.PI/2+Math.PI*2*g.q/7);c.stroke();
  c.fillStyle='rgba(255,255,255,.8)';c.textAlign='center';fnt(c,700,30,BF);lsp(c,5);c.fillText('NOTA',cx+2.5,cy-R*.4);lsp(c,0);
  c.fillStyle='#fff';fnt(c,700,R*.92,CF);c.fillText(fq(g.q),cx,cy+R*.3);fnt(c,600,40,BF);c.fillStyle='rgba(255,255,255,.9)';c.fillText(qLab(g.q),cx,cy+R*.66);c.restore()}
function shrDumb(c,cx,cy,k,col){c.save();c.translate(cx,cy);c.rotate(-.38);c.scale(k,k);c.translate(-256,-256);c.fillStyle=col;rrp(c,150,242,212,28,8);c.fill();
  for(const[x,w,y,h,r]of[[124,46,168,176,14],[86,34,194,124,12],[70,18,232,48,6]]){rrp(c,x,y,w,h,r);c.fill();rrp(c,512-x-w,y,w,h,r);c.fill()}c.restore()}
function shrBlock(c,m,o,bw){const rows=[],bd=o.nota&&o.badge?200:0,tw=bw-(bd?bd+32:0);
  const T=fitTitle(c,m.name.toUpperCase(),tw),tl=T.L,lh=Math.round(T.px*.94),bl=Math.round(T.px*.83);
  rows.push({h:Math.max(bl+(tl.length-1)*lh+50,bd),d(x,y){c.fillStyle='#fff';c.textAlign='left';fnt(c,700,T.px,CF);tl.forEach((l,i)=>c.fillText(l,x,y+bl+i*lh));
    fnt(c,500,36,BF);c.fillStyle='rgba(255,255,255,.88)';c.fillText(ell(c,m.date,tw),x,y+bl+(tl.length-1)*lh+50);if(bd)shrBadge(c,x+bw-bd,y,bd,m.g)}});
  if(o.res)rows.push({g:40,h:134,d(x,y){const cw=bw/3;c.fillStyle='rgba(255,255,255,.4)';c.fillRect(x,y,bw,3);
    [[m.dur,'DURACIÓN'],[m.vol,'KG LEVANTADOS'],[String(m.sets),m.sets===1?'SERIE':'SERIES']].forEach(([v,l],i)=>{const xx=x+i*cw;c.fillStyle='#fff';fitF(c,v,700,84,CF,cw-20);c.fillText(v,xx,y+94);
      fnt(c,600,24,BF);lsp(c,2);c.fillStyle='rgba(255,255,255,.78)';c.fillText(ell(c,l,cw-16),xx,y+130);lsp(c,0)})}});
  if(o.pr&&m.prs.length){const L=m.prs.slice(0,3),more=m.prs.length-L.length;rows.push({g:44,h:58+L.length*60+(more?46:0),d(x,y){
    fnt(c,700,24,BF);lsp(c,2);const lab='RÉCORDS DEL DÍA',lw=c.measureText(lab).width+34;c.save();c.shadowColor='transparent';c.fillStyle=RED;rrp(c,x,y,lw,42,21);c.fill();c.lineWidth=3;c.strokeStyle=LINE;c.stroke();c.restore();c.fillStyle=INK;c.fillText(lab,x+18,y+30);lsp(c,0);
    L.forEach(([n,v],i)=>{const yy=y+100+i*60;fnt(c,700,44,CF);const vw=c.measureText(v).width;c.fillStyle='#fff';c.textAlign='right';c.fillText(v,x+bw,yy);c.textAlign='left';fnt(c,600,36,BF);c.fillText(ell(c,n,bw-vw-28),x,yy)});
    if(more){fnt(c,500,30,BF);c.fillStyle='rgba(255,255,255,.82)';c.fillText('+'+pl(more,'récord más','récords más'),x,y+58+L.length*60+36)}}})}
  return{h:rows.reduce((a,r,i)=>a+r.h+(i?r.g:0),0),d(x,y){rows.forEach((r,i)=>{if(i)y+=r.g;r.d(x,y);y+=r.h})}}}
/* dibuja la imagen en el canvas cv: modo color (sin foto), foto o sticker; formato historia 1080x1920 o publicación 1080x1350 */
function shrRender(d,cv){const w=S.wo[d.id],m=shrModel(w),W=1080,c=cv.getContext('2d'),mode=d.mode==='foto'&&!d.img?'color':d.mode,story=d.fmt!=='post'||mode==='sticker';
  const hero=mode==='color'&&story&&d.nota,pad=mode==='sticker'?56:76,bw=W-2*pad,blk=shrBlock(c,m,{res:d.res,pr:d.pr,nota:d.nota,badge:!hero},bw);
  const H=mode==='sticker'?blk.h+pad*2+76:story?1920:1350,safeT=mode==='sticker'?pad:story?230:84,safeB=story?270:84;
  cv.width=W;cv.height=H;c.textBaseline='alphabetic';c.textAlign='left';
  if(mode==='foto'){const im=d.img,iw=im.width,ih=im.height,k=Math.max(W/iw,H/ih);c.drawImage(im,(W-iw*k)/2,(H-ih*k)/2,iw*k,ih*k);
    let gr=c.createLinearGradient(0,0,0,safeT+200);gr.addColorStop(0,'rgba(0,0,0,.55)');gr.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=gr;c.fillRect(0,0,W,safeT+200);
    const top=Math.max(0,H-safeB-blk.h-260);gr=c.createLinearGradient(0,top,0,H);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.4,'rgba(0,0,0,.58)');gr.addColorStop(1,'rgba(0,0,0,.86)');c.fillStyle=gr;c.fillRect(0,top,W,H-top)}
  else if(mode==='color'){c.fillStyle='#140d1b';c.fillRect(0,0,W,H);let gr=c.createRadialGradient(W*.9,-H*.05,0,W*.9,-H*.05,W*1.15);gr.addColorStop(0,'rgba(255,77,90,.6)');gr.addColorStop(1,'rgba(255,77,90,0)');c.fillStyle=gr;c.fillRect(0,0,W,H);
    gr=c.createRadialGradient(-W*.1,H*1.05,0,-W*.1,H*1.05,W*1.1);gr.addColorStop(0,'rgba(124,58,237,.55)');gr.addColorStop(1,'rgba(124,58,237,0)');c.fillStyle=gr;c.fillRect(0,0,W,H);shrDumb(c,W*.8,story?H*.17:H*.2,1.55,'rgba(255,255,255,.045)')}
  if(mode!=='color'){c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=mode==='sticker'?14:22;c.shadowOffsetY=2}
  if(mode==='sticker'){blk.d(pad,pad);shrBrand(c,pad,pad+blk.h+66,44);return cv}
  shrBrand(c,pad,safeT+50,64);
  let by=H-safeB-blk.h;if(mode==='color'&&story&&!d.nota)by=Math.min(by,Math.round((H-blk.h)/2+40));
  if(hero){const top=safeT+90,R=Math.max(150,Math.min(250,(by-top)/2-50));shrHero(c,W/2,top+(by-top)/2-10,R,m.g)}
  blk.d(pad,by);return cv}
const shrName=d=>'lightw-'+dkey(S.wo[d.id].start)+(d.mode==='sticker'?'-sticker.png':'.jpg');
const shrBlob=(cv,d)=>new Promise(r=>cv.toBlob(r,d.mode==='sticker'?'image/png':'image/jpeg',.9));
async function shrDraw(d,s){const cv=$('#shr-c',s.el);if(!cv||!S.wo[d.id])return;const tok=d.tok=(d.tok||0)+1;d.out=null;await shrFonts();if(d.tok!==tok||!cv.isConnected)return;
  shrRender(d,cv);const b=await shrBlob(cv,d);if(d.tok===tok&&b)d.out={b,name:shrName(d)}}
async function shrOut(d){if(d.out)return d.out;await shrFonts();const cv=shrRender(d,document.createElement('canvas'));const b=await shrBlob(cv,d);if(!b)throw 0;return{b,name:shrName(d)}}
SH.shr={html(d){const w=S.wo[d.id];if(!w)return shHd(closeB(),'Compartir')+'<div class="sh-body"><p class="mute">Este entreno ya no existe.</p></div>';
  let x=shHd(closeB('Volver'),'Compartir')+'<div class="sh-body"><div class="shr-prev'+(d.mode==='sticker'?' chk':'')+'"><canvas id="shr-c" role="img" aria-label="Vista previa de la imagen para compartir"></canvas></div>';
  x+='<div class="scroll chips">'+[['color','Sin foto'],['foto','Con foto'],['sticker','Sticker']].map(([k,l])=>k==='foto'&&!d.img?'<label class="chip filebtn">'+ic('cam')+'&nbsp;'+l+'<input type="file" accept="image/*" data-ch="shrPhoto"></label>':'<button class="chip'+(d.mode===k?' on':'')+'" data-act="shrMode" data-m="'+k+'">'+l+'</button>').join('')+'</div>';
  if(d.mode!=='sticker')x+='<div class="scroll chips">'+[['story','Historia'],['post','Publicación']].map(([k,l])=>'<button class="chip'+(d.fmt===k?' on':'')+'" data-act="shrFmt" data-f="'+k+'">'+l+'</button>').join('')+'</div>';
  if(d.mode==='foto')x+='<label class="btn alt wide filebtn">'+ic('cam')+' Cambiar foto<input type="file" accept="image/*" data-ch="shrPhoto"></label>';
  x+='<label class="tog"><input type="checkbox" data-ch="shrOpt" data-k="res"'+(d.res?' checked':'')+'> Resumen: tiempo, kilos y series</label>';
  if(shrModel(w).prs.length)x+='<label class="tog"><input type="checkbox" data-ch="shrOpt" data-k="pr"'+(d.pr?' checked':'')+'> Récords del día</label>';
  x+='<label class="tog"><input type="checkbox" data-ch="shrOpt" data-k="nota"'+(d.nota?' checked':'')+'> Nota del entreno</label>';
  if(d.mode==='sticker')x+='<p class="small mute">El sticker no tiene fondo. Guárdalo y, en tu historia de Instagram, ponlo encima de tu foto con el sticker de foto.</p>';
  x+='<div class="shr-act"><div class="row2"><button class="btn" data-act="shrShare">'+ic('share')+' Compartir</button><button class="btn alt" data-act="shrSave">'+ic('dl')+' Guardar imagen</button></div></div>';
  return x+'</div>'},
 after(d,s){shrDraw(d,s)}};


/* -- corregir hora y duración de un entreno -- */
const tmeB=w=>{const long=w.end&&w.end-w.start>3*36e5;return'<button class="tme-b'+(long?' warn':'')+'" data-act="tmeOpen" data-id="'+esc(w.id)+'">'+ic('timer')+'<span>'+(long?'¿Duró '+fmin(w.end-w.start)+'? Corrige la hora':'De '+ftime(w.start)+' a '+ftime(w.end||w.start))+'</span><em>Editar</em></button>'};
function tmeSum(d){return'Terminaste a las '+ftime(d.e)+(new Date(d.e).toDateString()!==new Date(d.s).toDateString()?' del día siguiente':'')+' · '+fmin(d.e-d.s)}
SH.tme={html(d){const w=S.wo[d.id];if(!w)return shHd(closeB(),'Hora y duración')+'<div class="sh-body"><p class="mute">Este entreno ya no existe.</p></div>';
  const m=Math.max(1,Math.round((d.e-d.s)/6e4));
  let x=shHd(closeB('Cancelar','x'),'Hora y duración','<button class="btn sm" data-act="tmeSave">Guardar</button>')+'<div class="sh-body"><p class="mute">'+esc(w.name)+'</p>';
  x+='<label class="l" for="tm-s">Empezaste</label><input id="tm-s" class="f" type="datetime-local" data-in="tmeS" value="'+dtl(d.s)+'">';
  x+='<label class="l">Duración</label><div class="row2 tm-d"><label class="l2">Horas<input class="f" inputmode="numeric" data-in="tmeH" value="'+(m/60|0)+'"></label><label class="l2">Minutos<input class="f" inputmode="numeric" data-in="tmeM" value="'+(m%60)+'"></label></div>';
  x+='<div class="scroll chips">'+(w.ls&&w.ls>d.s?'<button class="chip" data-act="tmeQ" data-e="'+(w.ls+3*6e4)+'">Hasta mi última serie ('+ftime(w.ls)+')</button>':'')+[45,60,75,90,120].map(n=>'<button class="chip" data-act="tmeQ" data-m="'+n+'">'+(n<60?n+' min':(n/60|0)+' h'+(n%60?' '+n%60:''))+'</button>').join('')+'</div>';
  return x+'<p class="big mt" id="tm-sum">'+esc(tmeSum(d))+'</p></div>'}};
/* -- ejercicio propio -- */
SH.cex={html(d){const c=d.c;
  let x=shHd(closeB('Cancelar','x'),d.isNew?'Nuevo ejercicio':'Editar ejercicio','<button class="btn sm" data-act="cexSave">Guardar</button>')+'<div class="sh-body">';
  x+='<label class="l" for="cx-n">Nombre</label><input id="cx-n" class="f" data-in="cxF" data-k="n" value="'+esc(c.n||'')+'" placeholder="Ej: Remo en máquina Hammer" autocomplete="off">';
  x+='<label class="l" for="cx-g">Grupo</label><select id="cx-g" class="f" data-ch="cxF" data-k="g">'+Object.keys(GRP).map(g=>'<option value="'+g+'"'+(c.g===g?' selected':'')+'>'+GRP[g]+'</option>').join('')+'</select>';
  x+='<label class="l" for="cx-t">Qué registras</label><select id="cx-t" class="f" data-ch="cxF" data-k="ty">'+Object.keys(TYN).map(t=>'<option value="'+t+'"'+((c.ty||'w')===t?' selected':'')+'>'+TYN[t]+'</option>').join('')+'</select>';
  x+='<label class="l" for="cx-q">Equipo</label><input id="cx-q" class="f" data-in="cxF" data-k="q" value="'+esc(c.q||'')+'" placeholder="Ej: Máquina, polea, mancuernas">';
  x+='<p class="l">Músculo principal</p><div class="days">'+Object.keys(MUS).map(m=>'<button class="chip'+((c.m||[]).includes(m)?' on':'')+'" data-act="cxMus" data-m="'+m+'" aria-pressed="'+(c.m||[]).includes(m)+'">'+MUS[m]+'</button>').join('')+'</div>';
  x+='<label class="l" for="cx-b">Animación parecida</label><select id="cx-b" class="f" data-ch="cxF" data-k="base"><option value="">Sin animación</option>'+EX.map(e=>'<option value="'+e.id+'"'+(c.base===e.id?' selected':'')+'>'+esc(e.n)+'</option>').join('')+'</select>';
  x+='<label class="l" for="cx-no">Notas o pasos</label><textarea id="cx-no" class="f" rows="3" data-in="cxF" data-k="note" placeholder="Ajustes de la máquina, técnica…">'+esc(c.note||'')+'</textarea>';
  if(!d.isNew)x+='<button class="btn bad wide mt" data-act="cexDel">'+ic('trash')+' Borrar ejercicio</button>';
  return x+'</div>'}};

/* -- ajustes -- */
SH.set={html(){const[c,t]=syncState();
  let x=shHd(closeB('Volver'),'Ajustes')+'<div class="sh-body">';
  x+='<section class="setb"><h3 class="sec">Dónde se guarda</h3><p><span data-sync class="sync s-'+c+'">'+esc(t)+'</span></p><p class="mute">'+(SA?'Tus rutinas y entrenos se guardan en este teléfono y funcionan sin internet. Descarga un respaldo de vez en cuando: si borras los datos de Chrome o cambias de teléfono, con ese archivo lo recuperas todo.':MODE==='local'?'No hay conexión con tu cuenta de Claude en esta vista. Tus datos quedan solo en este navegador: descarga respaldos seguido.':'Tus rutinas y entrenos se guardan en tu cuenta de Claude, así que los ves en el celular y en el computador. Solo tú puedes verlos.')+'</p>'+(S.prof.bk?'<p class="mute">Último respaldo: '+esc(fdate(S.prof.bk,{day:'numeric',month:'long',year:'numeric'}))+'.</p>':'')+'</section>';
  x+='<label class="l" for="st-r">Descanso por defecto</label><select id="st-r" class="f" data-ch="stRest">'+RESTS.map(s=>'<option value="'+s+'"'+(S.prof.rest==s?' selected':'')+'>'+fdur(s*1000)+'</option>').join('')+'</select>';
  x+='<label class="l" for="st-g">Meta de días por semana</label><select id="st-g" class="f" data-ch="stGoal">'+[1,2,3,4,5,6,7].map(n=>'<option'+(S.prof.goal==n?' selected':'')+'>'+n+'</option>').join('')+'</select>';
  x+='<label class="tog"><input type="checkbox" data-ch="stSound"'+(S.prof.sound?' checked':'')+'> Sonido al terminar el descanso</label>';
  if(NTOK)x+='<label class="tog"><input type="checkbox" data-ch="stNt"'+(ntOn()?' checked':'')+'> Ver el descanso en las notificaciones</label><p class="small mute" style="margin:2px 0 0 34px">Si sales de la app o bloqueas el teléfono, ves cuánto te queda y te avisa cuando termina.</p>';
  x+='<h3 class="sec">Respaldo</h3><p class="mute">Un archivo con todas tus rutinas, entrenos y pesos. Guárdalo donde quieras.</p><div class="row2">'+(DLS||SA?'<button class="btn alt" data-act="bkDl">'+ic('dl')+' Descargar</button>':'')+(SA&&navigator.canShare?'<button class="btn alt" data-act="bkShare">'+ic('ul')+' Compartir</button>':'')+'<button class="btn alt" data-act="bkCopy">'+ic('copy')+' Copiar</button></div>';
  x+='<label class="btn alt wide filebtn mt">'+ic('ul')+' Restaurar desde archivo<input type="file" accept=".json,application/json" data-ch="bkFile"></label>';
  x+='<h3 class="sec">Traer tus datos de Hevy</h3><ol class="steps"><li>En Hevy abre Perfil → Ajustes → Exportar e importar datos (Export &amp; Import Data).</li><li>Exporta tus entrenamientos. Te llega un archivo .csv.</li><li>Súbelo aquí. Sirve el .csv o el .xlsx, y también el archivo de Strong.</li></ol>';
  x+='<label class="tog"><input type="checkbox" id="imp-rt" checked> Crear rutinas con tus últimos entrenos</label><label class="btn wide filebtn">'+ic('ul')+' Elegir archivo (.csv o .xlsx)<input type="file" accept=".csv,.xlsx,.xls,text/csv,text/plain,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel" data-ch="impFile"></label>';
  if(SA)x+='<h3 class="sec">La app</h3>'+(INSTALL?'<button class="btn wide" data-act="appInstall">'+ic('dl')+' Instalar en este teléfono</button>':'')+'<button class="btn alt wide mt" data-act="appCheck">'+ic('repeat')+' Buscar actualizaciones</button>'+(APPV?'<p class="small mute mt">Versión '+esc(APPV)+'</p>':'');
  x+='<h3 class="sec">Borrar</h3><button class="btn bad wide" data-act="wipe">'+ic('trash')+' Borrar todos mis datos</button>';
  return x+'</div>'}};

/* ===== Descanso y reloj ===== */
let AC=null,BEEP=[];
function beepIn(sec){if(!S.prof.sound)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();for(const o of BEEP)try{o.stop()}catch(e){}BEEP=[];
  for(const k of[0,.32]){const t=AC.currentTime+Math.max(.05,sec)+k,o=AC.createOscillator(),g=AC.createGain();o.frequency.value=k?1175:880;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.3,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.26);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+.3);BEEP.push(o)}}catch(e){}}
function stopBeep(){for(const o of BEEP)try{o.stop()}catch(e){}BEEP=[]}
function startRest(sec,i,j){if(!S.act||!sec)return;S.act.re=Date.now()+sec*1000;S.act.rd=sec*1000;RP=[i|0,j|0];beepIn(sec);restUI();restSync()}
/* aviso del descanso en las notificaciones (solo la app instalada): el service worker lleva la cuenta */
let RP=null,RSIG='',RST=0;
function ntOn(){return !!(NTOK&&Notification.permission==='granted'&&S.prof.nt!==0)}
function nextUp(){const a=S.act;if(!a||!a.items.length)return'';const n=a.items.length,[i0,j0]=RP&&RP[0]<n?RP:[0,-1];
  for(let k=0;k<=n;k++){const i=(i0+k)%n,it=a.items[i],j=it.sets.findIndex((s,x)=>!s.d&&(k||x>j0));if(j>=0)return exOf(it.ex).n+' · '+({w:'calentamiento',f:'serie al fallo',d:'drop set'}[it.sets[j].t]||'serie '+setLab(it.sets,j))}return''}
function restSync(force){if(!NTOK||!SWR||!SWR.active)return;const a=S.act,end=ntOn()&&a&&a.re?a.re:0,nx=end?nextUp():'',sig=end+'|'+nx,now=Date.now();
  if(!force&&sig===RSIG&&!(end>now&&now-RST>6e4))return;
  RSIG=sig;RST=now;try{SWR.active.postMessage({t:'rest',end,nx})}catch(e){}}
function restClear(){if(SWR&&SWR.getNotifications)SWR.getNotifications({tag:'rest'}).then(l=>l.forEach(n=>n.close())).catch(()=>{})}
function restUI(){const el=$('#rest');if(!el)return;const a=S.act;if(!a||!a.re||a.re<Date.now()-4000){el.hidden=true;el.innerHTML='';return}
  if(!el.innerHTML)el.innerHTML='<div class="rest-b"><i></i></div><button class="rb" data-act="restAdj" data-d="-15" aria-label="Quitar 15 segundos">−15</button><div class="rest-c"><small>Descanso</small><b></b></div><button class="rb" data-act="restAdj" data-d="15" aria-label="Sumar 15 segundos">+15</button><button class="btn sm" data-act="restSkip">Saltar</button>';
  el.hidden=false;const left=a.re-Date.now();$('b',el).textContent=left>0?fdur(left):'¡Listo!';$('.rest-b i',el).style.width=Math.max(0,Math.min(100,left/a.rd*100))+'%';el.classList.toggle('end',left<=0)}
function tick(){const a=S.act;if(a){for(const el of $$('[data-clock]'))el.textContent=fdur(Date.now()-a.start);const r=$('#mini .mini-r');if(r){const l=(a.re||0)-Date.now();r.textContent=l>0?'Descanso '+fdur(l):''}}restUI();restSync()}
setInterval(tick,500);

/* ===== Acciones ===== */
const ACT={},IN={},CHG={};
ACT.tab=b=>{const o=TABS.indexOf(TAB),n=TABS.indexOf(b.dataset.t);TAB=b.dataset.t;$('#view').scrollTop=0;renderView();if(o!==n)viewAnim(n>o?'go-l':'go-r')};
function viewAnim(c){if(RM)return;const v=$('#view');v.classList.remove('go-l','go-r','go-in');void v.offsetWidth;v.classList.add(c);clearTimeout(v._t);v._t=setTimeout(()=>v.classList.remove(c),700)}
ACT.close=()=>closeSheet();
ACT.settings=()=>openSheet('set',{});
ACT.exInfo=b=>openSheet('exd',{id:b.dataset.ex});
ACT.exG=b=>{EXQ.g=b.dataset.g;for(const c of $$('[data-act="exG"]')){const on=c.dataset.g===EXQ.g;c.classList.toggle('on',on);c.setAttribute('aria-pressed',on)}$('#ex-list').innerHTML=exList(EXQ)};
IN.exQ=t=>{EXQ.q=t.value;$('#ex-list').innerHTML=exList(EXQ)};
ACT.pkG=b=>{const d=top().data;d.q.g=b.dataset.g;for(const c of $$('[data-act="pkG"]',top().el)){const on=c.dataset.g===d.q.g;c.classList.toggle('on',on);c.setAttribute('aria-pressed',on)}$('#pk-list',top().el).innerHTML=exList(d.q,d)};
IN.pkQ=t=>{const d=top().data;d.q.q=t.value;$('#pk-list',top().el).innerHTML=exList(d.q,d)};
ACT.pkT=b=>{const s=top(),d=s.data,id=b.dataset.ex;if(d.single){closeSheet(s);d.cb([id]);return}d.sel.has(id)?d.sel.delete(id):d.sel.add(id);b.classList.toggle('sel',d.sel.has(id));b.setAttribute('aria-pressed',d.sel.has(id));const k=$('[data-act="pkDone"]',s.el);k.disabled=!d.sel.size;k.textContent='Agregar'+(d.sel.size?' ('+d.sel.size+')':'')};
ACT.pkDone=()=>{const s=top(),ids=[...s.data.sel];closeSheet(s);s.data.cb(ids)};
/* reproductor */
const PP=b=>b.closest('.player')._p;
ACT.p3Reset=b=>{const p=PP(b);if(p.m3)p.m3.reset()};
ACT.pPlay=b=>{const p=PP(b);p.play=!p.play;b.innerHTML=ic(p.play?'pause':'play');b.setAttribute('aria-label',p.play?'Pausar':'Reproducir');kick()};
ACT.pSpd=b=>{const p=PP(b);p.spd=p.spd===1?.5:p.spd===.5?.25:1;b.textContent=(p.spd===1?'1':p.spd===.5?'½':'¼')+'×'};
ACT.pMus=b=>{const p=PP(b);p.mus=p.mus?null:new Set([...p.ex.m,...p.ex.m2]);b.classList.toggle('on',!!p.mus);b.setAttribute('aria-pressed',!!p.mus);drawP(p)};
IN.pScrub=t=>{const p=PP(t);p.play=false;const b=$('.pp',p.host);b.innerHTML=ic('play');b.setAttribute('aria-label','Reproducir');p.ph=+t.value/1000;drawP(p)};
/* rutinas */
ACT.addTemplates=()=>{let o=maxO();const now=Date.now();for(const t of TPL){const id=uid();S.rt[id]={id,name:t.n,f:'Mi semana',days:t.d,o:++o,note:'',created:now,upd:now,items:t.x.map(([ex,n,rr,rest])=>({ex,rest,rr,note:'',sets:Array.from({length:n},()=>({t:'n',kg:null,r:lowB(rr)}))}))};dirty('rt:'+id)}refresh();toast('Listo: tu semana tiene 4 rutinas')};
ACT.newRoutine=()=>openSheet('red',{isNew:true,r:{id:uid(),name:'',f:'',days:[],o:maxO()+1,note:'',items:[]},ch:0});
ACT.editRoutine=b=>{const r=S.rt[b.dataset.id];if(r)openSheet('red',{isNew:false,r:clone(r),ch:0})};
ACT.rtMenu=async b=>{const r=S.rt[b.dataset.id];if(!r)return;const v=await menu(r.name,[['Empezar','go'],['Editar','ed'],['Duplicar','dup'],['Mover arriba','up'],['Mover abajo','dn'],['Eliminar','del','bad']]);
  if(v==='go')startRoutine(r.id);else if(v==='ed')ACT.editRoutine(b);
  else if(v==='dup'){const c=clone(r);c.id=uid();c.name=r.name+' (copia)';c.o=maxO()+1;c.created=c.upd=Date.now();S.rt[c.id]=c;dirty('rt:'+c.id);refresh();toast('Rutina duplicada')}
  else if(v==='up'||v==='dn'){const l=sortedRt().filter(x=>(x.f||'')===(r.f||''));const i=l.indexOf(r),j=i+(v==='up'?-1:1);if(j<0||j>=l.length)return;l.splice(i,1);l.splice(j,0,r);l.forEach((x,k)=>{if(x.o!==k+1){x.o=k+1;dirty('rt:'+x.id)}});refresh()}
  else if(v==='del'){if(await ask('¿Eliminar «'+r.name+'»?','Tus entrenos guardados no se borran.',[['Eliminar','y','bad'],['Cancelar',null]])==='y'){delete S.rt[r.id];dirty('rt:'+r.id);refresh()}}};
IN.reName=t=>{const d=top().data;d.r.name=t.value;d.ch=1};IN.reFolder=t=>{const d=top().data;d.r.f=t.value.trim();d.ch=1};IN.reNote=t=>{const d=top().data;d.r.note=t.value;d.ch=1};
ACT.reDay=b=>{const d=top().data,n=+b.dataset.d,a=d.r.days||(d.r.days=[]);const i=a.indexOf(n);i<0?a.push(n):a.splice(i,1);b.classList.toggle('on',i<0);b.setAttribute('aria-pressed',i<0);d.ch=1};
ACT.reAddEx=()=>{const s=top();pickEx('Agregar a la rutina',ids=>{for(const id of ids){const ty=exOf(id).ty;s.data.r.items.push({ex:id,rest:null,rr:'',note:'',sets:Array.from({length:ty==='c'||ty==='t'?1:3},()=>({t:'n'}))})}s.data.ch=1;renderSheet(s,1)})};
ACT.reMv=b=>{const s=top(),a=s.data.r.items,i=+b.dataset.i,j=i+ +b.dataset.d;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];s.data.ch=1;renderSheet(s,1)};
ACT.reRm=b=>{const s=top();s.data.r.items.splice(+b.dataset.i,1);s.data.ch=1;renderSheet(s,1)};
IN.reRr=t=>{const d=top().data;d.r.items[+t.dataset.i].rr=t.value;d.ch=1};
CHG.reRest=t=>{const d=top().data;d.r.items[+t.dataset.i].rest=+t.value;d.ch=1};
IN.reSet=t=>{const d=top().data,row=t.closest('.set'),s=d.r.items[+row.dataset.i].sets[+row.dataset.j],k=t.dataset.k;s[k]=k==='r'||k==='s'?pint(t.value):pnum(t.value);d.ch=1};
ACT.reSetAdd=b=>{const s=top(),it=s.data.r.items[+b.dataset.i],l=it.sets[it.sets.length-1];it.sets.push(l?{...clone(l),t:'n'}:{t:'n'});s.data.ch=1;renderSheet(s,1)};
ACT.reSetRm=b=>{const s=top(),row=b.closest('.set');s.data.r.items[+row.dataset.i].sets.splice(+row.dataset.j,1);s.data.ch=1;renderSheet(s,1)};
ACT.reSetT=async b=>{const s=top(),row=b.closest('.set'),st=s.data.r.items[+row.dataset.i].sets[+row.dataset.j];const v=await menu('Tipo de serie',[['Normal','n'],['Calentamiento','w'],['Al fallo','f'],['Drop set','d']]);if(v){st.t=v;s.data.ch=1;renderSheet(s,1)}};
ACT.redCancel=async()=>{const s=top();if(s.data.ch&&await ask('¿Salir sin guardar?','Perderás los cambios de esta rutina.',[['Salir sin guardar','y','bad'],['Seguir editando',null]])!=='y')return;closeSheet(s)};
ACT.redSave=()=>{const s=top(),r=s.data.r;r.name=(r.name||'').trim()||'Rutina sin nombre';r.upd=Date.now();if(!r.created)r.created=r.upd;S.rt[r.id]=clone(r);dirty('rt:'+r.id);closeSheet(s);toast('Rutina guardada');refresh()};
ACT.reDel=async()=>{const s=top(),r=s.data.r;if(await ask('¿Eliminar «'+(r.name||'esta rutina')+'»?','Tus entrenos guardados no se borran.',[['Eliminar','y','bad'],['Cancelar',null]])==='y'){delete S.rt[r.id];dirty('rt:'+r.id);closeSheet(s);refresh()}};
ACT.exToRoutine=async b=>{const rts=sortedRt();if(!rts.length){toast('Primero crea una rutina');return}const v=await menu('Agregar a…',rts.map(r=>[r.name,r.id]));if(!v)return;const r=S.rt[v],ty=exOf(b.dataset.ex).ty;r.items.push({ex:b.dataset.ex,rest:null,rr:'',note:'',sets:Array.from({length:ty==='c'||ty==='t'?1:3},()=>({t:'n'}))});r.upd=Date.now();dirty('rt:'+r.id);toast('Agregado a «'+r.name+'»')};
/* empezar entreno */
async function canStart(){if(!S.act)return true;const v=await ask('Ya tienes un entreno en curso','«'+(S.act.name||'Entreno')+'» sigue abierto.',[['Volver a ese entreno','go'],['Descartarlo y empezar otro','new','bad'],['Cancelar',null]]);if(v==='go')openLogger();if(v==='new'){S.act=null;dirty('act');return true}return false}
function newAct(name,items,rid){S.act={id:uid(),name,rid:rid||null,start:Date.now(),upd:Date.now(),note:'',items:items.map(it=>({ex:it.ex,rest:it.rest||null,rr:it.rr||'',note:it.note||'',sets:(it.sets&&it.sets.length?it.sets:[{t:'n'}]).map(s=>({t:s.t||'n',tk:s.kg??null,tr:s.r??null,ts:s.s??null,tmin:s.min??null,tkm:s.km??null,kg:null,r:null,s:null,min:null,km:null,d:false}))}))};dirty('act',50);openLogger();refresh()}
async function startRoutine(id){const r=S.rt[id];if(!r||!await canStart())return;newAct(r.name,r.items,r.id)}
ACT.startRoutine=b=>startRoutine(b.dataset.id);
ACT.startEmpty=async()=>{if(!await canStart())return;newAct('Entreno libre',[],null)};
function openLogger(){if(!S.act)return;const s=findSheet('log');if(s){renderSheet(s,1);return}openSheet('log',{mode:'live'})}
ACT.openLogger=openLogger;
ACT.minimize=()=>{const s=findSheet('log');if(s)closeSheet(s)};
IN.lgName=t=>{const d=findSheet('log').data,w=W(d);w.name=t.value;touch(d)};IN.lgNote=t=>{const d=findSheet('log').data,w=W(d);w.note=t.value;touch(d)};
IN.blkNote=t=>{const d=findSheet('log').data,w=W(d);w.items[+t.dataset.i].note=t.value;touch(d)};
IN.setVal=t=>{const d=findSheet('log').data,w=W(d),row=t.closest('.set'),s=w.items[+row.dataset.i].sets[+row.dataset.j],k=t.dataset.k;s[k]=k==='r'||k==='s'?pint(t.value):pnum(t.value);if(s.d){const g=$('#lgsum');if(g)g.innerHTML=lgSum(w)}touch(d)};
const REQ={w:['kg','r'],bw:['r'],t:['s'],c:['min']};
ACT.toggleSet=b=>{const sh=findSheet('log'),d=sh.data,w=W(d),row=b.closest('.set'),i=+row.dataset.i,j=+row.dataset.j,it=w.items[i],s=it.sets[j],ex=exOf(it.ex);
  if(!s.d){const p=prevAt(prevSets(it.ex,w.id),j,it.sets);for(const c of COLS[ex.ty])if(s[c]==null){const v=ph(s,p,c);if(v!=='')s[c]=pnum(v)}
    if(REQ[ex.ty].some(c=>s[c]==null)){toast(ex.ty==='w'?'Escribe el peso y las repeticiones':ex.ty==='t'?'Escribe los segundos':ex.ty==='c'?'Escribe los minutos':'Escribe las repeticiones');$('input',row)?.focus();return}
    s.d=true;const b0=BEST[it.ex];s.pr=ex.ty==='w'&&b0&&b0.e1>0&&e1(s)>b0.e1&&s.t!=='w'?1:0;if(d.mode!=='edit'){w.la=Date.now();startRest(it.rest||S.prof.rest,i,j)}}
  else{s.d=false;s.pr=0}
  logRow(i,j);if(s.d){const r=$('.set[data-i="'+i+'"][data-j="'+j+'"]',sh.el);if(r){r.classList.add('just');setTimeout(()=>r.classList.remove('just'),650)}if(SA)try{navigator.vibrate&&navigator.vibrate(12)}catch(e){}}touch(d)};
ACT.usePrev=b=>{const d=findSheet('log').data,w=W(d),row=b.closest('.set'),i=+row.dataset.i,j=+row.dataset.j,it=w.items[i],p=prevAt(prevSets(it.ex,w.id),j,it.sets);if(!p)return;for(const c of COLS[exOf(it.ex).ty])it.sets[j][c]=p[c]??null;logRow(i,j);touch(d)};
ACT.addSet=b=>{const d=findSheet('log').data,w=W(d),i=+b.dataset.i,it=w.items[i],l=it.sets[it.sets.length-1];it.sets.push({t:'n',tk:l?(l.kg??l.tk):null,tr:l?(l.r??l.tr):null,ts:l?(l.s??l.ts):null,tmin:l?(l.min??l.tmin):null,tkm:l?(l.km??l.tkm):null,kg:null,r:null,s:null,min:null,km:null,d:d.mode==='edit'});logBlk(i);touch(d)};
ACT.setMenu=async b=>{const sh=findSheet('log'),d=sh.data,w=W(d),row=b.closest('.set'),i=+row.dataset.i,j=+row.dataset.j,it=w.items[i];
  const v=await menu('Serie '+setLab(it.sets,j),[['Normal','n'],['Calentamiento','w'],['Al fallo','f'],['Drop set','d'],['Borrar serie','del','bad']]);if(!v)return;
  if(v==='del'){it.sets.splice(j,1);if(!it.sets.length)it.sets.push({t:'n',d:d.mode==='edit'})}else it.sets[j].t=v;logBlk(i);touch(d)};
ACT.blkMenu=async b=>{const sh=findSheet('log'),d=sh.data,w=W(d),i=+b.dataset.i,it=w.items[i],ex=exOf(it.ex);
  const v=await menu(ex.n,[['Ver cómo se hace','info'],['Cambiar descanso','rest'],['Mover arriba','up'],['Mover abajo','dn'],['Reemplazar ejercicio','rep'],['Quitar ejercicio','del','bad']]);
  if(v==='info')openSheet('exd',{id:it.ex});
  else if(v==='rest'){const r=await menu('Descanso entre series',RESTS.map(s=>[fdur(s*1000),s]));if(r){it.rest=r;logBlk(i);touch(d)}}
  else if(v==='up'||v==='dn'){const j=i+(v==='up'?-1:1);if(j<0||j>=w.items.length)return;[w.items[i],w.items[j]]=[w.items[j],w.items[i]];renderSheet(sh,1);touch(d)}
  else if(v==='rep')pickEx('Reemplazar por…',ids=>{it.ex=ids[0];renderSheet(sh,1);touch(d)},1);
  else if(v==='del'){if(it.sets.some(s=>s.d)&&await ask('¿Quitar '+ex.n+'?','Se borran sus series de este entreno.',[['Quitar','y','bad'],['Cancelar',null]])!=='y')return;w.items.splice(i,1);renderSheet(sh,1);touch(d)}};
ACT.lgAdd=()=>{const sh=findSheet('log');pickEx('Agregar al entreno',ids=>{const w=W(sh.data);for(const id of ids)w.items.push({ex:id,rest:null,rr:'',note:'',sets:[{t:'n',d:sh.data.mode==='edit'}]});renderSheet(sh,1);const b=$('.sh-body',sh.el);b.scrollTop=b.scrollHeight;touch(sh.data)})};
ACT.restAdj=b=>{const a=S.act;if(!a||!a.re)return;const d=+b.dataset.d*1000;a.re=Math.max(Date.now()+1000,a.re+d);a.rd=Math.max(a.rd+d,a.re-Date.now());beepIn((a.re-Date.now())/1000);restUI();restSync();dirty('act',800)};
ACT.restSkip=()=>{if(S.act){S.act.re=0;stopBeep();restUI();restSync();dirty('act',800)}};
ACT.discard=async()=>{if(await ask('¿Descartar este entreno?','No se guardará nada de lo que anotaste.',[['Descartar','y','bad'],['Seguir entrenando',null]])!=='y')return;S.act=null;stopBeep();dirty('act',50);closeSheet(findSheet('log'));refresh()};
const hasV=s=>['kg','r','s','min','km'].some(k=>s[k]!=null);
ACT.finish=async()=>{const w=S.act;if(!w)return;const all=w.items.flatMap(it=>it.sets),done=all.filter(s=>s.d).length,pend=all.filter(s=>!s.d&&hasV(s)).length;
  if(!done&&!pend){const v=await ask('No marcaste ninguna serie','Toca el visto de cada serie que hagas. ¿Quieres descartar este entreno?',[['Seguir entrenando',null,'btn'],['Descartar entreno','d','bad']]);if(v==='d'){S.act=null;stopBeep();dirty('act',50);closeSheet(findSheet('log'));refresh()}return}
  if(pend){const v=await ask(pend===1?'Hay 1 serie con datos sin marcar':'Hay '+pend+' series con datos sin marcar','¿Las cuento como hechas?',[['Sí, marcarlas como hechas','m',''],['No, guardar solo las marcadas','o'],['Volver',null]]);if(!v)return;if(v==='m'){for(const it of w.items){const ex=exOf(it.ex);for(const s of it.sets)if(!s.d&&hasV(s)&&REQ[ex.ty].every(c=>s[c]!=null))s.d=true}}}
  if(!all.some(s=>s.d)){toast('No hay series completas para guardar');return}
  const now=Date.now();if(now-w.start>3*36e5&&now-(w.la||w.start)>45*6e4){const e=w.la?Math.min(now,w.la+3*6e4):0;
    const v=await ask('¿Se te olvidó terminar?','Este entreno lleva abierto '+fmin(now-w.start)+'.'+(w.la?' Tu última serie fue '+fwhen(w.la)+'.':''),(e?[['Terminar a las '+ftime(e),'l','']]:[]).concat([['Elegir la hora','p',e?'alt':''],['Terminar ahora','n'],['Volver',null]]));
    if(!v)return;if(v==='l'){saveWorkout(e);return}const id=w.id;saveWorkout(now);if(v==='p')ACT.tmeOpen({dataset:{id}});return}
  saveWorkout()};
const PICK=['t','kg','r','s','min','km'];
function cleanSet(s){const o={};for(const k of PICK)if(s[k]!=null&&s[k]!=='')o[k]=s[k];if(!o.t)o.t='n';return o}
function markPR(rec){for(const it of rec.items){const ex=exOf(it.ex);if(ex.ty!=='w')continue;const b=BEST[it.ex];if(!b||!b.e1)continue;let best=null;for(const s of it.sets){delete s.pr;if(s.t!=='w'&&e1(s)>b.e1&&(!best||e1(s)>e1(best)))best=s}if(best)best.pr=1}}
function saveWorkout(endAt){const w=S.act,end=Math.max(w.start+6e4,endAt||Date.now());
  const items=w.items.map(it=>({ex:it.ex,note:it.note||'',sets:it.sets.filter(s=>s.d).map(cleanSet)})).filter(it=>it.sets.length);
  const rec={id:w.id,name:(w.name||'').trim()||'Entreno',rid:w.rid||null,start:w.start,end,note:w.note||'',items};if(w.la)rec.ls=w.la;markPR(rec);
  {const all=w.items.flatMap(it=>it.sets).filter(s=>s.t!=='w');rec.cp=all.length?Math.round(all.filter(s=>s.d).length/all.length*100)/100:1}
  S.wo[rec.id]=rec;dirty('wm:'+mkey(rec.start),50);S.act=null;stopBeep();dirty('act',50);derive();
  const sh=findSheet('log');if(sh)closeSheet(sh);refresh();openSheet('done',{id:rec.id})}
ACT.doneOk=()=>{const s=top(),w=S.wo[s.data.id],cb=$('#upd-rt',s.el);if(w&&cb&&cb.checked&&S.rt[w.rid]){const r=S.rt[w.rid],done=new Map(),used=new Set();
  for(const it of w.items)if(!done.has(it.ex))done.set(it.ex,it.sets.map(x=>{const c=cleanSet(x);delete c.pr;return c}));
  r.items=r.items.map(it=>{if(done.has(it.ex)&&!used.has(it.ex)){used.add(it.ex);return{...it,sets:done.get(it.ex)}}return it});
  for(const[ex,sets]of done)if(!used.has(ex))r.items.push({ex,rest:null,rr:'',note:'',sets});
  r.upd=Date.now();dirty('rt:'+r.id);toast('Rutina actualizada')}
  closeSheet(s);refresh()};
/* historial */
ACT.woOpen=b=>openSheet('wod',{id:b.dataset.id});
ACT.hisMore=()=>{HIS.n+=40;renderView()};
ACT.calM=b=>{const[y,m]=HIS.m.split('-').map(Number),d=new Date(y,m-1+ +b.dataset.d,1);HIS.m=mkey(d.getTime());renderView()};
ACT.woRepeat=async b=>{const w=S.wo[b.dataset.id];if(!w||!await canStart())return;closeSheet(findSheet('wod'));newAct(w.name,w.items.map(it=>({ex:it.ex,sets:it.sets.map(s=>({t:s.t,kg:s.kg,r:s.r,s:s.s,min:s.min,km:s.km}))})),w.rid&&S.rt[w.rid]?w.rid:null)};
ACT.woEdit=b=>{const w=S.wo[b.dataset.id];if(!w)return;const c=clone(w);c.items.forEach(it=>it.sets.forEach(s=>s.d=true));openSheet('log',{mode:'edit',w:c,old:mkey(w.start)})};
ACT.woMenu=async b=>{const w=S.wo[b.dataset.id];if(!w)return;const v=await menu(w.name,[['Compartir en redes','sh'],['Corregir hora y duración','tm'],['Repetir este entreno','rep'],['Editar','ed'],['Eliminar','del','bad']]);
  if(v==='sh')ACT.shrOpen(b);else if(v==='tm')ACT.tmeOpen(b);else if(v==='rep')ACT.woRepeat(b);else if(v==='ed')ACT.woEdit(b);
  else if(v==='del'&&await ask('¿Eliminar este entreno?','Se borra del historial y de tus gráficos.',[['Eliminar','y','bad'],['Cancelar',null]])==='y'){delete S.wo[w.id];dirty('wm:'+mkey(w.start));derive();closeSheet(findSheet('wod'));refresh();toast('Entreno eliminado')}};
/* corregir hora */
ACT.tmeOpen=b=>{const w=S.wo[b.dataset.id];if(w)openSheet('tme',{id:w.id,s:w.start,e:w.end||w.start+36e5})};
const tmeUpd=s=>{const o=$('#tm-sum',s.el);if(o)o.textContent=tmeSum(s.data)};
IN.tmeS=t=>{const s=findSheet('tme');if(!s)return;const d=s.data,v=new Date(t.value).getTime();if(isFinite(v)){const dur=d.e-d.s;d.s=v;d.e=v+dur;tmeUpd(s)}};
IN.tmeH=IN.tmeM=()=>{const s=findSheet('tme');if(!s)return;const h=pint($('[data-in=tmeH]',s.el).value)||0,m=pint($('[data-in=tmeM]',s.el).value)||0;s.data.e=s.data.s+(h*60+m)*6e4;tmeUpd(s)};
ACT.tmeQ=b=>{const s=findSheet('tme');if(!s)return;const d=s.data;d.e=b.dataset.e?+b.dataset.e:d.s+(+b.dataset.m)*6e4;const m=Math.max(0,Math.round((d.e-d.s)/6e4));$('[data-in=tmeH]',s.el).value=m/60|0;$('[data-in=tmeM]',s.el).value=m%60;tmeUpd(s)};
ACT.tmeSave=()=>{const s=findSheet('tme');if(!s)return;const d=s.data,w=S.wo[d.id];if(!w){closeSheet(s);return}const dur=d.e-d.s;
  if(!(dur>=6e4)){toast('La duración tiene que ser de al menos 1 minuto');return}if(dur>12*36e5){toast('El máximo son 12 horas');return}
  const old=mkey(w.start);w.start=d.s;w.end=d.e;S.wo[w.id]=w;dirty('wm:'+old);dirty('wm:'+mkey(w.start));derive();closeSheet(s);for(const k of['done','wod']){const x=findSheet(k);if(x)renderSheet(x,1)}refresh();toast('Hora guardada')};
/* compartir */
ACT.shrOpen=b=>{const w=S.wo[b.dataset.id];if(w)openSheet('shr',{id:w.id,mode:'color',fmt:'story',res:true,pr:true,nota:true,img:null})};
ACT.shrMode=b=>{const s=findSheet('shr');if(!s)return;s.data.mode=b.dataset.m;renderSheet(s,1)};
ACT.shrFmt=b=>{const s=findSheet('shr');if(!s)return;s.data.fmt=b.dataset.f;renderSheet(s,1)};
CHG.shrOpt=t=>{const s=findSheet('shr');if(!s)return;s.data[t.dataset.k]=t.checked;renderSheet(s,1)};
CHG.shrPhoto=async t=>{const s=findSheet('shr'),f=t.files&&t.files[0];t.value='';if(!s||!f)return;let im=null;
  try{im=await createImageBitmap(f,{imageOrientation:'from-image'})}catch(e){try{im=await new Promise((res,rej)=>{const u=URL.createObjectURL(f),i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=u})}catch(e2){}}
  if(!im){toast('No pude abrir esa foto');return}const d=s.data;if(d.img&&d.img.close)try{d.img.close()}catch(e){}d.img=im;d.mode='foto';renderSheet(s,1)};
async function shrSave(r){if(DLS){try{await DLS.save({filename:r.name,data:r.b});toast('Imagen guardada')}catch(e){const c=e&&e.code;toast(c==='declined'?'Guardado cancelado':c==='host_unavailable'?'Aquí no se pueden guardar imágenes: abre la app en el navegador':'No se pudo guardar la imagen')}return}
  if(SA){const u=URL.createObjectURL(r.b),a=document.createElement('a');a.href=u;a.download=r.name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(u);a.remove()},4000);toast('Imagen guardada en Descargas');return}
  toast('Esta vista no puede guardar imágenes')}
ACT.shrSave=async()=>{const s=findSheet('shr');if(!s)return;let r;try{r=await shrOut(s.data)}catch(e){toast('No pude crear la imagen');return}shrSave(r)};
ACT.shrShare=async()=>{const s=findSheet('shr');if(!s)return;let r;try{r=await shrOut(s.data)}catch(e){toast('No pude crear la imagen');return}
  const f=new File([r.b],r.name,{type:r.b.type});let ok=false;try{ok=!!(navigator.share&&navigator.canShare&&navigator.canShare({files:[f]}))}catch(e){}
  if(ok){try{await navigator.share({files:[f]});return}catch(e){if(e&&e.name==='AbortError')return}}
  shrSave(r)};
ACT.gradeInfo=b=>{const w=S.wo[b.dataset.id];if(!w)return;const g=woGrade(w),p=[];
  if(g.known)p.push(g.c>=1?'hiciste todas las series':'hiciste el '+Math.round(g.c*100)+' % de las series');
  if(g.n)p.push(g.up?'superaste tu última vez en '+g.up+' de '+pl(g.n,'ejercicio','ejercicios')+(g.eq?' e igualaste en '+g.eq:''):g.eq?'igualaste tu última vez en '+g.eq+' de '+pl(g.n,'ejercicio','ejercicios'):'no superaste tu última vez en ningún ejercicio');
  if(g.prs)p.push('lograste '+pl(g.prs,'récord','récords'));
  ask('Nota '+fq(g.q)+' · '+qLab(g.q),'Partes con un 4,0 por ir a entrenar. Sumas hasta 1,5 por hacer todas las series, hasta 1,0 por superar tu última vez en cada ejercicio y hasta 0,5 por récords. La nota máxima es 7,0.'+(p.length?' En este entreno '+(p.length>1?p.slice(0,-1).join(', ')+' y '+p[p.length-1]:p[0])+'.':''),[['Entendido',null,'btn']])};
IN.edStart=t=>{const d=findSheet('log').data,v=new Date(t.value).getTime();if(isFinite(v)){const dur=(d.w.end||d.w.start)-d.w.start;d.w.start=v;d.w.end=v+dur}};
IN.edDur=t=>{const d=findSheet('log').data,m=pint(t.value);if(m!=null)d.w.end=d.w.start+m*6e4};
ACT.edSave=()=>{const sh=findSheet('log'),d=sh.data,w=d.w;w.items=w.items.map(it=>({ex:it.ex,note:it.note||'',sets:it.sets.filter(s=>s.d).map(s=>{const c=cleanSet(s);if(s.pr)c.pr=1;return c})})).filter(it=>it.sets.length);
  if(!w.items.length){toast('El entreno quedó sin series');return}w.name=(w.name||'').trim()||'Entreno';
  S.wo[w.id]=w;dirty('wm:'+d.old);dirty('wm:'+mkey(w.start));derive();closeSheet(sh);const wd=findSheet('wod');if(wd)renderSheet(wd);refresh();toast('Cambios guardados')};
/* ejercicios propios */
ACT.newCustom=()=>openSheet('cex',{isNew:true,c:{id:'c'+uid(),n:'',g:EXQ.g&&EXQ.g!=='otro'?EXQ.g:'otro',ty:'w',q:'',m:[],base:'',note:''}});
ACT.editCustom=b=>{const c=S.ex[b.dataset.ex];if(c)openSheet('cex',{isNew:false,c:clone(c)})};
IN.cxF=t=>{top().data.c[t.dataset.k]=t.value};CHG.cxF=t=>{top().data.c[t.dataset.k]=t.value};
ACT.cxMus=b=>{const c=top().data.c,m=b.dataset.m,a=c.m||(c.m=[]);const i=a.indexOf(m);i<0?a.push(m):a.splice(i,1);b.classList.toggle('on',i<0);b.setAttribute('aria-pressed',i<0)};
ACT.cexSave=()=>{const s=top(),c=s.data.c;c.n=(c.n||'').trim();if(!c.n){toast('Ponle un nombre');$('#cx-n',s.el).focus();return}S.ex[c.id]=clone(c);dirty('ex:'+c.id);for(const k in TH)if(k.startsWith(c.id+'|'))delete TH[k];closeSheet(s);
  const pk=findSheet('pick');if(pk){pk.data.sel.add(c.id);pk.data.q={q:'',g:''};renderSheet(pk)}const ed=findSheet('exd');if(ed)renderSheet(ed);toast('Ejercicio guardado');refresh()};
ACT.cexDel=async()=>{const s=top(),c=s.data.c,used=Object.values(S.wo).some(w=>w.items.some(it=>it.ex===c.id));
  if(await ask('¿Borrar «'+c.n+'»?',used?'Aparece en tu historial: ahí quedará como «Ejercicio borrado».':'',[['Borrar','y','bad'],['Cancelar',null]])!=='y')return;delete S.ex[c.id];dirty('ex:'+c.id);closeSheet(s);const ed=findSheet('exd');if(ed)closeSheet(ed);refresh()};
/* progreso */
CHG.proEx=t=>{PRO.ex=t.value;PRO.m='';renderView()};
ACT.proM=b=>{PRO.m=b.dataset.m;renderView()};
ACT.bwAdd=()=>{const kg=pnum($('#bw-kg').value),d=$('#bw-d').value||dkey(Date.now());if(!kg||kg<20||kg>400){toast('Escribe tu peso en kg');$('#bw-kg').focus();return}
  S.body.e=S.body.e.filter(x=>x.d!==d).concat({d,kg:Math.round(kg*10)/10});dirty('body');renderView();toast('Peso anotado')};
ACT.bwDel=b=>{S.body.e=S.body.e.filter(x=>x.d!==b.dataset.d);dirty('body');renderView()};
/* ajustes */
CHG.stRest=t=>{S.prof.rest=+t.value;dirty('prof')};CHG.stGoal=t=>{S.prof.goal=+t.value;dirty('prof');refresh()};CHG.stSound=t=>{S.prof.sound=t.checked?1:0;dirty('prof')};
CHG.stNt=async t=>{if(!NTOK)return;if(!t.checked){S.prof.nt=0;dirty('prof');restSync(1);restClear();return}
  let p=Notification.permission;if(p==='default'){try{p=await Notification.requestPermission()}catch(e){p='denied'}}
  if(p==='granted'){S.prof.nt=1;dirty('prof');restSync(1);toast('Listo: el descanso saldrá en las notificaciones');return}
  t.checked=false;if(p==='denied')ask('Las notificaciones están bloqueadas','Para activarlas, mantén apretado el ícono de LightW → Información de la app → Notificaciones, y permítelas. Después vuelve a marcar esta opción.',[['Entendido',null,'btn']])};
const backup=()=>JSON.stringify({app:'mis-rutinas',v:1,at:Date.now(),rt:S.rt,ex:S.ex,wo:S.wo,prof:S.prof,body:S.body});
const bkName=()=>'lightw-respaldo-'+dkey(Date.now())+'.json';
const bkDone=()=>{S.prof.bk=Date.now();dirty('prof');const s=findSheet('set');if(s)renderSheet(s,1);refresh()};
ACT.bkShare=async()=>{const f=new File([backup()],bkName(),{type:'application/json'});try{if(!navigator.canShare||!navigator.canShare({files:[f]}))throw{name:'NotSupported'};await navigator.share({files:[f],title:'Respaldo de LightW'});bkDone();toast('Respaldo compartido')}catch(e){if(e&&e.name==='AbortError')return;toast('No se pudo compartir. Usa «Descargar».')}};
ACT.bkDl=async()=>{if(!DLS){if(!SA){toast('Usa «Copiar» en esta vista');return}const u=URL.createObjectURL(new Blob([backup()],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=bkName();document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(u);a.remove()},3000);bkDone();toast('Respaldo descargado en tu carpeta de descargas');return}
  try{await DLS.save({filename:bkName(),data:backup()});bkDone();toast('Respaldo descargado')}catch(e){const c=e&&e.code;toast(c==='declined'?'Descarga cancelada':c==='host_unavailable'?'Esta app no puede guardar archivos: abre la página en un navegador o usa «Copiar».':'No se pudo descargar. Prueba con «Copiar».')}};
ACT.bkCopy=async()=>{try{await navigator.clipboard.writeText(backup());bkDone();toast('Respaldo copiado: pégalo en una nota o correo')}catch(e){toast('No se pudo copiar en esta vista')}};
const readFile=f=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result||''));r.onerror=rej;r.readAsText(f)});
CHG.bkFile=async t=>{const f=t.files&&t.files[0];t.value='';if(!f)return;try{const j=JSON.parse(await readFile(f));if(!j||j.app!=='mis-rutinas')throw 0;
  const n={rt:0,wo:0,ex:0};for(const id in j.ex||{}){S.ex[id]=j.ex[id];dirty('ex:'+id);n.ex++}for(const id in j.rt||{}){S.rt[id]=j.rt[id];dirty('rt:'+id);n.rt++}
  const ms=new Set();for(const id in j.wo||{}){S.wo[id]=j.wo[id];ms.add(mkey(j.wo[id].start));n.wo++}ms.forEach(m=>dirty('wm:'+m));
  if(j.prof&&typeof j.prof==='object'){for(const k of['rest','goal','sound'])if(j.prof[k]!=null)S.prof[k]=j.prof[k];dirty('prof')}
  if(j.body&&Array.isArray(j.body.e)){const m=new Map(S.body.e.map(x=>[x.d,x]));j.body.e.forEach(x=>m.set(x.d,x));S.body.e=[...m.values()];dirty('body')}
  derive();refresh();ask('Respaldo restaurado',n.rt+' rutinas, '+n.wo+' entrenos y '+n.ex+' ejercicios propios. Se sumaron a lo que ya tenías.',[['Listo',1,'']])}catch(e){toast('Ese archivo no es un respaldo de esta app')}};
ACT.wipe=async()=>{if(await ask('¿Borrar todos tus datos?','Se borran rutinas, entrenos, ejercicios propios y peso corporal. No se puede deshacer.',[['Borrar todo','y','bad'],['Cancelar',null]])!=='y')return;
  for(const id in S.rt)dirty('rt:'+id);for(const id in S.ex)dirty('ex:'+id);for(const m of new Set(Object.values(S.wo).map(w=>mkey(w.start))))dirty('wm:'+m);
  S.rt={};S.ex={};S.wo={};S.body={e:[]};S.act=null;dirty('body');dirty('act');derive();while(SHEETS.length)closeSheet();refresh();toast('Datos borrados')};

/* ===== Importar CSV de Hevy o Strong ===== */
function parseCSV(t){t=t.replace(/^﻿/,'');const fl=t.slice(0,t.indexOf('\n')>0?t.indexOf('\n'):t.length),sep=(fl.split(';').length>fl.split(',').length)?';':',';
  const rows=[];let r=[],f='',q=false;for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
    else if(c==='"')q=true;else if(c===sep){r.push(f);f=''}else if(c==='\n'||c==='\r'){if(c==='\r'&&t[i+1]==='\n')i++;r.push(f);rows.push(r);r=[];f=''}else f+=c}
  if(f!==''||r.length){r.push(f);rows.push(r)}return rows.filter(x=>x.some(v=>v!==''))}
const MON={jan:0,ene:0,feb:1,mar:2,apr:3,abr:3,may:4,jun:5,jul:6,aug:7,ago:7,sep:8,set:8,oct:9,nov:10,dec:11,dic:11};
const CP={8364:128,8218:130,402:131,8222:132,8230:133,8224:134,8225:135,710:136,8240:137,352:138,8249:139,338:140,381:142,8216:145,8217:146,8220:147,8221:148,8226:149,8211:150,8212:151,732:152,8482:153,353:154,8250:155,339:156,382:158,376:159};
function fixMoji(s){if(typeof s!=='string'||!/[ÃÂâð][\u0080-\u00BF\u0152-\u2122]/.test(s))return s;const b=[];for(const ch of s){const c=ch.codePointAt(0);if(c<256)b.push(c);else if(CP[c]!=null)b.push(CP[c]);else return s}try{return new TextDecoder('utf-8',{fatal:true}).decode(new Uint8Array(b))}catch(e){return s}}
const loadJS=src=>new Promise((res,rej)=>{if(window.XLSX)return res();const t=document.createElement('script');t.src=src;t.onload=res;t.onerror=rej;document.head.append(t)});
async function readXlsx(f){await loadJS('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');const wb=window.XLSX.read(await f.arrayBuffer(),{type:'array'}),ws=wb.Sheets[wb.SheetNames[0]];return window.XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:''}).map(r=>r.map(v=>v==null?'':v)).filter(r=>r.some(v=>v!==''))}
function pdate(s){if(typeof s==='number'){if(s>20000&&s<90000){const d=new Date(Math.round((s-25569)*864e5));return new Date(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate(),d.getUTCHours(),d.getUTCMinutes()).getTime()}return NaN}s=String(s||'').trim();let m=s.match(/^(\d{1,2})\s+([A-Za-zÁÉÍÓÚáéíóú]+)\.?\s+(\d{4}),?\s+(\d{1,2}):(\d{2})/);if(m){const k=norm(m[2]).slice(0,3);if(k in MON)return new Date(+m[3],MON[k],+m[1],+m[4],+m[5]).getTime()}
  m=s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/);if(m)return new Date(+m[1],m[2]-1,+m[3],+(m[4]||12),+(m[5]||0)).getTime();
  m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,?\s+(\d{1,2}):(\d{2}))?/);if(m)return new Date(+m[3],m[2]-1,+m[1],+(m[4]||12),+(m[5]||0)).getTime();
  const t=Date.parse(s);return isFinite(t)?t:NaN}
function matchEx(name,cache,rows){const k=norm(name);if(ALIAS.has(k))return ALIAS.get(k);const k2=norm(String(name).replace(/\(.*?\)/g,''));if(ALIAS.has(k2))return ALIAS.get(k2);
  for(const c of Object.values(S.ex))if(norm(c.n)===k)return c.id;if(cache.has(k))return cache.get(k);
  const has=f=>rows.some(r=>pnum(r[f])>0),ty=has('dur')&&!has('reps')?'t':has('dist')?'c':has('reps')&&!has('kg')?'bw':'w';
  const id='c'+uid();S.ex[id]={id,n:String(name).trim(),g:'otro',ty,q:'',m:[],base:'',note:'Importado'};dirty('ex:'+id);cache.set(k,id);return id}
const DW={lunes:1,martes:2,miercoles:3,jueves:4,viernes:5,sabado:6,sabados:6,domingo:7,domingos:7};
function linkRoutines(ws,create){
  const by=new Map();for(const w of ws){const k=norm(w.name);if(!by.has(k))by.set(k,[]);by.get(k).push(w)}
  for(const l of by.values())l.sort((a,b)=>b.start-a.start);
  const last=Math.max(...ws.map(w=>w.start)),fw=n=>norm(String(n).replace(/\(.*?\)/g,'')).split(' ')[0]||'',tp={};
  for(const[k,l]of by){const f=fw(l[0].name);if(!tp[f]||tp[f].start<l[0].start)tp[f]={k,start:l[0].start}}
  const cur=[...by.keys()].filter(k=>last-by.get(k)[0].start<=21*864e5&&tp[fw(by.get(k)[0].name)].k===k),td={},claimed=new Set();
  for(const k of cur){const d=[...new Set(k.split(' ').map(x=>DW[x]).filter(Boolean))];if(d.length){td[k]=d;d.forEach(x=>claimed.add(x))}}
  let o=maxO(),n=0;
  for(const k of[...cur,...[...by.keys()].filter(k=>!cur.includes(k))]){const l=by.get(k);let r=Object.values(S.rt).find(x=>norm(x.name)===k);
    if(!r&&create){const isC=cur.includes(k);let days=[];
      if(isC){if(td[k])days=td[k];else{const L=l.slice(0,8),c={};for(const w of L){const d=dow(w.start);c[d]=(c[d]||0)+1}days=Object.keys(c).map(Number).filter(d=>!claimed.has(d)&&c[d]>=Math.max(1,L.length*.12))}}
      const id='hv_'+(k.replace(/ /g,'_').slice(0,40)||uid());
      r={id,name:l[0].name,f:isC?'Mi semana':'Antiguas (Hevy)',days:days.sort(),o:++o,note:'',created:Date.now(),upd:Date.now(),items:l[0].items.map(it=>({ex:it.ex,rest:null,rr:'',note:'',sets:it.sets.map(x=>{const c={...x};delete c.pr;return c})}))};
      S.rt[id]=r;dirty('rt:'+id);n++}
    if(r)for(const w of l)w.rid=r.id}
  MOVED=0;if(n&&cur.length){const tn=new Set(TPL.map(t=>t.n));for(const r of Object.values(S.rt))if(tn.has(r.name)&&r.f==='Mi semana'&&!LAST[r.id]){r.f='Plantillas';r.days=[];r.o=++o;dirty('rt:'+r.id);MOVED++}}
  return n}
let MOVED=0;
function finishImport(added,create){const nr=added.length?linkRoutines(added,create):0;const ms=new Set();for(const w of added){S.wo[w.id]=w;ms.add(mkey(w.start))}ms.forEach(m=>dirty('wm:'+m));derive();return nr}
const dupW=(st,name)=>Object.values(S.wo).some(w=>Math.abs(w.start-st)<9e4&&w.name===name);
function decodeImp(d){const out=[],re=/^(?:([\d.]+)?x(\d+)?|s([\d.]+)|m([\d.]+))?([wfd])?$/;
  d.w.forEach((str,i)=>{const[h,body]=String(str).split('|'),[ti,s36,dur]=h.split(','),start=parseInt(s36,36)*6e4,name=String(d.t[+ti]||'Entreno'),id='h'+s36;
    if(!isFinite(start)||S.wo[id]||dupW(start,name))return;const w={id,name,start,end:start+(+dur||60)*6e4,note:String((d.no||{})[i]||''),items:[]};
    (body||'').split('/').forEach((b,j)=>{const[ei,ss]=b.split(':'),ex=d.ex[+ei];if(!ex)return;const sets=[];
      for(const tok of(ss||'').split(',')){const m=tok.match(re);if(!m||!tok)continue;const o={t:m[5]||'n'};if(m[1])o.kg=+m[1];if(m[2])o.r=+m[2];if(m[3])o.s=+m[3];if(m[4])o.min=+m[4];sets.push(o)}
      if(sets.length)w.items.push({ex,note:String((d.xn||{})[i+'.'+j]||''),sets})});
    if(w.items.length)out.push(w)});
  return out}
let IMPCHK=0;
async function checkImport(){if(!DB||IMPCHK)return;IMPCHK=1;
  try{const ref=DB.doc(BASE+'/import'),snap=await ref.get();if(!snap.exists)return;let d=snap.data()||{};
    if(!d.w&&typeof d.file==='string'&&/^i\/[a-z0-9]{16,64}\.json$/.test(d.file)){const r=await fetch(d.file,{cache:'no-store'});if(!r.ok)throw 0;const j=await r.json();if(!j||j.key!==d.key)throw 0;d=j}
    if(d.key&&S.prof.imp!==d.key&&Array.isArray(d.w)&&Array.isArray(d.ex)){const added=decodeImp(d),nr=finishImport(added,true);S.prof.imp=d.key;dirty('prof');refresh();
      if(added.length)ask('Tus datos de Hevy ya están aquí',pl(added.length,'entreno cargado','entrenos cargados')+(nr?' y '+pl(nr,'rutina creada','rutinas creadas'):'')+'. Tus rutinas de ahora quedaron en «Mi semana» con sus días, y las que ya no usas en «Antiguas (Hevy)».'+(MOVED?' Las rutinas de ejemplo pasaron a «Plantillas».':''),[['Ver mis rutinas',1,'']]);
      await new Promise(res=>{let n=0;const t=setInterval(()=>{if(![...PEND.keys()].some(k=>/^(wm|rt):/.test(k))||++n>240){clearInterval(t);res()}},500)})}
    await ref.delete()}catch(e){IMPCHK=0}}
CHG.impFile=async t=>{const f=t.files&&t.files[0];t.value='';if(!f)return;const mkRt=$('#imp-rt')?.checked;
  try{const xl=/\.xlsx?$/i.test(f.name)||/sheet|excel/i.test(f.type||'');if(xl)toast('Leyendo el archivo…');
    const rows=(xl?await readXlsx(f):parseCSV(await readFile(f))).map(r=>r.map(fixMoji));if(rows.length<2)throw 0;const H=rows[0].map(h=>norm(h)),col=(...n)=>{for(const x of n){const i=H.indexOf(x);if(i>=0)return i}return -1};
    const C={title:col('title','workout name'),start:col('start time','date'),end:col('end time'),ex:col('exercise title','exercise name'),type:col('set type'),kg:col('weight kg','weight'),lb:col('weight lbs'),reps:col('reps'),km:col('distance km','distance'),mi:col('distance miles'),dur:col('duration seconds','seconds'),wdur:col('duration'),note:col('exercise notes','notes'),desc:col('description','workout notes')};
    if(C.ex<0||C.start<0)throw 0;
    const groups=new Map();for(const r of rows.slice(1)){const st=pdate(r[C.start]);if(!isFinite(st)||!r[C.ex])continue;const k=(C.title>=0?r[C.title]:'')+'|'+st;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)}
    const cache=new Map(),exRows=new Map();for(const g of groups.values())for(const r of g){const k=norm(r[C.ex]);if(!exRows.has(k))exRows.set(k,[]);exRows.get(k).push({kg:C.kg>=0?r[C.kg]:C.lb>=0?r[C.lb]:'',reps:C.reps>=0?r[C.reps]:'',dist:C.km>=0?r[C.km]:C.mi>=0?r[C.mi]:'',dur:C.dur>=0?r[C.dur]:''})}
    const nEx0=Object.keys(S.ex).length,ms=new Set(),added=[];let skip=0;
    for(const[k,g]of groups){const r0=g[0],st=pdate(r0[C.start]),name=String((C.title>=0?r0[C.title]:'')||'Entreno').trim();
      if(dupW(st,name)){skip++;continue}
      let end=C.end>=0?pdate(r0[C.end]):NaN;if(!isFinite(end)&&C.wdur>=0){const m=String(r0[C.wdur]).match(/(?:(\d+)h)?\s*(?:(\d+)m)?/);const mins=m?(+(m[1]||0))*60+(+(m[2]||0)):0;end=mins?st+mins*6e4:NaN}
      const w={id:uid(),name,rid:null,start:st,end:isFinite(end)&&end>st?end:st+60*6e4,note:C.desc>=0?String(r0[C.desc]||''):'',items:[]};
      for(const r of g){const exn=r[C.ex],id=matchEx(exn,cache,exRows.get(norm(exn))||[]);let it=w.items[w.items.length-1];if(!it||it.ex!==id){it={ex:id,note:C.note>=0?String(r[C.note]||''):'',sets:[]};w.items.push(it)}
        let kg=C.kg>=0?pnum(r[C.kg]):null;if(kg==null&&C.lb>=0){const lb=pnum(r[C.lb]);kg=lb==null?null:Math.round(lb*.453592*10)/10}
        let km=C.km>=0?pnum(r[C.km]):null;if(km==null&&C.mi>=0){const mi=pnum(r[C.mi]);km=mi==null?null:Math.round(mi*1.609344*100)/100}
        const sec=C.dur>=0?pnum(r[C.dur]):null,tt=norm(C.type>=0?r[C.type]:''),ty=exOf(id).ty;
        const s={t:tt.startsWith('warm')?'w':tt.startsWith('fail')?'f':tt.startsWith('drop')?'d':'n',kg:kg||null,r:C.reps>=0?pint(r[C.reps]):null};
        if(ty==='t')s.s=sec?Math.round(sec):null;if(ty==='c'){s.min=sec?Math.round(sec/6)/10:null;s.km=km||null}
        it.sets.push(cleanSet(s))}
      w.items=w.items.filter(it=>it.sets.length);if(!w.items.length)continue;added.push(w)}
    const nr=finishImport(added,mkRt);
    while(SHEETS.length)closeSheet();TAB='rut';refresh();
    ask('Importación lista',pl(added.length,'entreno importado','entrenos importados')+(skip?' ('+skip+' ya estaban)':'')+', '+pl(Object.keys(S.ex).length-nEx0,'ejercicio nuevo','ejercicios nuevos')+(nr?' y '+pl(nr,'rutina creada','rutinas creadas'):'')+'.'+(nr?' Las rutinas de ahora quedaron en «Mi semana» con sus días, y las antiguas en «Antiguas (Hevy)».':'')+(MOVED?' Las rutinas de ejemplo pasaron a «Plantillas».':'')+(Object.keys(S.ex).length>nEx0?' Los ejercicios que no reconocí quedaron en «Otros»; puedes darles animación en Editar.':''),[['Ver mis rutinas',1,'']]);
  }catch(e){toast('No pude leer ese archivo. Debe ser el que exporta Hevy o Strong (.csv o .xlsx).')}};

/* ===== Eventos ===== */
document.addEventListener('click',e=>{const t=e.target.closest('[data-act]');if(!t||t.disabled)return;const f=ACT[t.dataset.act];if(f){e.preventDefault();f(t,e)}});
document.addEventListener('input',e=>{const t=e.target,f=t.dataset&&IN[t.dataset.in];if(f)f(t,e)});
document.addEventListener('change',e=>{const t=e.target,f=t.dataset&&CHG[t.dataset.ch];if(f)f(t,e)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#dlg').children.length&&SHEETS.length){const k=top().kind;if(k==='log')ACT.minimize();else if(k==='red')ACT.redCancel();else closeSheet()}});
window.claude?.hot?.snapshot?.(()=>({tab:TAB}));
let INSTALL=null,SWR=null,RELOAD=0;
if(SA){
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();INSTALL=e;const s=findSheet('set');if(s)renderSheet(s,1);refresh()});
  window.addEventListener('appinstalled',()=>{INSTALL=null;toast('App instalada')});
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
  if(SWOK){
    const showUpd=()=>{const u=$('#upd');if(u)u.hidden=false};
    document.addEventListener('visibilitychange',()=>{if(document.hidden)restSync();else restClear()});
    navigator.serviceWorker.register('sw.js').then(reg=>{SWR=reg;restSync();if(reg.waiting&&navigator.serviceWorker.controller)showUpd();
      reg.addEventListener('updatefound',()=>{const nw=reg.installing;if(nw)nw.addEventListener('statechange',()=>{if(nw.state==='installed'&&navigator.serviceWorker.controller)showUpd()})});
      document.addEventListener('visibilitychange',()=>{if(!document.hidden)reg.update().catch(()=>{})});setInterval(()=>reg.update().catch(()=>{}),36e5)}).catch(()=>{});
    navigator.serviceWorker.addEventListener('controllerchange',()=>{if(RELOAD)return;RELOAD=1;cacheNow();location.reload()});
  }
}
ACT.appUpd=()=>{cacheNow();const w=SWR&&SWR.waiting;if(w)w.postMessage('skip');else location.reload()};
ACT.appCheck=async()=>{if(!SWR){toast('Las actualizaciones llegan solas al abrir la app');return}try{await SWR.update();if(SWR.waiting||SWR.installing){toast('Hay una versión nueva');$('#upd').hidden=false}else toast('Ya tienes la última versión')}catch(e){toast('Sin conexión: prueba más tarde')}};
ACT.appInstall=async()=>{if(!INSTALL)return;INSTALL.prompt();try{await INSTALL.userChoice}catch(e){}INSTALL=null;const s=findSheet('set');if(s)renderSheet(s,1);refresh()};
function start(d){TAB=(d&&d.tab)||'rut';HADC=loadCache();derive();renderView();viewAnim('go-in');connect();if(S.act&&HADC)mini()}
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
