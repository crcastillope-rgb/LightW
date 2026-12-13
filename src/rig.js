/* ===== Figura animada: motor de poses 2D ===== */
const RAD=Math.PI/180,V=a=>[Math.sin(a*RAD),-Math.cos(a*RAD)],P2=(p,v,s)=>[p[0]+v[0]*s,p[1]+v[1]*s],
ANG=v=>Math.atan2(v[0],-v[1])/RAD,SUB=(a,b)=>[a[0]-b[0],a[1]-b[1]],NRM=v=>{const l=Math.hypot(v[0],v[1])||1;return[v[0]/l,v[1]/l]},
MIDP=(a,b,f=.5)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];
const LN={ft:13,sh:40,th:42,tl:24,tu:30,nk:6,hr:10.5,ua:29,fa:27},FL=186,OFF=[3,-2],HN={f:[1,0],b:[-1,0],u:[0,-1],d:[0,1]},
LW={th:15,sh:11.5,ua:10.5,fa:8.5,ft:6.5};
function ik(r,t,a,b,k){
  const dx=t[0]-r[0],dy=t[1]-r[1],d0=Math.hypot(dx,dy)||1e-6,d=Math.min(Math.max(d0,Math.abs(a-b)+.5),a+b-.05),
  base=Math.atan2(dy,dx),al=Math.acos(Math.min(1,Math.max(-1,(a*a+d*d-b*b)/(2*a*d)))),
  c1=[r[0]+a*Math.cos(base+al),r[1]+a*Math.sin(base+al)],c2=[r[0]+a*Math.cos(base-al),r[1]+a*Math.sin(base-al)],
  h=typeof k==='number'?V(k):(HN[k]||HN.f),j=(c1[0]*h[0]+c1[1]*h[1])>=(c2[0]*h[0]+c2[1]*h[1])?c1:c2,e=Math.atan2(t[1]-j[1],t[0]-j[0]);
  return[j,[j[0]+b*Math.cos(e),j[1]+b*Math.sin(e)]];
}
const MRG=(a,b)=>{if(b===undefined)return a;if(a&&b&&typeof a==='object'&&typeof b==='object'&&!Array.isArray(a)&&!Array.isArray(b)){const o={...a};for(const k in b)o[k]=MRG(a[k],b[k]);return o}return b};
const LRP=(a,b,f)=>{if(typeof a==='number')return typeof b==='number'?a+(b-a)*f:a;if(Array.isArray(a))return a.map((x,i)=>LRP(x,b&&b[i],f));if(a&&typeof a==='object'){const o={};for(const k in a)o[k]=LRP(a[k],b&&b[k],f);return o}return a};
const EZ=x=>.5-.5*Math.cos(Math.PI*x);
function tline(A){
  if(A._tl)return A._tl;
  const K=[A.k?A.k[0]:null];if(A.k)for(let i=1;i<A.k.length;i++)K.push(MRG(K[i-1],A.k[i]));
  const d=A.d||[1.2,1.2],h=A.hold||[.5,.25],c=A.c||[];let S;
  if(A.fn)S=[{dur:d[0],cue:c[0]}];
  else if(A.seq)S=K.map((x,i)=>({a:x,b:K[(i+1)%K.length],dur:d[i]??1,cue:c[i]}));
  else S=[{a:K[0],b:K[1],dur:d[0],cue:c[0]},{a:K[1],b:K[1],dur:h[1],cue:c[0]},{a:K[1],b:K[0],dur:d[1],cue:c[1]},{a:K[0],b:K[0],dur:h[0],cue:c[1]}];
  return A._tl={K,S,T:S.reduce((s,x)=>s+x.dur,0)};
}
function poseAt(A,ph){
  const L=tline(A);ph=((ph%1)+1)%1;
  if(A.fn)return{P:A.fn(ph),cue:L.S[0].cue,i:0};
  let t=ph*L.T;
  for(let i=0;i<L.S.length;i++){const s=L.S[i];if(t<=s.dur||i===L.S.length-1){const f=s.dur?Math.min(1,t/s.dur):0;return{P:s.a===s.b?s.a:LRP(s.a,s.b,EZ(f)),cue:s.cue,i}}t-=s.dur}
}
function limb(sp,root,a,b,FS,FP,far){
  const s=sp.s==null?[1,1]:typeof sp.s==='number'?[sp.s,sp.s]:sp.s;let tg=null;
  if(sp.h)tg=sp.h;else if(sp.hr||sp.hp){const F=sp.hr?FS:FP,q=sp.hr||sp.hp;tg=[F.o[0]+F.fw[0]*q[0]+F.up[0]*q[1],F.o[1]+F.fw[1]*q[0]+F.up[1]*q[1]]}
  if(tg){if(far&&!sp.nf)tg=P2(tg,OFF,1);return ik(root,tg,a*Math.abs(s[0]),b*Math.abs(s[1]),sp.k)}
  const m=P2(root,V(sp.u),a*s[0]);return[m,P2(m,V(sp.f),b*s[1])];
}
function skS(A,P){
  let an=null;if(P.to)an=P2(P.to,V(P.fa1),-LN.ft);else if(P.an)an=P.an;
  let pel;if(an){const kn=P2(an,V(P.l1.f),-LN.sh);pel=P2(kn,V(P.l1.u),-LN.th)}else pel=P.p;
  const t1=P.t,t2=P.t2??P.t,u1=V(t1),u2=V(t2),f1=[-u1[1],u1[0]],f2=[-u2[1],u2[0]],
  mid=P2(pel,u1,LN.tl),nk=P2(mid,u2,LN.tu),hd=P2(nk,V(t2+(P.hd||0)),LN.nk+LN.hr),sh=P2(nk,u2,-6+(P.se||0)),
  FS={o:sh,fw:f2,up:u2},FP={o:pel,fw:f1,up:u1},shF=P2(sh,OFF,1),pF=P2(pel,OFF,1),
  A1=limb(P.a1,sh,LN.ua,LN.fa,FS,FP,0),A2=limb(P.a2||P.a1,shF,LN.ua,LN.fa,FS,FP,1),HW=P.hw!=null,
  L1=an?[P2(an,V(P.l1.f),-LN.sh),an]:limb(P.l1,pel,LN.th,LN.sh,FS,FP,0),L2=limb(P.l2||P.l1,pF,LN.th,LN.sh,FS,FP,1),
  ft=(L,fa)=>P2(L[1],V(fa??(A.flat?90:ANG(SUB(L[1],L[0]))+(A.fr??-90))),LN.ft);
  return{side:1,pel,mid,nk,hd,sh,u1,u2,f1,f2,a1:HW?[sh,A1[0],A1[1],P2(A1[1],V(P.hw),7)]:[sh,A1[0],A1[1]],a2:HW?[shF,A2[0],A2[1],P2(A2[1],V(P.hw),7)]:[shF,A2[0],A2[1]],
    l1:[pel,L1[0],L1[1],ft(L1,P.fa1)],l2:[pF,L2[0],L2[1],ft(L2,P.fa2??(P.to?P.fa1:undefined))]};
}
function skF(A,P){
  const pel=P.p,u=V(P.t||0),r=[-u[1],u[0]],mid=P2(pel,u,LN.tl),nk=P2(mid,u,LN.tu),hd=P2(nk,u,LN.nk+LN.hr),
  sA=P2(P2(nk,r,20),u,-5+(P.se||0)),hA=P2(pel,r,9),
  aA=limb(P.a1,sA,LN.ua,LN.fa,null,null,0),aB=P.a2?limb(P.a2,sA,LN.ua,LN.fa,null,null,0):aA,
  lA=limb(P.l1,hA,LN.th,LN.sh,null,null,0),lB=P.l2?limb(P.l2,hA,LN.th,LN.sh,null,null,0):lA,
  M=p=>[2*pel[0]-p[0],p[1]];
  return{side:0,pel,mid,nk,hd,u,r,a1:[sA,aA[0],aA[1]],a2:[M(sA),M(aB[0]),M(aB[1])],
    l1:[hA,lA[0],lA[1],P2(lA[1],V(122),7)],l2:[M(hA),M(lB[0]),M(lB[1]),P2(M(lB[1]),V(238),7)]};
}
const skAt=(A,ph)=>{const{P,cue}=poseAt(A,ph);const s=A.v==='f'?skF(A,P):skS(A,P);s.cue=cue;return s};
const s0Of=A=>A._s0||(A._s0=skAt(A,0));

/* ---- dibujo: lista de operaciones ---- */
function figOps(A,sk,M){
  const O=[],s0=s0Of(A),
  ln=(a,b,w,c,o,cap)=>O.push(['line',a[0],a[1],b[0],b[1],w,c,o??1,cap]),
  ci=(p,r,c,o)=>O.push(['circle',p[0],p[1],r,c,o??1]),
  has=m=>M&&M.has(m),
  MO=(a,b,n,off,w,tr=.14)=>{const d=NRM(SUB(b,a)),L=Math.hypot(b[0]-a[0],b[1]-a[1])*tr;ln([a[0]+d[0]*L+n[0]*off,a[1]+d[1]*L+n[1]*off],[b[0]-d[0]*L+n[0]*off,b[1]-d[1]*L+n[1]*off],w,'var(--mus)',.95)},
  ov=(a,b,w,fm,bm,cm)=>{const d=NRM(SUB(b,a)),n=[d[1],-d[0]];if(fm&&has(fm))MO(a,b,n,w*.27,w*.52);if(bm&&has(bm))MO(a,b,[-n[0],-n[1]],w*.27,w*.52);if(cm&&has(cm))MO(a,b,[0,0],0,w*.55)};
  if(!A.nofloor)O.push(['line',-60,FL+.5,300,FL+.5,2,'var(--line)',1,'butt']);
  props(A.pr,sk,s0,O);
  const eq=w=>equip(A,sk,O,w);
  if(sk.side){
    const halo=(L,arm)=>{const w=arm?[LW.ua,LW.fa]:[LW.th,LW.sh];ln(L[0],L[1],w[0]+3.5,'var(--stage)');ln(L[1],L[2],w[1]+3.5,'var(--stage)');if(arm)ci(L[2],6.4,'var(--stage)')};
    const leg=(L,c)=>{if(c==='var(--fig)')halo(L,0);ln(L[0],L[1],LW.th,c);ov(L[0],L[1],LW.th,'cuadriceps','femoral',has('aductor')?'aductor':has('abductor')?'abductor':0);
      ln(L[1],L[2],LW.sh,c);ov(L[1],L[2],LW.sh,0,'pantorrilla');
      const fd=NRM(SUB(L[3],L[2]));ln(P2(L[2],fd,-2.5),L[3],LW.ft,c)},
    arm=(L,c)=>{if(c==='var(--fig)')halo(L,1);ln(L[0],L[1],LW.ua,c);ov(L[0],L[1],LW.ua,'biceps','triceps');ln(L[1],L[2],LW.fa,c);ov(L[1],L[2],LW.fa,0,0,'antebrazo');if(L[3]){ln(L[2],L[3],6,c);ci(L[3],3.4,c)}else ci(L[2],4.6,c);if(has('hombro'))ci(L[0],5.8,'var(--mus)',.95)};
    arm(sk.a2,'var(--fig2)');eq('far');leg(sk.l2,'var(--fig2)');
    const{pel,mid,nk,u1,u2,f1,f2}=sk,ch=P2(mid,u2,13),up=P2(nk,u2,-5);
    O.push(['poly',[P2(P2(pel,f1,8),u1,-4),P2(mid,f1,9),P2(ch,f2,12.5),P2(up,f2,9.5),P2(nk,f2,4.5),P2(nk,f2,-4.5),P2(up,f2,-8.5),P2(ch,f2,-9),P2(mid,f1,-8),P2(pel,f1,-11),P2(P2(pel,f1,-7),u1,-7)],'var(--fig)']);
    ln(nk,sk.hd,7,'var(--fig)');ci(sk.hd,LN.hr,'var(--fig)');
    const T=(m,a,b,w)=>{if(has(m))ln(a,b,w,'var(--mus)',.95)};
    T('pecho',P2(P2(mid,u2,9),f2,8.5),P2(P2(nk,u2,-8),f2,7.5),7);
    T('abdomen',P2(P2(pel,u1,3),f1,6),P2(P2(mid,u2,6),f2,6.5),6);
    T('espalda',P2(P2(mid,u2,4),f2,-6),P2(P2(nk,u2,-10),f2,-6.5),7);
    T('lumbar',P2(P2(pel,u1,5),f1,-8),P2(P2(mid,u1,2),f1,-6.5),6);
    T('trapecio',P2(P2(nk,u2,-11),f2,-4.5),P2(nk,f2,-2),6);
    if(has('gluteo'))ci(P2(P2(pel,f1,-6.5),u1,-2),7.5,'var(--mus)',.95);
    leg(sk.l1,'var(--fig)');eq('bar');arm(sk.a1,'var(--fig)');eq('near');
  }else{
    const c='var(--fig)',{pel,mid,nk,u,r}=sk,ch=P2(mid,u,14),Mx=p=>[2*pel[0]-p[0],p[1]];
    for(const L of[sk.l1,sk.l2]){ln(L[0],L[1],LW.th,c);ln(L[1],L[2],LW.sh,c);ln(L[2],L[3],LW.ft,c);
      const inn=L===sk.l1?[-1,0]:[1,0];if(has('cuadriceps'))MO(L[0],L[1],[0,0],0,8);if(has('aductor'))MO(L[0],L[1],inn,4,5.5);if(has('pantorrilla'))MO(L[1],L[2],[0,0],0,6)}
    const S=[P2(P2(pel,r,15),u,-5),P2(mid,r,13),P2(ch,r,18),P2(P2(nk,r,21),u,-3),P2(nk,r,6)];
    O.push(['poly',[...S,...S.map(Mx).reverse()],c]);ln(nk,sk.hd,7,c);ci(sk.hd,LN.hr,c);
    const T2=(m,a,b,w)=>{if(has(m)){ln(a,b,w,'var(--mus)',.95);ln(Mx(a),Mx(b),w,'var(--mus)',.95)}};
    T2('pecho',P2(P2(ch,u,4),r,4),P2(P2(ch,u,4),r,14),9);
    if(has('abdomen'))ln(P2(mid,u,9),P2(pel,u,5),10,'var(--mus)',.95);
    T2('espalda',P2(P2(ch,u,-2),r,16),P2(mid,r,12),5);
    T2('trapecio',P2(P2(nk,r,6),u,-1),P2(P2(nk,r,16),u,-3),5);
    if(has('abductor')||has('gluteo')){ci(P2(pel,r,14),5.5,'var(--mus)',.95);ci(Mx(P2(pel,r,14)),5.5,'var(--mus)',.95)}
    for(const L of[sk.a1,sk.a2]){ln(L[0],L[1],LW.ua+3.5,'var(--stage)');ln(L[1],L[2],LW.fa+3.5,'var(--stage)')}
    for(const L of[sk.a1,sk.a2]){ln(L[0],L[1],LW.ua,c);ln(L[1],L[2],LW.fa,c);ci(L[2],4.6,c);
      if(has('biceps')||has('triceps'))MO(L[0],L[1],[0,0],0,6);if(has('antebrazo'))MO(L[1],L[2],[0,0],0,5);if(has('hombro'))ci(L[0],5.8,'var(--mus)',.95)}
    eq('front');
  }
  props(A.pf,sk,s0,O);
  return O;
}
function props(L,sk,s0,O){
  if(!L)return;if(typeof L==='function')L=L(sk,s0);
  for(const p of L){const t=p[0];
    if(t==='r')O.push(['rect',p[1],p[2],p[3],p[4],'var(--pad)']);
    else if(t==='q'){const d=V(p[3]),h=p[4]/2;O.push(['line',p[1]-d[0]*h,p[2]-d[1]*h,p[1]+d[0]*h,p[2]+d[1]*h,p[5],'var(--pad)',1])}
    else if(t==='pl')O.push(['line',p[1],p[2],p[3],p[4],p[5],'var(--pad)',1]);
    else if(t==='m')O.push(['line',p[1],p[2],p[3],p[4],p[5]||4,'var(--steel)',1]);
    else if(t==='o')O.push(['circle',p[1],p[2],p[3],'var(--steel)',1]);
    else if(t==='oo')O.push(['ring',p[1],p[2],p[3],'var(--steel)',p[4]||3]);
    else if(t==='k')O.push(['circle',p[1],p[2],p[3],'var(--pad)',1]);
    else if(t==='c')O.push(['line',p[1],p[2],p[3],p[4],1.6,'var(--steel)',1]);
  }
}
function equip(A,sk,O,w){
  const e=A.eq;if(!e)return;
  const ln=(a,b,wd,c,o)=>O.push(['line',a[0],a[1],b[0],b[1],wd,c,o??1]),ci=(p,r,c,o)=>O.push(['circle',p[0],p[1],r,c,o??1]),
  db=(p,ax,n=9)=>{ln(P2(p,ax,-n),P2(p,ax,n),3,'var(--steel)');ln(P2(p,ax,-n-3),P2(p,ax,-n+3),8.5,'var(--iron)',1);ln(P2(p,ax,n-3),P2(p,ax,n+3),8.5,'var(--iron)',1)};
  if(w==='front'){
    const hA=sk.a1[2],hB=sk.a2[2];
    if(e==='db'){for(const h of[hA,hB]){ci(h,6.8,'var(--iron)');ci(h,2.2,'var(--steel)')}}
    if(e==='dbh'){db(hA,[1,0]);db(hB,[1,0])}
    if(e==='latbar'){const y=(hA[1]+hB[1])/2;ln([sk.pel[0],y],[sk.pel[0],2],1.6,'var(--steel)');ln([hB[0]-13,y],[hA[0]+13,y],3.4,'var(--steel)');ci([hB[0]-13,y],2.6,'var(--iron)');ci([hA[0]+13,y],2.6,'var(--iron)')}
    if(e==='cab'){const p=A.pul,q=[2*sk.pel[0]-p[0],p[1]];ln(hA,p,1.6,'var(--steel)');ln(hB,q,1.6,'var(--steel)');ci(hA,3.2,'var(--iron)');ci(hB,3.2,'var(--iron)')}
    if(e==='cab1'){ln(hA,A.pul,1.6,'var(--steel)');ci(hA,3.2,'var(--iron)')}
    return;
  }
  const near=w==='near',L=near?sk.a1:sk.a2,h=L[3]||L[2];
  if(w==='bar'){
    if(e==='bb'||e==='bbl'||e==='ez'){const r=A.pr2||(e==='bb'?17:e==='bbl'?12:10.5),c=P2(sk.a1[3]||sk.a1[2],OFF,-1.6);
      ln(P2(sk.a2[3]||sk.a2[2],OFF,1.2),c,3.2,'var(--steel)');ci(c,r,'var(--plate)',.92);ci(c,3,'var(--steel)')}
    return;
  }
  if(e==='db'||(e==='db1'&&near)){ci(h,7.2,'var(--iron)');ci(h,2.4,'var(--steel)')}
  if(e==='dbs'){const d=NRM(SUB(L[2],L[1]));db(h,[d[1],-d[0]],8)}
  if(e==='dbv'&&near)db(h,[0,1],8);
  if(e==='cab'||(e==='cabn'&&near)){const p=near?A.pul:P2(A.pul,OFF,1);ln(h,p,1.6,'var(--steel)');ci(h,3.2,'var(--iron)')}
}
const F1=x=>Math.round(x*10)/10;
function opTag(o){
  switch(o[0]){
    case'line':return['line',{x1:F1(o[1]),y1:F1(o[2]),x2:F1(o[3]),y2:F1(o[4]),stroke:o[6],'stroke-width':o[5],'stroke-linecap':o[8]||'round',opacity:o[7]}];
    case'circle':return['circle',{cx:F1(o[1]),cy:F1(o[2]),r:o[3],fill:o[4],opacity:o[5]}];
    case'ring':return['circle',{cx:F1(o[1]),cy:F1(o[2]),r:o[3],fill:'none',stroke:o[4],'stroke-width':o[5]}];
    case'poly':return['polygon',{points:o[1].map(p=>F1(p[0])+','+F1(p[1])).join(' '),fill:o[2],stroke:o[2],'stroke-width':4,'stroke-linejoin':'round'}];
    case'rect':return['rect',{x:o[1],y:o[2],width:o[3],height:o[4],rx:3,fill:o[5]}];
  }
}
function figMarkup(A,ph,M){return figOps(A,skAt(A,ph),M).map(o=>{const[t,a]=opTag(o);let s='<'+t;for(const k in a)s+=' '+k+'="'+a[k]+'"';return s+'/>'}).join('')}
function figPaint(svg,A,ph,M){
  const O=figOps(A,skAt(A,ph),M),sig=O.map(o=>o[0][0]).join('');
  if(svg._sig!==sig||svg.childElementCount!==O.length){svg.innerHTML=O.map(o=>{const[t,a]=opTag(o);let s='<'+t;for(const k in a)s+=' '+k+'="'+a[k]+'"';return s+'/>'}).join('');svg._sig=sig;return}
  const ch=svg.children;for(let i=0;i<O.length;i++){const a=opTag(O[i])[1],el=ch[i];for(const k in a)if(el.getAttribute(k)!=String(a[k]))el.setAttribute(k,a[k])}
}

/* ---- utilería de escenarios ---- */
const TP=(s,bk=12,len=70,th=8,sh=0)=>{const c=MIDP(s.pel,s.nk);return['q',c[0]-s.f1[0]*bk+s.u1[0]*sh,c[1]-s.f1[1]*bk+s.u1[1]*sh,ANG(s.u1),len,th]};
const BENCH=[['r',38,134,128,8],['m',56,142,56,186,4],['m',150,142,150,186,4]];
const ST={an:[110,182],l1:{u:180,f:180},t:0};
const HANG={u:180,f:180};

/* ---- biblioteca ---- */
const MUS={pecho:'Pecho',espalda:'Dorsales',trapecio:'Trapecio',lumbar:'Zona lumbar',hombro:'Hombros',biceps:'Bíceps',triceps:'Tríceps',antebrazo:'Antebrazos',abdomen:'Abdomen',cuadriceps:'Cuádriceps',femoral:'Femorales',gluteo:'Glúteos',pantorrilla:'Pantorrillas',aductor:'Aductores',abductor:'Abductores'};
const GRP={pecho:'Pecho',espalda:'Espalda',hombros:'Hombros',brazos:'Brazos',piernas:'Piernas',core:'Core',cardio:'Cardio',otro:'Otros'};
const EX=[
{id:'bench',n:'Press de banca con barra',g:'pecho',q:'Barra',m:['pecho'],m2:['triceps','hombro'],
 al:['press de banca (barra)','bench press (barbell)','bench press','barbell bench press','press de banca (barra)','press de banca','press banca','press plano'],
 a:{v:'s',flat:1,eq:'bb',pr:BENCH,k:[{p:[140,124],t:270,a1:{h:[93,70],k:'d'},l1:{h:[186,182],k:'u'}},{a1:{h:[104,108],k:'d'}}],c:['Baja la barra a la parte baja del pecho','Empuja hasta estirar los brazos'],d:[1.6,1]},
 s:['Acuéstate con los ojos bajo la barra y los pies firmes en el suelo.','Toma la barra un poco más ancho que los hombros y junta los omóplatos.','Baja la barra controlada hasta la parte baja del pecho.','Empuja hacia arriba hasta estirar los brazos, sin despegar la espalda.'],
 e:['Rebotar la barra en el pecho.','Abrir los codos a 90°: mejor dejarlos a unos 45–60° del cuerpo.','Levantar la cadera del banco.']},
{id:'db_bench',n:'Press de banca con mancuernas',g:'pecho',q:'Mancuernas',m:['pecho'],m2:['triceps','hombro'],
 al:['press de banca (mancuerna)','bench press (dumbbell)','dumbbell bench press','press de banca (mancuerna)','press con mancuernas','press plano con mancuernas'],
 a:{v:'s',flat:1,eq:'db',pr:BENCH,k:[{p:[140,124],t:270,a1:{h:[94,71],k:'d'},l1:{h:[186,182],k:'u'}},{a1:{h:[100,110],k:'d'}}],c:['Baja las mancuernas a los lados del pecho','Empuja hasta casi juntarlas arriba'],d:[1.6,1]},
 s:['Siéntate con las mancuernas en los muslos y acuéstate llevándolas al pecho.','Empuja hacia arriba hasta casi juntar las mancuernas.','Baja lento hasta que los codos queden un poco bajo el banco.'],
 e:['Bajar muy rápido y perder el control.','Chocar las mancuernas arriba.']},
{id:'incline_db',n:'Press inclinado con mancuernas',g:'pecho',q:'Mancuernas',m:['pecho'],m2:['hombro','triceps'],
 al:['press de banca inclinado (mancuerna)','incline bench press (dumbbell)','incline dumbbell press','press inclinado (mancuerna)','press inclinado con mancuernas'],
 a:{v:'s',flat:1,eq:'db',pr:s=>[TP(s,13,78,9,6),['q',s.pel[0]+8,s.pel[1]+13,90,44,8],['m',150,150,150,186,4],['m',104,150,94,186,4]],
  k:[{p:[136,138],t:302,a1:{h:[97,52],k:'d'},l1:{h:[188,182],k:'u'}},{a1:{h:[103,100],k:'d'}}],c:['Baja las mancuernas al pecho alto','Empuja hacia arriba y un poco adentro'],d:[1.6,1]},
 s:['Ajusta el banco entre 30° y 45°.','Parte con las mancuernas a la altura del pecho alto.','Empuja hacia arriba y un poco hacia adentro.','Baja controlado hasta sentir el estiramiento del pecho.'],
 e:['Inclinar demasiado el banco: trabaja más el hombro que el pecho.','Arquear mucho la espalda baja.']},
{id:'incline_bar',n:'Press inclinado con barra',g:'pecho',q:'Barra',m:['pecho'],m2:['hombro','triceps'],
 al:['press de banca inclinado (barra)','incline bench press (barbell)','incline barbell press','press inclinado (barra)','press inclinado'],
 a:{v:'s',flat:1,eq:'bb',pr:s=>[TP(s,13,78,9,6),['q',s.pel[0]+8,s.pel[1]+13,90,44,8],['m',150,150,150,186,4],['m',104,150,94,186,4]],
  k:[{p:[136,138],t:302,a1:{h:[98,52],k:'d'},l1:{h:[188,182],k:'u'}},{a1:{h:[106,98],k:'d'}}],c:['Baja la barra a la parte alta del pecho','Empuja hasta estirar los brazos'],d:[1.6,1]},
 s:['Banco a 30°–45°, pies firmes y omóplatos juntos.','Baja la barra a la parte alta del pecho.','Empuja hasta estirar los brazos.'],
 e:['Bajar la barra al cuello.','Despegar la cadera del banco.']},
{id:'pecdeck',n:'Mariposa (pec deck)',g:'pecho',q:'Máquina',m:['pecho'],m2:['hombro'],
 al:['mariposa (pec deck)','butterfly (pec deck)','pec deck','peck deck','contractora','mariposa'],
 a:{v:'f',pr:s=>[['m',56,12,56,186,5],['m',184,12,184,186,5],['m',56,12,184,12,5],['r',104,36,32,98],['r',96,136,48,8],
   ['pl',s.a1[1][0],s.a1[1][1]+4,s.a1[2][0],s.a1[2][1]-2,12],['pl',s.a2[1][0],s.a2[1][1]+4,s.a2[2][0],s.a2[2][1]-2,12]],
  k:[{p:[120,128],t:0,a1:{u:90,f:0,s:[1,1]},l1:{u:150,f:178,s:[.45,1]}},{a1:{u:90,f:0,s:[-.42,1]}}],c:['Junta los brazos frente al pecho','Abre lento hasta sentir el estiramiento'],d:[1.1,1.5]},
 s:['Ajusta el asiento para que los codos queden a la altura del pecho.','Apoya la espalda y junta los brazos frente al pecho.','Abre lento hasta sentir el estiramiento, sin pasarte.'],
 e:['Usar impulso con el cuerpo.','Abrir demasiado atrás y forzar el hombro.']},
{id:'cable_cross',n:'Cruce de poleas',g:'pecho',q:'Polea',m:['pecho'],m2:['hombro'],
 al:['cables cruzados','cruce de cables','cable fly crossovers','cable crossover','cable fly','cruce de poleas','aperturas en polea','crossover'],
 a:{v:'f',eq:'cab',pul:[226,16],pr:[['m',230,6,230,186,6],['m',10,6,10,186,6],['o',226,16,3.5],['o',14,16,3.5]],
  k:[{p:[120,100],t:0,l1:{u:176,f:179},a1:{h:[186,42],k:'d'}},{a1:{h:[126,110],k:120}}],c:['Trae las manos juntas frente a la cadera','Vuelve lento con los codos un poco flexionados'],d:[1.2,1.5]},
 s:['Poleas arriba, un paso adelante y el pecho afuera.','Codos un poco flexionados y fijos durante todo el movimiento.','Junta las manos frente a la cadera apretando el pecho.','Vuelve lento hasta sentir el estiramiento.'],
 e:['Doblar y estirar los codos: se vuelve un press.','Inclinarte demasiado hacia adelante.']},
{id:'dips',n:'Fondos en paralelas',g:'pecho',q:'Paralelas',ty:'bw',m:['pecho','triceps'],m2:['hombro'],
 al:['fondos (con peso anadido)','fondos en paralelas (con peso anadido)','chest dip','triceps dip','dips','dip','fondos','fondos en paralelas'],
 a:{v:'s',pr:[['m',80,95,158,95,4],['m',150,95,150,186,4],['m',88,95,88,186,4]],
  k:[{p:[114,84],t:15,a1:{h:[122,92],k:'b'},l1:{u:186,f:250}},{p:[118,110],t:26}],c:['Baja doblando los codos hasta 90°','Empuja hasta estirar los brazos'],d:[1.5,1.1]},
 s:['Sujétate con los brazos estirados y el cuerpo un poco inclinado adelante.','Baja doblando los codos hasta que queden a unos 90°.','Empuja hasta estirar los brazos sin bloquear de golpe.'],
 e:['Bajar demasiado y forzar los hombros.','Balancear las piernas.']},
{id:'pushup',n:'Flexiones de brazos',g:'pecho',q:'Peso corporal',ty:'bw',m:['pecho','triceps'],m2:['hombro','abdomen'],
 al:['flexion de brazos','flexiones','push up','push-up','pushup','push ups','flexiones','flexiones de brazos','lagartijas'],
 a:{v:'s',k:[{to:[42,186],fa1:158,l1:{u:248,f:248},t:68,a1:{h:[158,182],k:'u'}},{fa1:172,l1:{u:262,f:262},t:82}],c:['Baja el pecho casi hasta el suelo','Empuja y estira los brazos'],d:[1.4,1]},
 s:['Manos un poco más anchas que los hombros y cuerpo recto de cabeza a talones.','Baja el pecho casi hasta el suelo con los codos a unos 45°.','Empuja el suelo hasta estirar los brazos.'],
 e:['Dejar caer la cadera.','Bajar solo un poco.']},
{id:'ohp',n:'Press militar con barra',g:'hombros',q:'Barra',m:['hombro'],m2:['triceps','trapecio'],
 al:['press militar de pie (barra)','press de hombros de pie (barra)','overhead press (barbell)','overhead press','military press','press militar','press militar (barra)','press de hombros con barra'],
 a:{v:'s',flat:1,eq:'bb',pr2:14,vb:'-12 -26 264 220',k:[{...ST,a1:{hr:[13,4],k:'d'}},{t:-3,hd:-8,a1:{hr:[3,54],k:'d'}}],c:['Empuja la barra por encima de la cabeza','Baja controlado hasta la clavícula'],d:[1.1,1.5]},
 s:['De pie, barra apoyada en la parte alta del pecho y manos al ancho de hombros.','Aprieta glúteos y abdomen.','Empuja la barra hacia arriba moviendo la cabeza un poco atrás.','Termina con la barra sobre la cabeza y baja controlado.'],
 e:['Arquear mucho la espalda baja.','Empujar la barra hacia adelante en vez de hacia arriba.']},
{id:'db_shoulder',n:'Press de hombros con mancuernas',g:'hombros',q:'Mancuernas',m:['hombro'],m2:['triceps'],
 al:['press de hombros (mancuerna)','shoulder press (dumbbell)','seated overhead press (dumbbell)','dumbbell shoulder press','overhead press (dumbbell)','press de hombros (mancuerna)','press de hombro con mancuernas','press arnold'],
 a:{v:'f',eq:'dbh',pr:[['r',104,38,32,98],['r',96,137,48,8],['m',120,145,120,186,5]],
  k:[{p:[120,130],t:0,a1:{u:92,f:2},l1:{u:150,f:178,s:[.45,1]}},{a1:{u:22,f:10}}],c:['Empuja las mancuernas hacia arriba','Baja lento hasta las orejas'],d:[1.1,1.5]},
 s:['Siéntate con la espalda apoyada y las mancuernas a la altura de las orejas.','Empuja hacia arriba hasta casi estirar los brazos.','Baja lento hasta la posición inicial.'],
 e:['Bajar muy poco el peso.','Despegar la espalda del respaldo.']},
{id:'lateral',n:'Elevaciones laterales',g:'hombros',q:'Mancuernas',m:['hombro'],m2:['trapecio'],
 al:['elevacion lateral (mancuerna)','lateral raise (dumbbell)','lateral raise','elevaciones laterales','vuelos laterales','elevación lateral'],
 a:{v:'f',eq:'db',k:[{p:[120,100],t:0,l1:{u:177,f:180},a1:{u:170,f:166}},{a1:{u:94,f:100}}],c:['Sube los brazos hacia los lados hasta los hombros','Baja lento sin balancearte'],d:[1.2,1.6]},
 s:['De pie, mancuernas a los lados y codos un poco flexionados.','Sube los brazos hacia los lados hasta la altura de los hombros.','Baja lento, sin dejar caer el peso.'],
 e:['Balancear el cuerpo para subir.','Subir los hombros hacia las orejas.']},
{id:'front_raise',n:'Elevaciones frontales',g:'hombros',q:'Mancuernas',m:['hombro'],m2:[],
 al:['elevacion frontal (mancuerna)','front raise (dumbbell)','front raise','front raise (plate)','elevaciones frontales','vuelos frontales'],
 a:{v:'s',flat:1,eq:'db',k:[{...ST,a1:{u:178,f:176}},{a1:{u:88,f:86}}],c:['Sube los brazos al frente hasta los hombros','Baja lento'],d:[1.2,1.5]},
 s:['De pie, mancuernas frente a los muslos.','Sube los brazos al frente hasta la altura de los hombros.','Baja lento.'],
 e:['Balancearte con la espalda.','Subir por sobre la cabeza.']},
{id:'face_pull',n:'Face pull',g:'hombros',q:'Polea con cuerda',m:['hombro','trapecio'],m2:['espalda'],
 al:['tiron a la cara','tiron a la cara (cable)','face pull','face pulls','face pull (cable)','jalón a la cara'],
 a:{v:'s',flat:1,eq:'cab',pul:[206,44],pr:[['m',212,6,212,186,7],['o',206,44,4]],k:[{...ST,t:-4,a1:{h:[160,50],k:'d'}},{a1:{h:[120,32],k:300}}],c:['Tira la cuerda hacia tu cara con los codos altos','Vuelve lento estirando los brazos'],d:[1.1,1.4]},
 s:['Polea a la altura de la cara; toma la cuerda con ambas manos.','Tira hacia tu cara separando las manos y con los codos altos.','Aprieta atrás un segundo y vuelve lento.'],
 e:['Usar demasiado peso y tirar con la espalda baja.','Bajar los codos.']},
{id:'shrug',n:'Encogimientos de hombros',g:'hombros',q:'Mancuernas',m:['trapecio'],m2:[],
 al:['encogimiento de hombros (mancuerna)','encogimiento de hombros (barra)','shrug (dumbbell)','dumbbell shrug','shrug (barbell)','shrug','encogimientos','encogimiento de hombros'],
 a:{v:'f',eq:'db',k:[{p:[120,100],t:0,l1:{u:177,f:180},a1:{u:178,f:179},se:0},{se:8}],c:['Sube los hombros hacia las orejas','Baja lento'],d:[.8,1.2],hold:[.4,.6]},
 s:['De pie, mancuernas a los lados y brazos estirados.','Sube los hombros hacia las orejas.','Mantén un segundo y baja lento.'],
 e:['Girar los hombros en círculos.','Doblar los codos.']},
{id:'pushdown',n:'Extensión de tríceps en polea',g:'brazos',q:'Polea',m:['triceps'],m2:[],
 al:['extension de triceps (cable)','triceps extension (cable)','triceps pushdown','tricep pushdown','pushdown','extensión de tríceps en polea','jalón de tríceps','tríceps en polea'],
 a:{v:'s',flat:1,eq:'cab',pul:[152,12],pr:[['m',162,4,162,186,7],['o',152,12,4]],k:[{...ST,t:10,a1:{u:172,f:40}},{a1:{u:172,f:176}}],c:['Estira los codos empujando hacia abajo','Sube lento sin despegar los codos'],d:[1,1.4]},
 s:['Polea alta y codos pegados al cuerpo.','Empuja hacia abajo hasta estirar los brazos.','Sube lento sin despegar los codos.'],
 e:['Mover los codos hacia adelante.','Inclinarte y empujar con el peso del cuerpo.']},
{id:'skull',n:'Press francés (rompecráneos)',g:'brazos',q:'Barra Z',m:['triceps'],m2:[],
 al:['press frances (barra)','press frances (mancuerna)','skullcrusher (barbell)','skullcrusher (dumbbell)','skull crusher','lying triceps extension','press francés','press frances','rompecráneos'],
 a:{v:'s',flat:1,eq:'ez',pr:BENCH,k:[{p:[140,124],t:270,a1:{u:352,f:352},l1:{h:[186,182],k:'u'}},{a1:{u:338,f:252}}],c:['Dobla solo los codos bajando hacia la frente','Estira los brazos sin mover los codos'],d:[1.5,1.1]},
 s:['Acostado, barra sobre el pecho con los brazos estirados.','Dobla solo los codos bajando la barra hacia la frente.','Estira los brazos sin mover los codos.'],
 e:['Abrir los codos hacia los lados.','Mover los hombros en vez de solo los codos.']},
{id:'overhead_ext',n:'Extensión de tríceps sobre la cabeza',g:'brazos',q:'Mancuerna',m:['triceps'],m2:[],
 al:['overhead triceps extension (dumbbell)','triceps extension (dumbbell)','overhead triceps extension (cable)','overhead triceps extension','extensión de tríceps sobre la cabeza','copa','tríceps copa'],
 a:{v:'s',flat:1,eq:'dbv',vb:'-12 -26 264 220',k:[{...ST,a1:{u:354,f:188}},{a1:{u:354,f:356}}],c:['Estira los brazos hacia arriba','Baja la mancuerna detrás de la cabeza'],d:[1.1,1.5]},
 s:['Toma una mancuerna con ambas manos sobre la cabeza.','Baja la mancuerna detrás de la cabeza doblando los codos.','Estira los brazos hacia arriba.'],
 e:['Abrir mucho los codos.','Arquear la espalda baja.']},
{id:'bb_curl',n:'Curl de bíceps con barra',g:'brazos',q:'Barra',m:['biceps'],m2:['antebrazo'],
 al:['curl de biceps (barra)','bicep curl (barbell)','barbell curl','biceps curl (barbell)','ez bar biceps curl','curl de bíceps (barra)','curl con barra','curl de biceps con barra'],
 a:{v:'s',flat:1,eq:'bbl',k:[{...ST,a1:{u:178,f:178}},{a1:{u:172,f:18}}],c:['Sube la barra doblando solo los codos','Baja lento hasta estirar'],d:[1,1.5]},
 s:['De pie, barra con las palmas hacia adelante y codos pegados al cuerpo.','Sube la barra doblando solo los codos.','Baja lento hasta estirar los brazos.'],
 e:['Balancear la espalda.','Adelantar los codos al subir.']},
{id:'db_curl',n:'Curl alterno con mancuernas',g:'brazos',q:'Mancuernas',m:['biceps'],m2:['antebrazo'],
 al:['curl de biceps (mancuerna)','bicep curl (dumbbell)','dumbbell curl','alternating dumbbell curl','curl de bíceps (mancuerna)','curl alterno','curl con mancuernas'],
 a:{v:'s',flat:1,eq:'db',seq:1,k:[{...ST,a1:{u:178,f:178},a2:{u:178,f:178}},{a1:{u:172,f:18}},{a1:{u:178,f:178}},{a2:{u:172,f:18}}],c:['Sube una mancuerna','Bájala lento','Ahora sube la otra','Bájala lento'],d:[1,1.3,1,1.3]},
 s:['De pie, una mancuerna en cada mano.','Sube una girando la palma hacia arriba.','Bájala lento y sube la otra.'],
 e:['Mover el codo hacia adelante.','Bajar muy rápido.']},
{id:'hammer',n:'Curl martillo',g:'brazos',q:'Mancuernas',m:['biceps','antebrazo'],m2:[],
 al:['curl martillo (mancuerna)','hammer curl (dumbbell)','hammer curl','hammer curl (cable)','curl martillo'],
 a:{v:'s',flat:1,eq:'dbs',k:[{...ST,a1:{u:178,f:178}},{a1:{u:172,f:20}}],c:['Sube sin girar las muñecas','Baja lento'],d:[1,1.5]},
 s:['Mancuernas a los lados con las palmas mirándose.','Sube sin girar las muñecas.','Baja lento.'],
 e:['Balancear el cuerpo.','Subir los codos.']},
{id:'preacher',n:'Curl predicador (banco Scott)',g:'brazos',q:'Barra Z',m:['biceps'],m2:[],
 al:['preacher curl (barbell)','preacher curl (machine)','preacher curl (dumbbell)','preacher curl','curl predicador','curl scott','curl en banco scott'],
 a:{v:'s',flat:1,eq:'ez',pr:s=>{const a=s.a1[0],b=s.a1[1],d=NRM(SUB(b,a)),n=[-d[1],d[0]],p=P2(a,n,8),q=P2(P2(b,n,8),d,6);return[['r',70,148,50,7],['m',94,155,94,186,4],['pl',p[0],p[1],q[0],q[1],11],['m',q[0]-6,q[1]+4,q[0]-6,186,4]]},
  k:[{p:[94,140],t:14,l1:{u:95,f:180},a1:{u:132,f:140}},{a1:{u:132,f:16}}],c:['Sube la barra doblando los codos','Baja lento casi hasta estirar'],d:[1,1.6]},
 s:['Apoya la parte de atrás de los brazos en el cojín.','Sube la barra doblando los codos.','Baja lento casi hasta estirar, sin soltar la tensión.'],
 e:['Despegar los brazos del cojín.','Estirar de golpe abajo.']},
{id:'pullup',n:'Dominadas',g:'espalda',q:'Barra fija',ty:'bw',m:['espalda'],m2:['biceps','antebrazo'],
 al:['dominada (asistida)','pull up','pull-up','pullup','pull ups','chin up','dominadas','dominada'],
 a:{v:'f',nofloor:1,pr:[['m',50,19,190,19,4],['m',54,19,54,200,5],['m',186,19,186,200,5]],
  k:[{p:[120,128],t:0,a1:{h:[153,22],k:'f'},l1:{u:178,f:185,s:[1,.35]}},{p:[120,90]}],c:['Sube hasta pasar la barbilla sobre la barra','Baja lento hasta estirar los brazos'],d:[1.3,1.6]},
 s:['Cuélgate con las manos un poco más anchas que los hombros.','Tira llevando los codos hacia abajo hasta pasar la barbilla sobre la barra.','Baja lento hasta estirar los brazos.'],
 e:['Balancearte o patear.','Subir solo a medias.']},
{id:'latpull',n:'Jalón al pecho',g:'espalda',q:'Polea',m:['espalda'],m2:['biceps'],
 al:['jalon al pecho (cable)','lat pulldown (cable)','lat pulldown','jalón al pecho','jalon al pecho','jalón dorsal','polea al pecho'],
 a:{v:'f',eq:'latbar',pr:[['o',120,4,4],['r',97,141,46,8],['m',120,149,120,186,5],['k',101,138,6],['k',139,138,6]],
  k:[{p:[120,134],t:0,a1:{h:[158,30],k:'f'},l1:{u:150,f:178,s:[.45,1]}},{a1:{h:[152,82],k:130}}],c:['Tira la barra hacia el pecho alto','Sube lento hasta estirar los brazos'],d:[1.1,1.6]},
 s:['Siéntate con los muslos bajo los cojines y toma la barra ancha.','Tira la barra hacia el pecho alto sacando pecho.','Sube lento hasta estirar los brazos.'],
 e:['Tirar la barra detrás de la nuca.','Echarte muy atrás para mover el peso.']},
{id:'bb_row',n:'Remo con barra',g:'espalda',q:'Barra',m:['espalda'],m2:['biceps','lumbar','trapecio'],
 al:['remo inclinado (barra)','bent over row (barbell)','barbell row','bent over row','remo con barra','remo inclinado','remo con barra inclinado'],
 a:{v:'s',flat:1,eq:'bb',k:[{an:[110,182],l1:{u:140,f:195},t:65,a1:{h:[124,144],k:'b'}},{a1:{h:[120,114],k:300}}],c:['Tira la barra hacia el ombligo','Baja controlado'],d:[1,1.4]},
 s:['Inclínate con la espalda recta y las rodillas un poco flexionadas.','Tira la barra hacia el ombligo llevando los codos atrás.','Baja controlado sin perder la postura.'],
 e:['Redondear la espalda.','Enderezarte más en cada repetición.']},
{id:'db_row',n:'Remo con mancuerna a una mano',g:'espalda',q:'Mancuerna',m:['espalda'],m2:['biceps','hombro'],
 al:['dumbbell row','single arm dumbbell row','one arm dumbbell row','remo con mancuerna','remo a una mano','serrucho'],
 a:{v:'s',flat:1,eq:'db1',pr:[['r',64,134,108,8],['m',74,142,74,186,4],['m',162,142,162,186,4]],
  k:[{p:[86,103],t:84,l1:{h:[94,182],k:'f'},l2:{h:[48,128],k:'d',nf:1},fa2:265,a1:{h:[134,158],k:'d'},a2:{h:[152,132],k:'b',nf:1}},{a1:{h:[112,116],k:'u'}}],c:['Tira la mancuerna hacia la cadera','Baja lento hasta estirar el brazo'],d:[1,1.4]},
 s:['Apoya una rodilla y una mano en el banco, espalda recta.','Tira la mancuerna hacia la cadera.','Baja lento hasta estirar el brazo.'],
 e:['Girar el torso para subir.','Tirar con el bíceps y no con la espalda.']},
{id:'cable_row',n:'Remo sentado en polea',g:'espalda',q:'Polea',m:['espalda'],m2:['biceps','trapecio'],
 al:['remo sentado con cable - agarre recto','remo sentado con cable','remo sentado con cable - agarre en v','seated cable row - v grip (cable)','seated cable row - bar grip','seated cable row','seated row','remo sentado en polea','remo en polea baja','remo gironda','remo sentado'],
 a:{v:'s',eq:'cab',pul:[198,150],pr:[['r',48,158,72,7],['m',58,165,58,186,4],['m',110,165,110,186,4],['m',156,146,162,186,5],['m',205,40,205,186,8],['o',198,150,4]],
  k:[{p:[86,150],t:24,a1:{h:[150,124],k:'d'},l1:{h:[152,166],k:'u'}},{t:-6,a1:{h:[108,128],k:'b'}}],c:['Tira hacia el abdomen juntando los omóplatos','Vuelve lento estirando los brazos'],d:[1.1,1.5]},
 s:['Siéntate con los pies apoyados y las rodillas un poco flexionadas.','Tira el agarre hacia el abdomen juntando los omóplatos.','Vuelve lento estirando los brazos.'],
 e:['Balancear mucho el torso.','Encoger los hombros.']},
{id:'deadlift',n:'Peso muerto',g:'espalda',q:'Barra',m:['femoral','gluteo','lumbar'],m2:['espalda','cuadriceps','trapecio','antebrazo'],
 al:['peso muerto (barra)','deadlift (barbell)','deadlift','conventional deadlift','peso muerto','peso muerto (barra)'],
 a:{v:'s',flat:1,eq:'bb',pr2:19,k:[{an:[112,182],l1:{u:102,f:195},t:56,a1:{h:[118,166],k:'b'}},{l1:{u:180,f:180},t:-2,a1:{h:[113,110],k:'b'}}],c:['Empuja el piso y extiende la cadera','Baja la barra pegada a las piernas'],d:[1.3,1.5],hold:[.6,.3]},
 s:['Barra sobre la mitad del pie; tómala con los brazos estirados.','Pecho arriba y espalda recta, tensa todo antes de subir.','Empuja el piso y extiende la cadera con la barra pegada a las piernas.','Baja llevando la cadera atrás.'],
 e:['Redondear la espalda.','Alejar la barra del cuerpo.','Tirar con los brazos.']},
{id:'squat',n:'Sentadilla con barra',g:'piernas',q:'Barra',m:['cuadriceps','gluteo'],m2:['femoral','lumbar','abdomen'],
 al:['sentadilla (barra)','squat (barbell)','squat','back squat','barbell squat','sentadilla','sentadilla (barra)','sentadilla con barra'],
 a:{v:'s',flat:1,eq:'bb',k:[{an:[108,182],l1:{u:180,f:180},t:8,a1:{hr:[-8,1],k:'b'}},{l1:{u:95,f:205},t:42}],c:['Baja controlado, cadera atrás','Sube empujando el piso'],d:[1.6,1.1]},
 s:['Barra sobre la parte alta de la espalda y pies al ancho de hombros.','Respira, aprieta el abdomen y baja llevando la cadera atrás.','Baja hasta que los muslos queden paralelos al suelo.','Sube empujando el piso con todo el pie.'],
 e:['Juntar las rodillas hacia adentro.','Levantar los talones.','Redondear la espalda abajo.']},
{id:'legpress',n:'Prensa de piernas',g:'piernas',q:'Máquina',m:['cuadriceps','gluteo'],m2:['femoral'],
 al:['press de piernas','prensa de piernas (maquina)','leg press (machine)','leg press','leg press horizontal (machine)','prensa','prensa de piernas','prensa 45'],
 a:{v:'s',pr:s=>[['m',96,178,198,76,7],TP(s,12,72,9,2),['q',s.pel[0]+6,s.pel[1]+12,120,40,8],['m',64,160,70,186,5],['m',100,166,100,186,5]],
  pf:s=>{const a=s.l1[2],d=V(45),n=V(315),c=P2(P2(a,d,7),n,7);return[['pl',c[0]-n[0]*24,c[1]-n[1]*24,c[0]+n[0]*24,c[1]+n[1]*24,6]]},
  k:[{p:[84,148],t:306,a1:{h:[92,154],k:'b'},l1:{h:[140,90],k:315},fa1:315,fa2:315},{l1:{h:[113,117],k:315}}],c:['Baja el peso doblando las rodillas','Empuja sin bloquear las rodillas'],d:[1.6,1.1]},
 s:['Espalda apoyada y pies al ancho de hombros en la plataforma.','Baja el peso doblando las rodillas hacia el pecho.','Empuja sin bloquear las rodillas arriba.'],
 e:['Despegar la cadera del asiento abajo.','Bloquear las rodillas.']},
{id:'rdl',n:'Peso muerto rumano',g:'piernas',q:'Barra',m:['femoral','gluteo'],m2:['lumbar'],
 al:['peso muerto rumano (barra)','peso muerto rumano (mancuerna)','romanian deadlift (barbell)','romanian deadlift (dumbbell)','romanian deadlift','stiff leg deadlift','rdl','peso muerto rumano','peso muerto piernas rígidas'],
 a:{v:'s',flat:1,eq:'bb',pr2:15,k:[{an:[112,182],l1:{u:180,f:183},t:0,a1:{h:[116,110],k:'b'}},{l1:{u:145,f:188},t:62,a1:{h:[124,140],k:'b'}}],c:['Lleva la cadera atrás con la espalda recta','Aprieta glúteos y vuelve arriba'],d:[1.8,1.2]},
 s:['De pie con la barra y las rodillas un poco flexionadas.','Lleva la cadera atrás bajando la barra pegada a las piernas.','Baja hasta sentir estirar los femorales, con la espalda recta.','Vuelve arriba apretando glúteos.'],
 e:['Doblar mucho las rodillas: se vuelve una sentadilla.','Redondear la espalda.']},
{id:'lunge',n:'Zancadas con mancuernas',g:'piernas',q:'Mancuernas',m:['cuadriceps','gluteo'],m2:['femoral','aductor'],
 al:['zancada (mancuerna)','lunge (dumbbell)','lunge','walking lunge','walking lunge (dumbbell)','dumbbell lunge','zancadas','estocadas','zancada'],
 a:{v:'s',eq:'dbs',k:[{p:[108,104],t:0,l1:{h:[140,182],k:'f'},l2:{h:[72,174],k:'d'},fa1:90,fa2:125,a1:{u:180,f:180}},{p:[104,138],t:4}],c:['Baja hasta que la rodilla de atrás casi toque el suelo','Empuja con la pierna de adelante'],d:[1.4,1.1]},
 s:['Da un paso largo con una pierna.','Baja hasta que la rodilla de atrás casi toque el suelo.','Empuja con la pierna de adelante y vuelve.'],
 e:['Rodilla de adelante hacia adentro.','Paso muy corto.']},
{id:'bulgarian',n:'Sentadilla búlgara',g:'piernas',q:'Mancuernas',m:['cuadriceps','gluteo'],m2:['aductor'],
 al:['bulgarian split squat','split squat (dumbbell)','bulgarian split squat (dumbbell)','sentadilla búlgara','sentadilla bulgara'],
 a:{v:'s',eq:'dbs',pr:[['r',18,140,58,8],['m',28,148,28,186,4],['m',66,148,66,186,4]],
  k:[{p:[106,102],t:2,l1:{h:[142,182],k:'f'},l2:{h:[58,131],k:'d'},fa1:90,fa2:245,a1:{u:180,f:180}},{p:[100,136],t:8}],c:['Baja recto doblando la rodilla de adelante','Empuja con el talón de adelante'],d:[1.5,1.1]},
 s:['Apoya el empeine del pie de atrás en un banco.','Baja recto doblando la rodilla de adelante.','Empuja con el talón de adelante para subir.'],
 e:['Pie de adelante muy cerca del banco.','Inclinarte demasiado adelante.']},
{id:'legext',n:'Extensión de cuádriceps',g:'piernas',q:'Máquina',m:['cuadriceps'],m2:[],
 al:['extension de pierna','extension de piernas (maquina)','leg extension (machine)','leg extension','extensión de cuádriceps','extension de cuadriceps','sillón de cuádriceps','extensiones'],
 a:{v:'s',pr:s=>[TP(s,12,58,9,4),['r',68,136,68,8],['m',100,144,100,186,6]],
  pf:s=>{const k=s.l1[1],a=s.l1[2],d=NRM(SUB(a,k)),n=[d[1],-d[0]],c=P2(P2(a,d,-6),n,8);return[['m',k[0]+n[0]*4,k[1]+n[1]*4,c[0],c[1],4],['k',c[0],c[1],6.5]]},
  k:[{p:[96,128],t:354,l1:{u:92,f:176},a1:{h:[100,136],k:'b'}},{l1:{u:92,f:94}}],c:['Estira las piernas hasta arriba','Baja lento'],d:[1,1.5]},
 s:['Siéntate con la espalda apoyada y el rodillo sobre los tobillos.','Estira las piernas hasta arriba.','Baja lento.'],
 e:['Levantar la cadera del asiento.','Bajar de golpe.']},
{id:'legcurl',n:'Curl femoral tumbado',g:'piernas',q:'Máquina',m:['femoral'],m2:['pantorrilla'],
 al:['curl de piernas acostado (maquina)','curl de piernas acostado','lying leg curl (machine)','seated leg curl (machine)','leg curl','leg curl (machine)','curl femoral','femoral acostado','curl femoral tumbado'],
 a:{v:'s',pr:[['r',44,128,146,8],['m',56,136,56,186,4],['m',178,136,178,186,4]],
  pf:s=>{const k=s.l1[1],a=s.l1[2],d=NRM(SUB(a,k)),n=[-d[1],d[0]],c=P2(P2(a,d,-5),n,8);return[['m',k[0]+n[0]*3,k[1]+n[1]*3,c[0],c[1],4],['k',c[0],c[1],6.5]]},
  k:[{p:[112,117],t:90,l1:{u:270,f:270},a1:{h:[176,136],k:'d'}},{l1:{u:270,f:350}}],c:['Lleva los talones hacia los glúteos','Baja lento'],d:[1,1.5]},
 s:['Acuéstate boca abajo con el rodillo detrás de los tobillos.','Dobla las rodillas llevando los talones hacia los glúteos.','Baja lento.'],
 e:['Levantar la cadera del banco.','Usar impulso.']},
{id:'hipthrust',n:'Hip thrust',g:'piernas',q:'Barra',m:['gluteo'],m2:['femoral','cuadriceps'],
 al:['empuje de cadera (barra)','hip thrust (barbell)','hip thrust','barbell hip thrust','hip thrust (machine)','empuje de cadera','puente de glúteo con barra'],
 a:{v:'s',flat:1,eq:'bb',pr2:15,pr:[['r',6,146,58,9],['m',16,155,16,186,4],['m',56,155,56,186,4]],
  k:[{p:[98,164],t:306,a1:{hp:[14,2],k:'u'},l1:{h:[150,182],k:'u'}},{p:[104,138],t:272}],c:['Sube la cadera apretando glúteos','Baja controlado'],d:[1.1,1.4],hold:[.3,.5]},
 s:['Apoya la parte alta de la espalda en un banco y la barra sobre la cadera.','Pies firmes al ancho de la cadera.','Sube la cadera hasta que el cuerpo quede recto de hombros a rodillas.','Aprieta glúteos arriba y baja controlado.'],
 e:['Arquear la espalda baja arriba.','Empujar con las puntas de los pies.']},
{id:'calf',n:'Elevación de talones',g:'piernas',q:'Mancuernas o máquina',m:['pantorrilla'],m2:[],
 al:['elevacion de gemelos a una pierna (barra)','elevacion de gemelos (maquina)','elevacion de gemelos de pie','standing calf raise','calf raise','calf raise (machine)','standing calf raise (machine)','seated calf raise','elevación de talones','gemelos','pantorrillas'],
 a:{v:'s',eq:'dbs',pr:[['r',94,162,52,24]],k:[{to:[128,161],fa1:76,l1:{u:180,f:180},t:0,a1:{u:180,f:180}},{fa1:122}],c:['Sube lo más alto que puedas','Baja hasta estirar los talones'],d:[.9,1.3],hold:[.4,.6]},
 s:['Párate con las puntas de los pies en un escalón.','Baja los talones hasta sentir el estiramiento.','Sube lo más alto que puedas y mantén un segundo.'],
 e:['Rebotar abajo.','Hacer un movimiento muy corto.']},
{id:'adductor',n:'Aductores en máquina',g:'piernas',q:'Máquina',m:['aductor'],m2:[],
 al:['aduccion de cadera (maquina)','hip adduction (machine)','adductor machine','hip adduction','aductores','máquina de aductores'],
 a:{v:'f',pr:[['r',104,40,32,96],['r',94,135,52,8]],
  pf:s=>[['k',s.l1[1][0]-6,s.l1[1][1],6],['k',s.l2[1][0]+6,s.l2[1][1],6]],
  k:[{p:[120,128],t:0,a1:{h:[150,136],k:'f'},l1:{u:124,f:160,s:[.62,1]}},{l1:{u:166,f:177,s:[.5,.96]}}],c:['Junta las piernas apretando','Abre lento'],d:[1.1,1.5]},
 s:['Siéntate con los cojines por dentro de las rodillas.','Junta las piernas apretando.','Abre lento.'],
 e:['Usar impulso.','Abrir más de lo cómodo.']},
{id:'abductor',n:'Abductores en máquina',g:'piernas',q:'Máquina',m:['abductor','gluteo'],m2:[],
 al:['abduccion de cadera (maquina)','hip abduction (machine)','abductor machine','hip abduction','abductores','máquina de abductores'],
 a:{v:'f',pr:[['r',104,40,32,96],['r',94,135,52,8]],
  pf:s=>[['k',s.l1[1][0]+6,s.l1[1][1],6],['k',s.l2[1][0]-6,s.l2[1][1],6]],
  k:[{p:[120,128],t:0,a1:{h:[150,136],k:'f'},l1:{u:166,f:177,s:[.5,.96]}},{l1:{u:124,f:160,s:[.62,1]}}],c:['Abre las piernas empujando hacia afuera','Vuelve lento'],d:[1.1,1.5]},
 s:['Siéntate con los cojines por fuera de las rodillas.','Abre las piernas empujando hacia afuera.','Vuelve lento.'],
 e:['Inclinarte hacia adelante para empujar.','Soltar el peso de golpe.']},
{id:'glute_kick',n:'Patada de glúteo en polea',g:'piernas',q:'Polea',m:['gluteo'],m2:['femoral'],
 al:['glute kickback (machine)','cable glute kickback','glute kickback','kickback','patada de glúteo','patada en polea'],
 a:{v:'s',pr:[['m',180,20,180,186,7],['o',172,176,4]],pf:s=>[['c',s.l1[2][0],s.l1[2][1],172,176]],
  k:[{p:[106,102],t:26,a1:{h:[166,98],k:'d'},l1:{u:184,f:184},l2:{h:[112,181],k:'f',nf:1},fa2:90},{l1:{u:232,f:240}}],c:['Lleva la pierna atrás apretando el glúteo','Vuelve lento'],d:[1,1.4]},
 s:['Tobillera en la polea baja y sujétate de la máquina.','Lleva la pierna hacia atrás apretando el glúteo.','Vuelve lento sin tocar el suelo.'],
 e:['Arquear la espalda baja.','Balancear la pierna.']},
{id:'crunch',n:'Abdominales (crunch)',g:'core',q:'Peso corporal',ty:'bw',m:['abdomen'],m2:[],
 al:['abdominales','crunch','crunches','crunch (machine)','abdominales','crunch abdominal','abdominal'],
 a:{v:'s',flat:1,pr:[['r',30,183,170,3]],k:[{p:[112,173],t:270,t2:270,l1:{h:[162,182],k:'u'},a1:{hr:[9,-14],k:'f'}},{t2:302}],c:['Sube los hombros apretando el abdomen','Baja lento sin soltar la tensión'],d:[1,1.3]},
 s:['Acuéstate con las rodillas dobladas y los pies en el suelo.','Sube los hombros del suelo apretando el abdomen.','Baja lento sin soltar la tensión.'],
 e:['Tirar del cuello con las manos.','Subir con impulso.']},
{id:'plank',n:'Plancha',g:'core',q:'Peso corporal',ty:'t',m:['abdomen'],m2:['hombro','gluteo'],
 al:['plancha','plank','plancha','plancha abdominal','front plank'],
 a:{v:'s',k:[{to:[40,186],fa1:169,l1:{u:259,f:259},t:79,a1:{h:[192,179],k:'d'}},{t:77.5,l1:{u:258,f:258}}],c:['Mantén el cuerpo recto como una tabla','Aprieta abdomen y glúteos, respira'],d:[2,2],hold:[0,0]},
 s:['Apoya los antebrazos y las puntas de los pies.','Cuerpo recto de cabeza a talones.','Aprieta abdomen y glúteos, y respira normal.'],
 e:['Dejar caer la cadera.','Subir mucho la cadera.']},
{id:'leg_raise',n:'Elevación de piernas colgado',g:'core',q:'Barra fija',ty:'bw',m:['abdomen'],m2:['antebrazo'],
 al:['hanging leg raise','leg raise','elevación de piernas','elevaciones de piernas colgado','elevacion de piernas en barra'],
 a:{v:'s',nofloor:1,pr:[['m',60,8,190,8,3],['o',112,8,3.5]],k:[{p:[110,112],t:0,a1:{h:[112,11],k:'f'},l1:{u:182,f:182}},{t:-10,l1:{u:88,f:92}}],c:['Sube las piernas hasta la cadera','Baja lento sin balancearte'],d:[1.1,1.5]},
 s:['Cuélgate de la barra con los brazos estirados.','Sube las piernas estiradas hasta la altura de la cadera.','Baja lento sin balancearte.'],
 e:['Balancearte para subir.','Bajar de golpe.']},
{id:'bike',n:'Bicicleta estática',g:'cardio',q:'Máquina',ty:'c',m:['cuadriceps'],m2:['femoral','gluteo','pantorrilla'],
 al:['bicicleta estatica','cycling','stationary bike','bike','spinning','air bike','bicicleta','bicicleta estática'],
 a:{v:'s',pr:[['m',62,184,180,184,6],['m',96,120,108,178,5],['m',108,178,130,160,5],['m',130,160,150,122,5],['m',150,122,153,94,5],['m',145,93,162,93,5],['q',96,118,90,24,6],['oo',156,162,15,3]],
  pf:s=>{const c=[130,160],p1=s.l1[2],p2=s.l2[2];return[['m',c[0],c[1],p1[0],p1[1]+3,3],['o',c[0],c[1],3]]},
  fn:ph=>{const c=[130,160],r=13;return{p:[98,108],t:28,a1:{h:[150,94],k:'d'},l1:{h:P2(c,V(ph*360),r),k:'f'},l2:{h:P2(c,V(ph*360+180),r),k:'f'}}},d:[1.3],c:['Pedalea a ritmo constante']},
 s:['Ajusta el asiento a la altura de la cadera.','Pedalea a ritmo constante con la espalda recta.','Sube o baja la resistencia según tu plan.'],
 e:['Asiento muy bajo: carga las rodillas.']},
{id:'run',n:'Trote en cinta',g:'cardio',q:'Cinta',ty:'c',m:['cuadriceps','pantorrilla'],m2:['femoral','gluteo'],
 al:['cinta de correr','correr','treadmill','running','run','jogging','trote','cinta','caminadora','correr','trotar'],
 a:{v:'s',pr:[['r',34,176,168,8],['m',190,176,204,98,5],['m',198,98,214,98,5]],
  k:[{p:[112,96],t:8,l1:{u:150,f:186},l2:{u:206,f:262},a1:{u:212,f:136},a2:{u:152,f:66}},{p:[112,94],l1:{u:206,f:262},l2:{u:150,f:186},a1:{u:152,f:66},a2:{u:212,f:136}}],c:['Trota con pasos cortos','Brazos relajados a 90°'],d:[.36,.36],hold:[0,0]},
 s:['Parte caminando para calentar.','Trota con pasos cortos y brazos relajados.','Mira al frente, no a tus pies.'],
 e:['Agarrarte de las barras todo el tiempo.','Dar pasos muy largos.']}
];
/* ---- ejercicios agregados para calzar con Hevy ---- */
const AN=id=>EX.find(e=>e.id===id).a;
const CSROW=eq=>({v:'s',flat:1,eq,pr2:13,pr:s=>[TP(s,-14,64,10,2),['m',s.pel[0]+12,s.pel[1]+14,s.pel[0]+6,186,5],['r',40,184,40,3]],
  k:[{p:[100,113],t:52,l1:{h:[58,182],k:'f'},a1:{h:[139,138],k:'d'}},{a1:{h:[121,98],k:300}}],c:['Tira llevando los codos hacia atrás','Baja lento estirando los brazos'],d:[1,1.4]});
const HACK={v:'s',flat:1,pr:s=>[['m',70,186,92,26,6],TP(s,13,70,10,2),['r',118,183,54,4]],pf:s=>[['k',s.sh[0]-1,s.sh[1]-8,5.5]],
  k:[{an:[140,180],l1:{u:160,f:160},t:340,a1:{hr:[8,4],k:'d'}},{l1:{u:96,f:205}}],c:['Baja controlado hasta que los muslos queden paralelos','Sube empujando con todo el pie'],d:[1.6,1.1]};
const ROWS=['Siéntate con el pecho apoyado y toma los agarres.','Tira llevando los codos hacia atrás y junta los omóplatos.','Vuelve lento estirando los brazos.'];
EX.push(
{id:'pullup_w',n:'Dominada con peso',g:'espalda',q:'Barra fija y cinturón',m:['espalda'],m2:['biceps','antebrazo'],
 al:['dominada (con peso anadido)','weighted pull up','pull up (weighted)','dominada lastrada','dominadas con peso'],a:AN('pullup'),
 s:['Cuelga el peso del cinturón y toma la barra un poco más ancho que los hombros.','Tira llevando los codos hacia abajo hasta pasar la barbilla sobre la barra.','Baja lento hasta estirar los brazos.'],
 e:['Balancearte por el peso extra.','Subir solo a medias.']},
{id:'cs_row',n:'Remo con apoyo de pecho (mancuernas)',g:'espalda',q:'Mancuernas y banco inclinado',m:['espalda'],m2:['biceps','trapecio'],
 al:['remo inclinado con apoyo de pecho (mancuerna)','chest supported incline row (dumbbell)','chest supported row','remo con apoyo de pecho'],a:CSROW('db'),
 s:['Apoya el pecho en un banco inclinado a unos 30–45°.','Deja colgar las mancuernas con los brazos estirados.','Tira llevando los codos hacia atrás y aprieta la espalda.','Baja lento hasta estirar los brazos.'],
 e:['Despegar el pecho del banco.','Tirar con impulso.']},
{id:'tbar_cs',n:'Remo en T con apoyo de pecho',g:'espalda',q:'Máquina',m:['espalda'],m2:['biceps','trapecio'],
 al:['remo en t con apoyo de pecho','chest supported t bar row','t bar row','remo en t'],a:CSROW('bb'),s:ROWS,e:['Despegar el pecho del apoyo.','Encoger los hombros.']},
{id:'iso_low_row',n:'Remo bajo iso-lateral (máquina)',g:'espalda',q:'Máquina',m:['espalda'],m2:['biceps','trapecio'],
 al:['remo bajo iso-lateral','remo bajo iso lateral','iso-lateral low row','iso lateral low row'],a:AN('cable_row'),s:ROWS,e:['Balancear el torso.','Encoger los hombros.']},
{id:'iso_row',n:'Remo iso-lateral (máquina)',g:'espalda',q:'Máquina',m:['espalda'],m2:['biceps','trapecio'],
 al:['remo iso-lateral','remo iso lateral','iso-lateral row (machine)','iso lateral row'],a:AN('cable_row'),s:ROWS,e:['Balancear el torso.','Encoger los hombros.']},
{id:'latpull_m',n:'Jalón al pecho en máquina',g:'espalda',q:'Máquina',m:['espalda'],m2:['biceps'],
 al:['jalon al pecho (maquina)','lat pulldown (machine)','jalon en maquina'],a:AN('latpull'),
 s:['Ajusta el asiento y apoya los muslos bajo los cojines.','Tira los agarres hacia el pecho alto sacando pecho.','Sube lento hasta estirar los brazos.'],e:['Echarte muy atrás.','Bajar solo hasta la cara.']},
{id:'latpull_close',n:'Jalón al pecho agarre cerrado',g:'espalda',q:'Polea',m:['espalda'],m2:['biceps'],
 al:['jalon al pecho - agarre cerrado (cable)','jalon al pecho agarre cerrado','close grip lat pulldown','lat pulldown - close grip (cable)'],
 a:{v:'f',eq:'latbar',pr:[['o',120,4,4],['r',97,141,46,8],['m',120,149,120,186,5],['k',101,138,6],['k',139,138,6]],
  k:[{p:[120,134],t:0,a1:{h:[129,30],k:'f'},l1:{u:150,f:178,s:[.45,1]}},{a1:{h:[127,88],k:'f'}}],c:['Tira el agarre hacia el pecho','Sube lento estirando los brazos'],d:[1.1,1.6]},
 s:['Toma el agarre cerrado con las palmas mirándose.','Tira hacia el pecho bajando los codos pegados al cuerpo.','Sube lento hasta estirar los brazos.'],e:['Echarte muy atrás.','Encoger los hombros.']},
{id:'cable_curl',n:'Curl de bíceps en polea',g:'brazos',q:'Polea',m:['biceps'],m2:['antebrazo'],
 al:['curl de biceps (cable)','bicep curl (cable)','cable curl','curl en polea'],
 a:{v:'s',flat:1,eq:'cab',pul:[176,172],pr:[['m',184,40,184,186,7],['o',176,172,4]],k:[{...ST,a1:{u:178,f:178}},{a1:{u:172,f:18}}],c:['Sube doblando solo los codos','Baja lento sin soltar la tensión'],d:[1,1.5]},
 s:['Párate frente a la polea baja con una barra o cuerda.','Codos pegados al cuerpo; sube doblando solo los codos.','Baja lento sin soltar la tensión.'],e:['Adelantar los codos.','Balancear la espalda.']},
{id:'cable_curl1',n:'Curl a un brazo en polea',g:'brazos',q:'Polea',m:['biceps'],m2:['antebrazo'],
 al:['curl a un brazo (cable)','single arm curl (cable)','curl a una mano en polea'],
 a:{v:'s',flat:1,eq:'cabn',pul:[176,172],pr:[['m',184,40,184,186,7],['o',176,172,4]],k:[{...ST,a1:{u:178,f:178},a2:{u:178,f:178}},{a1:{u:172,f:18}}],c:['Sube doblando el codo','Baja lento'],d:[1,1.5]},
 s:['Toma el agarre de la polea baja con una mano.','Sube doblando el codo sin moverlo hacia adelante.','Baja lento y cambia de brazo al terminar.'],e:['Girar el cuerpo para subir.','Bajar de golpe.']},
{id:'rope_pushdown',n:'Jalón de tríceps con cuerda',g:'brazos',q:'Polea con cuerda',m:['triceps'],m2:[],
 al:['jalon de triceps con cuerda','triceps rope pushdown','rope pushdown','triceps pushdown (rope)'],a:AN('pushdown'),
 s:['Polea alta con cuerda y codos pegados al cuerpo.','Empuja hacia abajo y separa las puntas de la cuerda al final.','Sube lento sin despegar los codos.'],e:['Mover los codos hacia adelante.','Usar el peso del cuerpo.']},
{id:'rev_pushdown',n:'Jalón de tríceps agarre invertido',g:'brazos',q:'Polea',m:['triceps'],m2:['antebrazo'],
 al:['jalon de triceps con agarre invertido','reverse grip triceps pushdown','triceps pushdown - reverse grip','triceps pushdown reverse grip'],a:AN('pushdown'),
 s:['Toma la barra con las palmas hacia arriba.','Empuja hacia abajo con los codos pegados al cuerpo.','Sube lento.'],e:['Abrir los codos.','Doblar las muñecas.']},
{id:'wrist_ext',n:'Extensión de muñeca sentado (barra)',g:'brazos',q:'Barra',m:['antebrazo'],m2:[],
 al:['extension de muneca sentado (barra)','seated wrist extension (barbell)','wrist extension','extension de muneca'],
 a:{v:'s',flat:1,eq:'bbl',pr2:6,pr:[['r',66,148,56,7],['m',80,155,80,186,4],['m',112,155,112,186,4]],
  k:[{p:[94,140],t:28,l1:{u:94,f:180},a1:{h:[148,133],k:'d'},hw:150},{hw:62}],c:['Sube el dorso de la mano doblando solo la muñeca','Baja lento'],d:[.9,1.3]},
 s:['Siéntate con los antebrazos sobre los muslos y las palmas hacia abajo.','Sube la barra doblando solo las muñecas.','Baja lento.'],e:['Mover los antebrazos.','Usar mucho peso.']},
{id:'smith_ohp',n:'Press de hombros en máquina Smith',g:'hombros',q:'Máquina Smith',m:['hombro'],m2:['triceps'],
 al:['press de hombros (maquina smith)','seated overhead press (smith machine)','smith machine shoulder press','press militar en smith'],
 a:{v:'s',flat:1,eq:'bb',pr2:13,pr:s=>[['m',113,0,113,186,3],['m',125,0,125,186,3],TP(s,12,62,9,4),['r',76,147,46,7],['m',98,154,98,186,4]],
  k:[{p:[100,140],t:355,l1:{u:95,f:180},a1:{h:[107,84],k:'d'}},{a1:{h:[107,38],k:'d'}}],c:['Empuja la barra hacia arriba','Baja controlado hasta la barbilla'],d:[1.1,1.5]},
 s:['Siéntate con la espalda apoyada y la barra a la altura de la barbilla.','Empuja hacia arriba hasta casi estirar los brazos.','Baja controlado.'],e:['Despegar la espalda del respaldo.','Bajar muy poco.']},
{id:'lateral_cable',n:'Elevación lateral en polea',g:'hombros',q:'Polea',m:['hombro'],m2:['trapecio'],
 al:['elevacion lateral (cable)','lateral raise (cable)','cable lateral raise','elevacion lateral en polea'],
 a:{v:'f',eq:'cab1',pul:[36,174],pr:[['m',28,30,28,186,6],['o',36,174,4]],
  k:[{p:[120,100],t:0,l1:{u:177,f:180},a1:{h:[114,126],k:'d'},a2:{h:[206,96],k:'d'}},{a1:{h:[202,66],k:'d'}}],c:['Sube el brazo hacia el lado hasta el hombro','Baja lento cruzando frente al cuerpo'],d:[1.2,1.6]},
 s:['Ponte de lado a la polea baja y toma el agarre con la mano más lejana.','Sube el brazo hacia el lado hasta la altura del hombro.','Baja lento y haz las mismas repeticiones con el otro brazo.'],e:['Inclinar el cuerpo para ayudarte.','Subir el hombro hacia la oreja.']},
{id:'rear_fly',n:'Vuelos posteriores en polea',g:'hombros',q:'Polea',m:['hombro','trapecio'],m2:['espalda'],
 al:['vuelos posteriores (cable)','rear delt reverse fly (cable)','reverse fly (cable)','pajaros en polea','vuelos posteriores'],
 a:{v:'f',eq:'cab',pul:[16,64],pr:[['m',8,20,8,186,6],['m',232,20,232,186,6],['o',16,64,3.5],['o',224,64,3.5]],
  k:[{p:[120,100],t:0,l1:{u:176,f:179},a1:{h:[106,72],k:'d'}},{a1:{h:[200,60],k:'d'}}],c:['Abre los brazos hacia los lados','Vuelve lento cruzando las manos'],d:[1.1,1.5]},
 s:['Poleas a la altura del hombro; toma cada cable con la mano contraria.','Abre los brazos hacia los lados con los codos casi estirados.','Vuelve lento hasta cruzar las manos.'],e:['Usar mucho peso y tirar con la espalda baja.','Doblar mucho los codos.']},
{id:'hack',n:'Sentadilla hack (máquina)',g:'piernas',q:'Máquina',m:['cuadriceps','gluteo'],m2:['aductor'],
 al:['sentadilla hack (maquina)','hack squat (machine)','hack squat','sentadilla hack'],a:HACK,
 s:['Espalda apoyada en el respaldo y hombros bajo las almohadillas.','Pies al ancho de hombros en la plataforma.','Baja controlado hasta que los muslos queden paralelos.','Sube empujando con todo el pie, sin bloquear las rodillas.'],e:['Despegar la espalda del respaldo.','Juntar las rodillas al subir.']},
{id:'pendulum',n:'Sentadilla péndulo (máquina)',g:'piernas',q:'Máquina',m:['cuadriceps','gluteo'],m2:[],
 al:['sentadilla pendulo (maquina)','pendulum squat (machine)','pendulum squat','sentadilla pendulo'],a:HACK,
 s:['Espalda contra el respaldo y hombros bajo las almohadillas.','Baja doblando las rodillas lo más profundo que puedas con control.','Sube empujando con todo el pie.'],e:['Levantar los talones.','Rebotar abajo.']},
{id:'hyperext',n:'Hiperextensiones (extensión de espalda)',g:'espalda',q:'Banco a 45°',ty:'bw',m:['lumbar','gluteo'],m2:['femoral'],
 al:['extension de espalda (hiperextension)','back extension (hyperextension)','hyperextension','back extension','hiperextensiones','lumbares'],
 a:{v:'s',pr:[['q',125,117,45,30,11],['m',130,124,140,186,5],['k',56,148,6],['m',56,148,50,186,4]],k:[{an:[62,156],l1:{u:225,f:225},t:45,a1:{hr:[8,-14],k:'f'}},{t:160}],c:['Baja el torso doblando la cadera','Sube hasta quedar en línea recta'],d:[1.4,1.1]},
 s:['Apoya la cadera en el cojín y engancha los pies.','Baja el torso doblando la cadera con la espalda recta.','Sube apretando glúteos hasta quedar en línea recta, sin pasarte.'],e:['Arquear de más arriba.','Bajar rápido.']},
{id:'knee_raise',n:'Elevación de rodillas colgado',g:'core',q:'Barra fija',ty:'bw',m:['abdomen'],m2:['antebrazo'],
 al:['levantamiento de rodillas en barra','hanging knee raise','knee raise','elevacion de rodillas','elevacion de rodillas colgado'],
 a:{v:'s',nofloor:1,pr:[['m',60,8,190,8,3],['o',112,8,3.5]],k:[{p:[110,112],t:0,a1:{h:[112,11],k:'f'},l1:{u:182,f:182}},{t:-6,l1:{u:70,f:172}}],c:['Sube las rodillas hacia el pecho','Baja lento sin balancearte'],d:[1,1.5]},
 s:['Cuélgate de la barra con los brazos estirados.','Sube las rodillas hacia el pecho apretando el abdomen.','Baja lento sin balancearte.'],e:['Balancearte para subir.','Bajar de golpe.']},
{id:'machine_fly',n:'Aperturas en máquina',g:'pecho',q:'Máquina',m:['pecho'],m2:['hombro'],
 al:['aperturas (maquina)','chest fly (machine)','machine fly','aperturas en maquina'],a:AN('pecdeck'),
 s:['Ajusta el asiento para que los agarres queden a la altura del pecho.','Junta los brazos frente al pecho con los codos un poco flexionados.','Abre lento hasta sentir el estiramiento.'],e:['Usar impulso.','Abrir demasiado atrás.']},
{id:'stair',n:'Escaladora (máquina)',g:'cardio',q:'Máquina',ty:'c',m:['cuadriceps','gluteo'],m2:['pantorrilla','femoral'],
 al:['maquina escaladora','stair machine','stairmaster','escaladora','stair climber'],
 a:{v:'s',flat:1,pr:[['m',162,100,172,186,6],['m',140,100,166,100,5],['r',112,170,44,6],['r',80,182,44,4]],
  k:[{p:[106,98],t:6,l1:{u:132,f:186},l2:{u:182,f:182},a1:{h:[146,102],k:'d'}},{p:[106,96],l1:{u:182,f:182},l2:{u:132,f:186}}],c:['Sube los escalones a ritmo constante','Espalda recta y mirada al frente'],d:[.7,.7],hold:[0,0]},
 s:['Sube a la máquina y elige una velocidad cómoda.','Pisa cada escalón con todo el pie.','Toma las barras solo para equilibrarte.'],e:['Apoyar todo el peso en las barras.','Encorvarte.']},
{id:'boxing',n:'Boxeo',g:'cardio',q:'Saco o sombra',ty:'c',m:['hombro'],m2:['triceps','abdomen'],
 al:['boxeo','boxing','boxeo con saco','saco'],
 a:{v:'s',flat:1,seq:1,pr:[['m',182,0,182,30,2],['r',170,30,26,92]],
  k:[{p:[108,104],t:10,l1:{h:[134,182],k:'f'},l2:{h:[84,182],k:'f'},a1:{u:155,f:12},a2:{u:158,f:14}},{a1:{u:84,f:86}},{a1:{u:155,f:12}},{a2:{u:84,f:86}}],
  c:['Guardia arriba','Jab: golpe recto con la mano de adelante','Vuelve a la guardia','Recto con la mano de atrás'],d:[.3,.32,.3,.32]},
 s:['Pies separados, uno adelante, y manos cuidando la cara.','Golpea recto y vuelve rápido a la guardia.','Gira la cadera en el golpe de la mano de atrás.'],e:['Bajar las manos al golpear.','Estirar el codo de golpe hasta trabarlo.']}
);

/* Roles de los músculos por ejercicio (clasificación de entrenamiento):
   m = principales (los que hacen el trabajo), m2 = ayudan (sinergistas), m3 = estabilizan.
   Se puede usar un músculo fino («delt_ant») o una zona completa («cuadriceps»). */
const ROLES3={
 bench:{m:['pecho_med'],m2:['pecho_sup','delt_ant','triceps'],m3:['biceps','serrato','dorsal']},
 db_bench:{m:['pecho_med'],m2:['pecho_sup','delt_ant','triceps'],m3:['biceps','serrato','dorsal']},
 incline_db:{m:['pecho_sup'],m2:['pecho_med','delt_ant','triceps'],m3:['biceps','serrato']},
 incline_bar:{m:['pecho_sup'],m2:['pecho_med','delt_ant','triceps'],m3:['biceps','serrato']},
 pecdeck:{m:['pecho'],m2:['delt_ant'],m3:['biceps','serrato']},
 machine_fly:{m:['pecho'],m2:['delt_ant'],m3:['biceps','serrato']},
 cable_cross:{m:['pecho_med'],m2:['pecho_sup','delt_ant'],m3:['biceps','serrato','recto_abd']},
 dips:{m:['pecho_med','triceps'],m2:['delt_ant','pecho_sup'],m3:['dorsal','trap_inf','recto_abd']},
 pushup:{m:['pecho_med'],m2:['pecho_sup','delt_ant','triceps'],m3:['abdomen','serrato','gluteo_mayor','cuadriceps']},
 ohp:{m:['delt_ant','delt_lat'],m2:['triceps','trap_sup','pecho_sup','serrato'],m3:['abdomen','lumbar','gluteo_mayor']},
 smith_ohp:{m:['delt_ant','delt_lat'],m2:['triceps','trap_sup','pecho_sup','serrato'],m3:['abdomen']},
 db_shoulder:{m:['delt_ant','delt_lat'],m2:['triceps','trap_sup','pecho_sup','serrato'],m3:['abdomen','biceps']},
 lateral:{m:['delt_lat'],m2:['delt_ant','trap_med','trap_inf','serrato'],m3:['trap_sup','extensores']},
 lateral_cable:{m:['delt_lat'],m2:['delt_ant','trap_med','trap_inf','serrato'],m3:['trap_sup','extensores','oblicuos']},
 front_raise:{m:['delt_ant'],m2:['pecho_sup','delt_lat','serrato'],m3:['trap_sup','extensores','abdomen']},
 face_pull:{m:['delt_post'],m2:['trap_med','espalda_media','delt_lat'],m3:['biceps','braquiorradial','abdomen']},
 rear_fly:{m:['delt_post'],m2:['espalda_media','trap_med','delt_lat'],m3:['tri_larga','extensores']},
 shrug:{m:['trap_sup'],m2:['trap_med'],m3:['antebrazo','lumbar']},
 pushdown:{m:['triceps'],m2:[],m3:['dorsal','delt_post','flexores','abdomen']},
 rope_pushdown:{m:['triceps'],m2:[],m3:['dorsal','delt_post','flexores','abdomen']},
 rev_pushdown:{m:['triceps'],m2:[],m3:['extensores','dorsal','abdomen']},
 skull:{m:['triceps'],m2:[],m3:['dorsal','delt_ant','flexores']},
 overhead_ext:{m:['triceps'],m2:[],m3:['abdomen','delt_ant','trap_sup','flexores']},
 bb_curl:{m:['biceps'],m2:['braquiorradial'],m3:['delt_ant','flexores','trap_sup']},
 db_curl:{m:['biceps'],m2:['braquiorradial'],m3:['delt_ant','flexores','trap_sup']},
 cable_curl:{m:['biceps'],m2:['braquiorradial'],m3:['delt_ant','flexores']},
 cable_curl1:{m:['biceps'],m2:['braquiorradial'],m3:['delt_ant','flexores','oblicuos']},
 hammer:{m:['braquiorradial'],m2:['biceps'],m3:['delt_ant','extensores','trap_sup']},
 preacher:{m:['biceps'],m2:['braquiorradial'],m3:['flexores']},
 wrist_ext:{m:['extensores'],m2:['braquiorradial'],m3:[]},
 pullup:{m:['dorsal'],m2:['espalda_media','biceps','braquiorradial','trap_inf','delt_post'],m3:['tri_larga','abdomen']},
 pullup_w:{m:['dorsal'],m2:['espalda_media','biceps','braquiorradial','trap_inf','delt_post'],m3:['tri_larga','abdomen']},
 latpull:{m:['dorsal'],m2:['espalda_media','biceps','braquiorradial','trap_inf','delt_post'],m3:['tri_larga']},
 latpull_m:{m:['dorsal'],m2:['espalda_media','biceps','braquiorradial','trap_inf','delt_post'],m3:['tri_larga']},
 latpull_close:{m:['dorsal'],m2:['biceps','braquiorradial','espalda_media','trap_inf'],m3:['tri_larga']},
 bb_row:{m:['dorsal','espalda_media','trap_med'],m2:['delt_post','biceps','braquiorradial','trap_inf'],m3:['lumbar','femoral','gluteo_mayor','tri_larga']},
 db_row:{m:['dorsal','espalda_media'],m2:['trap_med','delt_post','biceps','braquiorradial'],m3:['abdomen','tri_larga','lumbar']},
 cable_row:{m:['espalda_media','dorsal','trap_med'],m2:['delt_post','biceps','braquiorradial','trap_inf'],m3:['lumbar','abdomen','tri_larga']},
 cs_row:{m:['espalda_media','dorsal','trap_med'],m2:['delt_post','biceps','braquiorradial','trap_inf'],m3:['tri_larga']},
 tbar_cs:{m:['espalda_media','dorsal','trap_med'],m2:['delt_post','biceps','braquiorradial','trap_inf'],m3:['tri_larga']},
 iso_low_row:{m:['dorsal','espalda_media'],m2:['trap_med','delt_post','biceps','braquiorradial'],m3:['abdomen']},
 iso_row:{m:['espalda_media','trap_med','dorsal'],m2:['delt_post','biceps','braquiorradial'],m3:['abdomen']},
 deadlift:{m:['gluteo_mayor','femoral','lumbar'],m2:['cuadriceps','aductores','soleo'],m3:['trapecio','dorsal','espalda_media','antebrazo','abdomen']},
 rdl:{m:['femoral','gluteo_mayor'],m2:['aductores'],m3:['lumbar','trapecio','antebrazo','abdomen']},
 squat:{m:['cuadriceps','gluteo_mayor'],m2:['aductores','soleo'],m3:['femoral','gemelos','lumbar','abdomen']},
 legpress:{m:['cuadriceps','gluteo_mayor'],m2:['aductores','soleo'],m3:['femoral','gemelos']},
 hack:{m:['cuadriceps','gluteo_mayor'],m2:['aductores','soleo'],m3:['femoral']},
 pendulum:{m:['cuadriceps','gluteo_mayor'],m2:['aductores'],m3:['femoral']},
 lunge:{m:['cuadriceps','gluteo_mayor'],m2:['aductores','soleo'],m3:['femoral','gluteo_medio','abdomen','lumbar','antebrazo','trapecio']},
 bulgarian:{m:['cuadriceps','gluteo_mayor'],m2:['aductores','soleo'],m3:['femoral','gluteo_medio','abdomen','antebrazo']},
 legext:{m:['cuadriceps'],m2:[],m3:[]},
 legcurl:{m:['femoral'],m2:['gemelos'],m3:['tibial']},
 hipthrust:{m:['gluteo_mayor'],m2:['femoral','aductores','cuadriceps'],m3:['abdomen','lumbar','gluteo_medio']},
 glute_kick:{m:['gluteo_mayor'],m2:['femoral'],m3:['abdomen','lumbar','gluteo_medio']},
 hyperext:{m:['lumbar','gluteo_mayor'],m2:['femoral'],m3:[]},
 adductor:{m:['aductores'],m2:[],m3:[]},
 abductor:{m:['gluteo_medio','tfl'],m2:['gluteo_mayor'],m3:[]},
 calf:{m:['gemelos'],m2:['soleo'],m3:['antebrazo','abdomen']},
 crunch:{m:['recto_abd'],m2:['oblicuos'],m3:[]},
 plank:{m:['abdomen'],m2:[],m3:['hombro','gluteo_mayor','cuadriceps','serrato']},
 leg_raise:{m:['recto_abd'],m2:['recto_fem','tfl','oblicuos','aductores'],m3:['antebrazo','dorsal']},
 knee_raise:{m:['recto_abd'],m2:['recto_fem','oblicuos'],m3:['antebrazo','dorsal']},
 bike:{m:['cuadriceps'],m2:['gluteo_mayor','femoral','gemelos','soleo'],m3:['abdomen']},
 run:{m:['cuadriceps','gemelos','soleo'],m2:['gluteo_mayor','femoral'],m3:['abdomen','gluteo_medio']},
 stair:{m:['cuadriceps','gluteo_mayor'],m2:['gemelos','soleo','femoral'],m3:['abdomen','gluteo_medio']},
 boxing:{m:['delt_ant'],m2:['triceps','pecho_sup','serrato','oblicuos'],m3:['abdomen','gemelos']}};
for(const e of EX)if(ROLES3[e.id])e.r3=ROLES3[e.id];
