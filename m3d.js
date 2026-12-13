/* LightW · modelo 3D de ejercicios.
   Un cuerpo esculpido de una sola pieza (body.js) que se dobla con 13 huesos siguiendo la pose del
   motor 2D (rig.js). Sirve para la vista de lado y la de frente. Maniquí sin rostro; los músculos
   se pintan por rol: coral = principales, rosado = ayudan, violeta = estabilizan.
   Ejes: X = adelante, Y = arriba, Z = lado derecho (+) e izquierdo (−). 1 unidad ≈ 1 cm. */
import * as THREE from './three.module.min.js';

const FLOOR=186,OF=[3,-2],ZA=new THREE.Vector3(0,0,1),YA=new THREE.Vector3(0,1,0),XA=new THREE.Vector3(1,0,0);
const HIP=9.5,SHO=18,LEN={th:42,sh:40,ua:29,fa:27};
// Ubicación por ejercicio (lo que el dibujo de lado no muestra):
// st = mitad del ancho de pies · to = punta del pie hacia afuera (rad) · gr = mitad del agarre · fl = codos hacia afuera
// ho = ajuste de manos (adelante, arriba) · ep = codos hacia (adelante, arriba, afuera) · back = piernas dobladas hacia atrás (vista de frente)
// mz = separación de los fierros de una máquina · pz = ajustes por pieza de la máquina
const PLACE={
  bench:{st:27,to:.3,gr:34,fl:1.1},db_bench:{st:27,to:.3,gr:24,fl:.9},incline_db:{st:25,to:.3,gr:24,fl:.9},incline_bar:{st:25,to:.3,gr:32,fl:1},
  dips:{st:6,gr:24,fl:.15,mz:24},pushup:{st:7,to:0,gr:22,fl:.5,th:.45,ph:1.3},ohp:{st:13,to:.15,gr:25,fl:.35},front_raise:{st:12,gr:20,fl:.1},
  face_pull:{st:14,gr:10,fl:1.4},pushdown:{st:13,gr:11,fl:.05},skull:{st:25,to:.3,gr:14,fl:.15},overhead_ext:{st:13,gr:3,fl:.45},
  bb_curl:{st:12,gr:21,fl:0},db_curl:{st:12,gr:22,fl:0},hammer:{st:12,gr:22,fl:0},preacher:{st:14,gr:15,fl:.15},
  bb_row:{st:14,to:.15,gr:25,fl:.3},db_row:{st:12,gr:20,fl:.15,th:.55,ph:1.15},cable_row:{st:12,gr:8,fl:.1},
  deadlift:{st:13,to:.14,gr:24,fl:.1},squat:{st:20,to:.38,gr:39,fl:.7,ho:[-1,3],ep:[-.8,-1,.3]},legpress:{st:14,to:.3,gr:30,fl:.2},
  rdl:{st:12,gr:22,fl:.1},lunge:{st:10.5,to:.06,gr:26,fl:.1},bulgarian:{st:10,to:.06,gr:26,fl:.1},legext:{st:9,to:0,gr:24,fl:.1},
  legcurl:{st:9,to:0,gr:20,fl:.4,th:.5,ph:1.1},hipthrust:{st:16,to:.25,gr:27,fl:.3},calf:{st:10,to:.1,gr:26,fl:.1},glute_kick:{st:10,gr:18,fl:.2},
  crunch:{st:12,gr:9,fl:1.3,th:.6,ph:1.05},plank:{st:8,to:0,gr:15,fl:.05,th:.45,ph:1.3},leg_raise:{st:8,gr:26,fl:.3,pz:{0:{z:[-56,56]},1:{len:120}}},
  bike:{st:11,to:0,gr:22,fl:.2},run:{st:10,to:.05,gr:21,fl:.1,pz:{0:{d:50},1:{z:[-26,26]},2:{z:[-26,26]}}},
  cs_row:{st:12,gr:21,fl:.35},tbar_cs:{st:12,gr:10,fl:.25},iso_low_row:{st:12,gr:14,fl:.15},iso_row:{st:12,gr:16,fl:.4},
  cable_curl:{st:12,gr:14,fl:0},cable_curl1:{st:12,gr:22,fl:0},rope_pushdown:{st:13,gr:7,fl:.05},rev_pushdown:{st:13,gr:12,fl:.05},
  wrist_ext:{st:12,gr:16,fl:.2},smith_ohp:{st:14,gr:27,fl:.35,pz:{0:{z:[-60,60]},1:{z:[-60,60]}}},hack:{st:14,to:.25,gr:22,fl:.3},
  pendulum:{st:13,to:.2,gr:22,fl:.3},hyperext:{st:9,gr:6,fl:.6},knee_raise:{st:8,gr:24,fl:.2,pz:{0:{z:[-56,56]},1:{len:120}}},
  stair:{st:11,to:.05,gr:26,fl:.2,pz:{0:{z:[-26,26]},1:{z:[-26,26]},2:{d:50},3:{d:50}}},boxing:{st:16,to:.2,gr:14,fl:.35,pz:{1:{cyl:16}}},
  calf_:{},cs:{},
  // vista de frente
  pullup:{back:1,reach:.15,pz:{0:{d:2},1:{d:2},2:{d:2}}},pullup_w:{back:1,reach:.15,pz:{0:{d:2},1:{d:2},2:{d:2}}},
  latpull:{pz:{2:{d:12},3:{d:30,len:16},4:{d:30,len:16}}},latpull_m:{pz:{2:{d:12},3:{d:30,len:16},4:{d:30,len:16}}},latpull_close:{pz:{2:{d:12},3:{d:30,len:16},4:{d:30,len:16}}},
  adductor:{pz:{2:{d:30,len:12},3:{d:30,len:12}}},abductor:{th:Math.PI/2-.55,pz:{2:{d:30,len:12},3:{d:30,len:12}}},pecdeck:{},machine_fly:{},db_shoulder:{pz:{2:{d:12}}},
  cable_cross:{pd:-6,pz:{0:{d:-6},1:{d:-6},2:{d:-6},3:{d:-6}}},rear_fly:{pd:40,pz:{0:{d:40},1:{d:40},2:{d:40},3:{d:40}}},lateral_cable:{pd:-6,pz:{0:{d:-6},1:{d:-6}}},lateral:{},shrug:{}};
const DEF={st:11.5,to:.1,gr:24,fl:.25};
const FRONT=new Set(['pecho','abdomen','cuadriceps','biceps','hombro','aductor','serrato','tibial']),BACK=new Set(['espalda','lumbar','gluteo','femoral','trapecio','triceps','pantorrilla']);
// músculos finos del cuerpo esculpido (mismo orden que body/spec.py) y la zona de cada uno
const MUSCLES=['','pecho_sup','pecho_med','serrato','recto_abd','oblicuos','dorsal','espalda_media','trap_sup','trap_med','trap_inf','lumbar','gluteo_mayor','gluteo_medio','tfl',
  'delt_ant','delt_lat','delt_post','biceps','braquial','tri_larga','tri_lat','braquiorradial','flexores','extensores','recto_fem','vasto_ext','vasto_int','aductores',
  'isquio_lat','isquio_med','gemelos','soleo','tibial'];
export const GROUP={pecho_sup:'pecho',pecho_med:'pecho',serrato:'serrato',recto_abd:'abdomen',oblicuos:'abdomen',dorsal:'espalda',espalda_media:'espalda',trap_sup:'trapecio',
  trap_med:'trapecio',trap_inf:'trapecio',lumbar:'lumbar',gluteo_mayor:'gluteo',gluteo_medio:'abductor',tfl:'abductor',delt_ant:'hombro',delt_lat:'hombro',delt_post:'hombro',
  biceps:'biceps',braquial:'biceps',tri_larga:'triceps',tri_lat:'triceps',braquiorradial:'antebrazo',flexores:'antebrazo',extensores:'antebrazo',recto_fem:'cuadriceps',
  vasto_ext:'cuadriceps',vasto_int:'cuadriceps',aductores:'aductor',isquio_lat:'femoral',isquio_med:'femoral',gemelos:'pantorrilla',soleo:'pantorrilla',tibial:'tibial'};
const ids=keys=>{const o=new Set();for(const k of keys||[])MUSCLES.forEach((m,i)=>{if(i&&(m===k||GROUP[m]===k))o.add(i)});return o};
const zone=k=>GROUP[k]||k;
// Pose de reposo del cuerpo esculpido (igual que body/spec.py)
const ARM=35*Math.PI/180,REST={pel:[0,86,0],mid:[0,110,0],nk:[0,140,0]};
for(const s of[1,-1]){const sh=[0,134,18*s],d=[0,-Math.cos(ARM),Math.sin(ARM)*s];REST['sh'+s]=sh;REST['el'+s]=sh.map((v,i)=>v+29*d[i]);REST['ha'+s]=sh.map((v,i)=>v+56*d[i]);
  REST['hip'+s]=[0,86,9.5*s];REST['kn'+s]=[0,44,10.5*s];REST['an'+s]=[0,4,11.5*s]}
const SHOE=[[-6.5,3.6,3.6,3.4],[-4.5,5.4,4.0,4.2],[0,6.0,4.0,4.5],[5,4.6,4.0,4.8],[10,3.4,3.9,4.8],[14,2.7,3.6,4.4],[17,2.0,2.8,3.4]];
const SOLE=[[-6.8,.8,.8,3.7],[-4,.8,.8,4.5],[5,.8,.8,5.1],[12,.8,.8,5.0],[17.2,.8,.8,3.8]];

const sp=(x,p)=>Math.sign(x)*Math.pow(Math.abs(x),p);
const crm=(p0,p1,p2,p3,t)=>{const t2=t*t,t3=t2*t;return .5*(2*p1+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t2+(-p0+3*p1-3*p2+p3)*t3)};
function rings(st,step){const R=[];
  for(let i=0;i<st.length-1;i++){const a=st[i],b=st[i+1],p=st[i-1]||a,q=st[i+2]||b,n=Math.max(1,Math.round((b[0]-a[0])/step));
    for(let k=0;k<n;k++){const t=k/n;R.push([a[0]+(b[0]-a[0])*t,crm(p[1],a[1],b[1],q[1],t),crm(p[2],a[2],b[2],q[2],t),crm(p[3],a[3],b[3],q[3],t)])}}
  R.push(st[st.length-1].slice());
  const cap=(r,dir)=>{const m=Math.min(r[1],r[2],r[3])*.8,c=[];for(let k=1;k<=4;k++){const f=k/5*Math.PI/2;c.push([r[0]+dir*m*Math.sin(f),r[1]*Math.cos(f),r[2]*Math.cos(f),r[3]*Math.cos(f)])}return{c,pole:r[0]+dir*m}};
  const c0=cap(R[0],-1),c1=cap(R[R.length-1],1);return{R:[...c0.c.reverse(),...R,...c1.c],p0:c0.pole,p1:c1.pole}}
function tube(st,n=28,pw=.8,step=1.1){const{R,p0,p1}=rings(st,step),pos=[],idx=[];
  for(const[y,ra,rp,rl]of R)for(let j=0;j<n;j++){const a=j/n*Math.PI*2,c=Math.cos(a),s=Math.sin(a);pos.push(sp(s,pw)*rl,y,sp(c,pw)*(c>=0?ra:rp))}
  pos.push(0,p0,0,0,p1,0);const nR=R.length;
  for(let i=0;i<nR-1;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n,c=a+n,d=b+n;idx.push(a,b,c,b,d,c)}
  const P0=nR*n,P1=P0+1,o=(nR-1)*n;for(let j=0;j<n;j++){idx.push(P0,(j+1)%n,j);idx.push(P1,o+j,o+(j+1)%n)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g}
function ik(a,c,l1,l2,pole){const d=new THREE.Vector3().subVectors(c,a),D=d.length()||1e-3;d.divideScalar(D);
  if(D>=l1+l2-1e-3)return a.clone().addScaledVector(d,D*l1/(l1+l2));
  const x=(l1*l1-l2*l2+D*D)/(2*D),h=Math.sqrt(Math.max(0,l1*l1-x*x));
  const p=pole.clone().addScaledVector(d,-pole.dot(d));if(p.lengthSq()<1e-8)p.set(0,-1,0).addScaledVector(d,-d.y);p.normalize();
  return a.clone().addScaledVector(d,x).addScaledVector(p,h)}
const bend2=(a,m,c)=>{const ux=c[0]-a[0],uy=a[1]-c[1],L=Math.hypot(ux,uy)||1,nx=ux/L,ny=uy/L,mx=m[0]-a[0],my=a[1]-m[1],d=mx*nx+my*ny;return[mx-nx*d,my-ny*d]};
const T1=new THREE.Vector3(),T2=new THREE.Vector3(),T3=new THREE.Vector3();
function limbM(m,a,b,len,fb){const y=T1.subVectors(b,a),d=y.length()||1e-3;y.divideScalar(d);const an=T2.crossVectors(ZA,y);
  const l=an.length();if(l<.3&&fb){T3.copy(fb).addScaledVector(y,-fb.dot(y));if(T3.lengthSq()>1e-6){T3.normalize();an.multiplyScalar(1/(l||1)).lerp(T3,1-l/.3)}}
  if(an.lengthSq()<1e-8)an.set(1,0,0);an.normalize();const x=T3.crossVectors(y,an);return m.makeBasis(x,y.multiplyScalar(d/len),an).setPosition(a)}
const trunkM=(m,o,u,f)=>m.makeBasis(new THREE.Vector3().crossVectors(u,f),u,f).setPosition(o);
const footM=(m,an,fd)=>{const up=YA.clone().addScaledVector(fd,-fd.y);if(up.lengthSq()<1e-6)up.set(1,0,0);up.normalize();return m.makeBasis(new THREE.Vector3().crossVectors(fd,up),fd,up).setPosition(an)};
// coloca una pieza alargada (cilindro de altura 1 sobre Y, o caja de largo 1 sobre X) entre a y b
function span(m,a,b,r,box){const d=T1.subVectors(b,a),L=d.length()||1e-3;m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(box?XA:YA,d.divideScalar(L));if(box)m.scale.set(L,r[0],r[1]);else m.scale.set(r,L,r)}

async function loadBody(url){
  let buf;if(/\.js$/.test(url)){const t=atob((await import(url)).default),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);buf=u.buffer}
  else buf=await(await fetch(url)).arrayBuffer();const dv=new DataView(buf);
  if(String.fromCharCode(...new Uint8Array(buf,0,4))!=='LWB1')throw new Error('cuerpo no válido');
  const n=dv.getUint32(4,true),m=dv.getUint32(8,true),lo=[0,1,2].map(i=>dv.getFloat32(12+4*i,true)),hi=[0,1,2].map(i=>dv.getFloat32(24+4*i,true));
  let o=36;const take=(T,len)=>{const a=new T(buf.slice(o,o+len*T.BYTES_PER_ELEMENT));o+=len*T.BYTES_PER_ELEMENT;return a};
  const q=take(Uint16Array,n*3),pos=new Float32Array(n*3);for(let i=0;i<n*3;i++){const k=i%3;pos[i]=lo[k]+q[i]/65535*(hi[k]-lo[k])}
  return{n,pos,bi:take(Uint8Array,n*4),bw:take(Uint8Array,n*4),mi:take(Uint8Array,n*2),mw:take(Uint8Array,n*2),ao:take(Uint8Array,n),idx:take(n<65536?Uint16Array:Uint32Array,m*3)}}
let BODYP=null;// el cuerpo se carga una sola vez aunque haya varios visores

export function make3D(cv,opt={}){
  const skAt=opt.skAt||globalThis.skAt,s0Of=opt.s0Of||globalThis.s0Of,bodyUrl=opt.bodyUrl||new URL('./body.js',import.meta.url).href;
  const R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});
  R.setPixelRatio(Math.min(devicePixelRatio||1,opt.maxDpr||3));R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
  R.outputColorSpace=THREE.SRGBColorSpace;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.02;
  const S=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,1,4000);
  S.add(new THREE.HemisphereLight(0xfff2f8,0x2a1934,1.0));
  const sun=new THREE.DirectionalLight(0xffffff,2.4);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-180,right:180,top:180,bottom:-180,near:10,far:1200});sun.shadow.bias=-.0003;sun.shadow.normalBias=.5;S.add(sun,sun.target);
  const rim=new THREE.DirectionalLight(0xff8f9b,.85);S.add(rim);const fil=new THREE.DirectionalLight(0xa78bfa,.7);S.add(fil);
  const fc=document.createElement('canvas');fc.width=fc.height=256;
  {const g=fc.getContext('2d'),gr=g.createRadialGradient(128,128,6,128,128,128);gr.addColorStop(0,'rgba(84,60,104,1)');gr.addColorStop(.42,'rgba(62,43,79,.96)');gr.addColorStop(.78,'rgba(42,28,55,.5)');gr.addColorStop(1,'rgba(30,20,40,0)');g.fillStyle=gr;g.fillRect(0,0,256,256)}
  const ftx=new THREE.CanvasTexture(fc);ftx.colorSpace=THREE.SRGBColorSpace;
  const floor=new THREE.Mesh(new THREE.CircleGeometry(260,72),new THREE.MeshStandardMaterial({map:ftx,transparent:true,depthWrite:false,roughness:.95}));
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;floor.renderOrder=-1;S.add(floor);
  const M=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.55,metalness:0},o||{}));
  const MAT={skin:new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.5,clearcoat:.25,clearcoatRoughness:.5}),
    shoe:M(0xf4f1f8,{roughness:.45}),sole:M(0xff5a6a,{roughness:.5}),steel:M(0xe9e7ef,{metalness:.5,roughness:.26}),iron:M(0x2a2630,{roughness:.55,metalness:.25}),
    plate:M(0x7c3aed,{roughness:.5}),pad:M(0x4a3a5e,{roughness:.72}),frame:M(0x8d84a0,{metalness:.35,roughness:.4}),cable:M(0x1b1720,{roughness:.6}),bag:M(0x2f2838,{roughness:.8})};
  const CYL=new THREE.CylinderGeometry(1,1,1,32),CYL12=new THREE.CylinderGeometry(1,1,1,12),HEX=new THREE.CylinderGeometry(1,1,1,6),BOX=new THREE.BoxGeometry(1,1,1),TOR=new THREE.TorusGeometry(1,.12,10,40);
  // cajas con bordes redondeados para las almohadillas (se ven menos «de cartón»)
  const RBOX=(()=>{const g=new THREE.BoxGeometry(1,1,1,6,6,6),p=g.attributes.position,v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const s=v.clone().multiplyScalar(2),k=.18;
    for(const c of['x','y','z'])s[c]=Math.sign(s[c])*Math.min(Math.abs(s[c]),1-k);const d=v.clone().multiplyScalar(2).sub(s);if(d.length()>1e-6)d.setLength(k);v.copy(s.add(d).multiplyScalar(.5));p.setXYZ(i,v.x,v.y,v.z)}g.computeVertexNormals();return g})();
  const fig=new THREE.Group();fig.visible=false;S.add(fig);let gear=new THREE.Group();S.add(gear);let props=new THREE.Group();S.add(props);
  const add=(g,m,par)=>{const x=new THREE.Mesh(g,m);x.castShadow=x.receiveShadow=true;par.add(x);return x};
  const bones=[];for(let i=0;i<13;i++){const b=new THREE.Bone();b.matrixAutoUpdate=false;fig.add(b);bones.push(b)}
  const BI=(side,k)=>(side>0?3:8)+k,V3=a=>new THREE.Vector3(...a),restM=[];
  {restM[0]=trunkM(new THREE.Matrix4(),V3(REST.pel),YA,XA);restM[1]=trunkM(new THREE.Matrix4(),V3(REST.mid),YA,XA);restM[2]=trunkM(new THREE.Matrix4(),V3(REST.nk),YA,XA);
   for(const s of[1,-1]){restM[BI(s,0)]=limbM(new THREE.Matrix4(),V3(REST['hip'+s]),V3(REST['kn'+s]),LEN.th);restM[BI(s,1)]=limbM(new THREE.Matrix4(),V3(REST['kn'+s]),V3(REST['an'+s]),LEN.sh);
     restM[BI(s,2)]=footM(new THREE.Matrix4(),V3(REST['an'+s]),XA.clone());restM[BI(s,3)]=limbM(new THREE.Matrix4(),V3(REST['sh'+s]),V3(REST['el'+s]),LEN.ua);restM[BI(s,4)]=limbM(new THREE.Matrix4(),V3(REST['el'+s]),V3(REST['ha'+s]),LEN.fa)}}
  const skeleton=new THREE.Skeleton(bones,restM.map(m=>m.clone().invert()));
  let body=null,BODY=null;
  const shoeG=tube(SHOE),soleG=tube(SOLE);soleG.translate(0,0,-3.4);
  const FT={};for(const s of[1,-1]){const g=new THREE.Group();g.matrixAutoUpdate=false;fig.add(g);add(shoeG,MAT.shoe,g);add(soleG,MAT.sole,g);FT[s]=g}
  (BODYP||(BODYP=loadBody(bodyUrl))).then(B=>{BODY=B;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(B.pos,3));g.setIndex(new THREE.BufferAttribute(B.idx,1));g.computeVertexNormals();
    g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(Uint16Array.from(B.bi),4));g.setAttribute('skinWeight',new THREE.BufferAttribute(B.bw,4,true));
    g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(B.n*3),3));
    body=new THREE.SkinnedMesh(g,MAT.skin);body.castShadow=body.receiveShadow=true;body.frustumCulled=false;fig.add(body);body.bind(skeleton,new THREE.Matrix4());fig.visible=true;
    if(EX)paint(EX);if(A){scan();dist=goal=need();place()}if(opt.onReady)opt.onReady()}).catch(e=>{console.error(e);if(opt.onReady)opt.onReady(e)});

  const HA={},EL={};let EXID='',A=null,EX=null,PL=DEF,front=false,fIK=false,cx=120,grE=24,th=.6,ph=1.2,th0=.6,ph0=1.2,dist=420,goal=420,bb=null,dbs=[],cables=[],latbar=null,PTS=[],dyn=null;
  const target=new THREE.Vector3(0,90,0);
  // dibujo 2D → 3D. De lado: x adelante. De frente: x del dibujo = costado (z), profundidad aparte.
  const v=(p,z,far)=>new THREE.Vector3((far?p[0]-OF[0]:p[0])-cx,FLOOR-(far?p[1]-OF[1]:p[1]),z);
  const vf=(p,dep=0)=>new THREE.Vector3(dep,FLOOR-p[1],-(p[0]-cx));
  function poseSide(sk){
    const{pel,mid,nk,hd,u1,u2,f1,f2}=sk;
    const U1=new THREE.Vector3(u1[0],-u1[1],0),U2=new THREE.Vector3(u2[0],-u2[1],0),F1=new THREE.Vector3(f1[0],-f1[1],0),F2=new THREE.Vector3(f2[0],-f2[1],0);
    trunkM(bones[0].matrix,v(pel,0),U1,F1);trunkM(bones[1].matrix,v(mid,0),U2,F2);
    const N=v(nk,0),hu=v(hd,0).sub(N).normalize(),hf=F2.clone().addScaledVector(hu,-F2.dot(hu)).normalize();trunkM(bones[2].matrix,N,hu,hf);
    const cT=Math.cos(PL.to),sT=Math.sin(PL.to);
    for(const side of[1,-1]){const far=side<0,Lg=far?sk.l2:sk.l1,Ar=far?sk.a2:sk.a1;
      const hip=v(Lg[0],side*HIP,far),an=v(Lg[2],side*PL.st,far),[px,py]=bend2(Lg[0],Lg[1],Lg[2]),pn=Math.hypot(px,py);
      const kn=ik(hip,an,LEN.th,LEN.sh,pn>.5?new THREE.Vector3(px*cT,py,side*px*sT):new THREE.Vector3(cT,.2,side*sT));
      limbM(bones[BI(side,0)].matrix,hip,kn,LEN.th,F1);limbM(bones[BI(side,1)].matrix,kn,an,LEN.sh,F1);
      const dx=Lg[3][0]-Lg[2][0],dy=Lg[2][1]-Lg[3][1];footM(bones[BI(side,2)].matrix,an,new THREE.Vector3(dx*cT,dy,side*dx*sT).normalize());
      const sh=v(Ar[0],side*SHO,far),ha=v(Ar[2],side*grE,far),[qx,qy]=bend2(Ar[0],Ar[1],Ar[2]),qn=Math.hypot(qx,qy);
      if(PL.ho)ha.addScaledVector(F2,PL.ho[0]).addScaledVector(U2,PL.ho[1]);
      const pole=PL.ep?F2.clone().multiplyScalar(PL.ep[0]).addScaledVector(U2,PL.ep[1]).addScaledVector(ZA,side*PL.ep[2]):qn>.5?new THREE.Vector3(qx,qy,side*PL.fl*qn):new THREE.Vector3(-.3,-1,side*PL.fl);
      const el=ik(sh,ha,LEN.ua,LEN.fa,pole);HA[side]=ha;EL[side]=el;
      limbM(bones[BI(side,3)].matrix,sh,el,LEN.ua,F2);limbM(bones[BI(side,4)].matrix,el,ha,LEN.fa,F2)}
    return F2}
  function poseFront(sk){
    const{pel,mid,nk,hd,u}=sk,U=new THREE.Vector3(0,-u[1],-u[0]).normalize(),F=XA.clone();
    trunkM(bones[0].matrix,vf(pel),U,F);trunkM(bones[1].matrix,vf(mid),U,F);
    const N=vf(nk),hu=vf(hd).sub(N).normalize();trunkM(bones[2].matrix,N,hu,F.clone().addScaledVector(hu,-F.dot(hu)).normalize());
    const cT=Math.cos(PL.to),sT=Math.sin(PL.to),dd=(a,b,L)=>Math.sqrt(Math.max(0,L*L-((b[0]-a[0])**2+(b[1]-a[1])**2)));
    for(const[Lg,Ar]of[[sk.l1,sk.a1],[sk.l2,sk.a2]]){const side=Ar[0][0]>cx?-1:1;
      // piernas: lo que el dibujo acorta va hacia adelante (o atrás, si cuelgan dobladas)
      const hip=vf(Lg[0]),zs=side*HIP-hip.z;hip.z+=zs;const kd=dd(Lg[0],Lg[1],LEN.th),sd=dd(Lg[1],Lg[2],LEN.sh);
      const kn=vf(Lg[1],kd);kn.z+=zs;const an=vf(Lg[2],kd+(PL.back?-sd:sd));an.z+=zs;
      limbM(bones[BI(side,0)].matrix,hip,kn,LEN.th,F);limbM(bones[BI(side,1)].matrix,kn,an,LEN.sh,F);
      const sd3=T3.subVectors(an,kn).normalize().clone(),fd=F.clone().addScaledVector(sd3,-F.dot(sd3)).normalize();fd.set(fd.x*cT,fd.y,fd.x*side*sT+fd.z).normalize();
      footM(bones[BI(side,2)].matrix,an,fd);
      // brazos
      const sh=vf(Ar[0]),zz=side*SHO-sh.z;sh.z+=zz;let el,ha;
      if(fIK){// el dibujo dobló el codo para llegar: en 3D la mano va hacia adelante y el codo casi estirado
        ha=vf(Ar[2]);ha.z+=zz;const d2=Math.hypot(ha.y-sh.y,ha.z-sh.z),Rr=(LEN.ua+LEN.fa)*.93;ha.x=Math.sqrt(Math.max(0,Rr*Rr-d2*d2))*(PL.reach??1);
        el=ik(sh,ha,LEN.ua,LEN.fa,new THREE.Vector3(-.5,-.7,side*.7))}
      else{const ed=dd(Ar[0],Ar[1],LEN.ua),hd2=dd(Ar[1],Ar[2],LEN.fa);el=vf(Ar[1],ed);el.z+=zz;ha=vf(Ar[2],ed+hd2);ha.z+=zz}
      HA[side]=ha;EL[side]=el;limbM(bones[BI(side,3)].matrix,sh,el,LEN.ua,F);limbM(bones[BI(side,4)].matrix,el,ha,LEN.fa,F)}
    return F}
  function pose(sk){const F=front?poseFront(sk):poseSide(sk);
    for(const s of[1,-1]){FT[s].matrix.copy(bones[BI(s,2)].matrix);FT[s].matrixWorldNeedsUpdate=true}
    for(const b of bones)b.matrixWorldNeedsUpdate=true;
    // pesas y cables siguen a las manos
    if(bb){bb.position.copy(HA[1]).lerp(HA[-1],.5);bb.position.z=front?bb.position.z:0;
      if(front){const d=T1.subVectors(HA[1],HA[-1]);bb.quaternion.setFromUnitVectors(ZA,d.normalize())}}
    if(dbs.length){const e=A.eq;for(const side of[1,-1]){const g=dbs[side>0?0:1],ha=HA[side],f=T1.subVectors(ha,EL[side]).normalize();g.visible=true;g.position.copy(ha);let ax;
      if(e==='dbv'){g.position.copy(HA[1]).lerp(HA[-1],.5);ax=T2.copy(f);g.visible=side>0}
      else if(e==='dbs')ax=T2.crossVectors(f,ZA);
      else if(front&&e==='db')ax=T2.copy(XA).addScaledVector(f,-f.x);
      else ax=T2.copy(ZA);
      if(ax.lengthSq()<1e-6)ax.copy(XA);g.quaternion.setFromUnitVectors(YA,ax.normalize());if(e==='db1'&&side<0)g.visible=false}}
    for(const c of cables)span(c.m,c.from(),c.to(),c.r);
    if(latbar){const a=HA[1].clone(),b=HA[-1].clone(),mid=a.clone().lerp(b,.5),d=T2.subVectors(a,b).normalize();span(latbar.bar,a.clone().addScaledVector(d,16),b.clone().addScaledVector(d,-16),1.4);
      span(latbar.cab,mid,latbar.top,.5)}
    if(dyn)dyn(sk);
    return F}
  // coral = principales, rosado = ayudan, violeta = estabilizan
  const CB=new THREE.Color(0xc9c1d3),CH=new THREE.Color(0xff5a6a),CW=new THREE.Color(0xffa0ab),CE=new THREE.Color(0xb39dff);
  function paint(ex){EX=ex;if(!body)return;const r=ex.r3||ex,H=ids(r.m),W=ids(r.m2),E=ids(r.m3);
    const c=body.geometry.attributes.color.array,{mi,mw,ao,n}=BODY,mix=(a,b,t)=>a+(b-a)*t;
    for(let i=0;i<n;i++){let h=0,w=0,e=0;for(let k=0;k<2;k++){const id=mi[2*i+k],x=mw[2*i+k]/255;if(!id)continue;if(H.has(id))h=Math.max(h,x);else if(W.has(id))w=Math.max(w,x);else if(E.has(id))e=Math.max(e,x)}
      let rr=mix(CB.r,CE.r,e),g=mix(CB.g,CE.g,e),b=mix(CB.b,CE.b,e);rr=mix(rr,CW.r,w);g=mix(g,CW.g,w);b=mix(b,CW.b,w);rr=mix(rr,CH.r,h);g=mix(g,CH.g,h);b=mix(b,CH.b,h);
      const o=.18+.82*ao[i]/255;c[3*i]=rr*o;c[3*i+1]=g*o;c[3*i+2]=b*o}
    body.geometry.attributes.color.needsUpdate=true}
  // ---- máquinas, bancas y cables a partir de las piezas del dibujo ----
  function propList(L,sk){if(!L)return[];if(typeof L==='function')L=L(sk,s0Of(A));return L||[]}
  function placeProp(list,p,i,o){// o = {z:[...], d, len, cyl}
    const t=p[0],P=(x,y,z=0,dep)=>front?vf([x,y],dep??0).setZ(-(x-cx)):v([x,y],z),meshes=[];
    const mk=(g,m)=>{const x=add(g,m,props);meshes.push(x);return x};
    if(t==='r'){const w=p[3],h=p[4];
      if(o.cyl){const m=mk(CYL,MAT.bag);m.position.copy(P(p[1]+w/2,p[2]+h/2));m.scale.set(o.cyl,h,o.cyl);return meshes}
      if(front){const back=h>w*1.3,dep=o.d??(back?8:40),dx=back?-14:12,m=mk(RBOX,MAT.pad);m.position.copy(vf([p[1]+w/2,p[2]+h/2],dx));m.scale.set(dep,h,w);return meshes}
      const m=mk(RBOX,MAT.pad);m.position.copy(P(p[1]+w/2,p[2]+h/2));m.scale.set(w,h,o.d??(h<=4&&p[2]+h>=178?60:28));return meshes}
    if(t==='q'||t==='pl'){let a,b;if(t==='q'){const d=[Math.sin(p[3]*Math.PI/180),-Math.cos(p[3]*Math.PI/180)],hh=p[4]/2;a=[p[1]-d[0]*hh,p[2]-d[1]*hh];b=[p[1]+d[0]*hh,p[2]+d[1]*hh]}else{a=[p[1],p[2]];b=[p[3],p[4]]}
      if(front&&t==='pl')return meshes;// las almohadillas del pec deck van pegadas a los antebrazos
      const m=mk(RBOX,MAT.pad);span(m,P(...a),P(...b),[p[5],o.d??28],true);return meshes}
    if(t==='m'||t==='c'){const a=[p[1],p[2]],b=[p[3],p[4]],L=Math.hypot(b[0]-a[0],b[1]-a[1]),floorLeg=Math.max(a[1],b[1])>=180&&L<75;
      if(front){const vert=Math.abs(b[0]-a[0])<Math.abs(b[1]-a[1]),dep=o.d??(EXID.startsWith('pullup')?-4:-22);const m=mk(CYL12,t==='c'?MAT.cable:MAT.frame);span(m,vf(a,dep),vf(b,dep),t==='c'?.5:(p[5]||4)/2);return meshes}
      const zs=o.z||(t==='c'?[0]:floorLeg?[-(PL.mz||11),PL.mz||11]:[0]);
      for(const z of zs){const m=mk(CYL12,t==='c'?MAT.cable:MAT.frame);span(m,P(a[0],a[1],z),P(b[0],b[1],z),t==='c'?.5:(p[5]||4)/2)}return meshes}
    if(t==='o'||t==='k'||t==='oo'){const c=front?vf([p[1],p[2]],o.d??(t==='k'?16:-4)):P(p[1],p[2]);
      if(t==='oo'){const m=mk(TOR,MAT.iron);m.position.copy(c);m.scale.setScalar(p[3]);return meshes}
      const m=mk(t==='o'?CYL:CYL,t==='o'?MAT.steel:MAT.pad);m.position.copy(c);
      if(front&&t==='k'){m.rotation.z=Math.PI/2;m.scale.set(p[3],o.len??18,p[3])}else{m.rotation.x=Math.PI/2;m.scale.set(p[3],o.len??(t==='o'?4:34),p[3])}return meshes}
    return meshes}
  function buildGear(){S.remove(gear);S.remove(props);gear=new THREE.Group();props=new THREE.Group();S.add(gear,props);bb=null;dbs=[];cables=[];latbar=null;dyn=null;const e=A.eq,s0=s0Of(A);
    if(e==='bb'||e==='bbl'||e==='ez'){
      let low=1e9;for(let i=0;i<24;i++){const s=skAt(A,i/24);low=Math.min(low,FLOOR-(s.a1[2][1]+s.a2[2][1]-(front?0:OF[1]))/2)}
      bb=new THREE.Group();const r=Math.min((A.pr2||(e==='bb'?17:e==='bbl'?12:10.5))*1.25,low),cy=(m,rad,len,z)=>{const x=add(CYL,m,bb);x.rotation.x=Math.PI/2;x.scale.set(rad,len,rad);x.position.z=z};
      cy(MAT.steel,1.5,e==='bb'?205:e==='ez'?122:150,0);const half=e==='bb'?100:e==='ez'?60:72,inner=e==='ez'?30:48;
      for(const s of[-1,1]){cy(MAT.steel,2.6,half-inner,s*(inner+(half-inner)/2));cy(MAT.plate,r,5.5,s*(inner+8+2.75));cy(MAT.iron,r*.98,.8,s*(inner+8.2));cy(MAT.iron,r*.74,4,s*(inner+13.5+2));cy(MAT.steel,3.3,2.6,s*(inner+18.5))}
      gear.add(bb)}
    if(e==='dbs'||e==='db'||e==='dbv'||e==='db1'||e==='dbh'){for(let i=0;i<2;i++){const g=new THREE.Group(),h=add(CYL,MAT.steel,g);h.scale.set(1.6,15,1.6);
      for(const s of[-1,1]){const p=add(HEX,MAT.iron,g);p.scale.set(e==='dbv'?7.5:6.2,6.5,e==='dbv'?7.5:6.2);p.position.y=s*10.3}gear.add(g);dbs.push(g)}}
    if(e==='cab'||e==='cabn'||e==='cab1'){const pul=A.pul,sA1=front&&s0.a1[0][0]>cx?-1:1,sides=e==='cab'?[1,-1]:[sA1];
      for(const side of sides){let to;
        if(front){const z=-(pul[0]-cx),p=vf([pul[0],pul[1]],PL.pd??-6);p.z=e==='cab1'?z:side*Math.abs(z);to=()=>p;
          const w=add(CYL,MAT.steel,gear);w.position.copy(p);w.rotation.z=Math.PI/2;w.scale.set(4,3,4)}
        else to=e==='cabn'?()=>v(pul,HA[1].z):()=>v(pul,0);
        cables.push({m:add(CYL12,MAT.cable,gear),r:.55,from:()=>HA[side],to})}}
    if(e==='latbar'){const top=vf([cx,2],0);latbar={bar:add(CYL,MAT.steel,gear),cab:add(CYL12,MAT.cable,gear),top}}
    // piezas de la máquina: fijas o que se mueven con la pose
    const pz=PL.pz||{},lists=[A.pr,A.pf],moving=lists.some(L=>typeof L==='function');
    const build=sk=>{const out=[];let i=0;for(const L of lists)for(const p of propList(L,sk))out.push(placeProp(L,p,i,pz[i++]||{}));return out};
    build(s0);
    if(moving)dyn=sk=>{for(const m of[...props.children])props.remove(m);build(sk)};
    // almohadillas del pec deck pegadas al antebrazo
    if(front&&(EXID==='pecdeck'||EXID==='machine_fly')){const pads=[1,-1].map(()=>add(RBOX,MAT.pad,gear));const prev=dyn;
      dyn=sk=>{if(prev)prev(sk);[1,-1].forEach((s,i)=>{const a=EL[s],b=HA[s];span(pads[i],a,b,[9,6],true);pads[i].position.addScaledVector(XA,4)})}}}
  // ---- cámara ----
  function place(){const s=Math.sin(ph);cam.position.set(target.x+dist*s*Math.sin(th),target.y+dist*Math.cos(ph),target.z+dist*s*Math.cos(th));cam.lookAt(target);
    sun.position.set(target.x+170,target.y+330,target.z+240);sun.target.position.copy(target);rim.position.set(target.x-260,target.y+170,target.z-180);fil.position.set(target.x-200,target.y+60,target.z+260)}
  function need(){const s=Math.sin(ph),w=T1.set(s*Math.sin(th),Math.cos(ph),s*Math.cos(th)),X=T2.crossVectors(YA,w).normalize(),Yc=T3.crossVectors(w,X),tv=Math.tan(cam.fov*Math.PI/360),thz=tv*cam.aspect;
    let D=80;for(const p of PTS){const qx=p.x-target.x,qy=p.y-target.y,qz=p.z-target.z,xc=qx*X.x+qy*X.y+qz*X.z,yc=qx*Yc.x+qy*Yc.y+qz*Yc.z,zc=qx*w.x+qy*w.y+qz*w.z;
      D=Math.max(D,zc+Math.abs(xc)/(.9*thz),zc+(yc>0?yc/(.86*tv):-yc/(.9*tv)))}return D}
  function scan(){PTS=[];const box=new THREE.Box3(),q=new THREE.Vector3(),seen=new Set();
    for(let i=0;i<12;i++){pose(skAt(A,i/12));S.updateMatrixWorld(true);
      if(body)for(let k=0;k<BODY.n;k+=37){body.getVertexPosition(k,q);PTS.push(q.clone());box.expandByPoint(q)}
      for(const g of[gear,props,FT[1],FT[-1]])g.traverseVisible(o=>{if(!o.isMesh)return;const gm=o.geometry;if(!gm.boundingBox)gm.computeBoundingBox();const b=gm.boundingBox;
        const tall=o.parent===props&&b.max.y-b.min.y>0&&o.scale.y>130;// columnas altas: no fuerzan a alejar tanto la cámara
        for(let k=0;k<8;k++){q.set(k&1?b.max.x:b.min.x,k&2?b.max.y:b.min.y,k&4?b.max.z:b.min.z).applyMatrix4(o.matrixWorld);if(tall&&q.y>175)continue;PTS.push(q.clone());box.expandByPoint(q)}})}
    box.getCenter(target);floor.position.set(target.x,0,0)}
  let drag=null;cv.style.touchAction='pan-y';
  cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};cv.setPointerCapture(e.pointerId)});
  cv.addEventListener('pointermove',e=>{if(!drag)return;th-=(e.clientX-drag.x)*.009;ph=Math.min(1.5,Math.max(.45,ph-(e.clientY-drag.y)*.006));drag={x:e.clientX,y:e.clientY};goal=need()});
  const end=()=>{drag=null};cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
  function size(){const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return false;const p=R.getPixelRatio();if(cv.width!==Math.round(w*p)||cv.height!==Math.round(h*p)){R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();return true}return false}
  return{
    set(ex){A=ex.a;EXID=ex.id;front=A.v==='f';dyn=null;bb=null;dbs=[];cables=[];latbar=null;PL=Object.assign({},DEF,front?{st:11,to:.1}:{},PLACE[ex.id]||{});
      const k0=A.k&&A.k[0]&&A.k[0].a1;fIK=front&&!!(k0&&(k0.h||k0.hr||k0.hp));
      let x0=1e9,x1=-1e9,dmax=0;for(let i=0;i<24;i++){const s=skAt(A,i/24);for(const P of[s.hd,s.pel,...s.a1,...s.a2,...s.l1,...s.l2])if(P){x0=Math.min(x0,P[0]);x1=Math.max(x1,P[0])}
        dmax=Math.max(dmax,Math.hypot(s.a1[2][0]-s.a1[0][0],s.a1[2][1]-s.a1[0][1]))}
      cx=front?s0Of(A).pel[0]:(x0+x1)/2;const L2=LEN.ua+LEN.fa;grE=Math.min(PL.gr,SHO+Math.max(8,Math.sqrt(Math.max(0,L2*L2-dmax*dmax))*.97));
      const r=ex.r3||ex;let sc=0;for(const k of r.m||[]){const m=zone(k);sc+=FRONT.has(m)?1:BACK.has(m)?-1:0}for(const k of r.m2||[]){const m=zone(k);sc+=FRONT.has(m)?.5:BACK.has(m)?-.5:0}
      const s0=s0Of(A),lying=!front&&Math.abs(s0.u1[1])<.5;
      if(front){th0=sc<0?Math.PI+.5:Math.PI/2-.45;ph0=1.25}
      else{th0=lying?1.05:Math.max(-.8,Math.min(.75,.3+.45*sc));if(!lying&&(A.eq==='bb'||A.eq==='bbl'||A.eq==='ez'))th0=(th0<-.05?-1:1)*Math.max(Math.abs(th0),.95);ph0=lying?.92:1.2}
      if(PL.th!=null)th0=PL.th;if(PL.ph!=null)ph0=PL.ph;th=th0;ph=ph0;
      paint(ex);pose(s0);buildGear();size();scan();dist=goal=need();place()},
    draw(sk,t){if(size()&&A)dist=goal=need();dist+=(goal-dist)*.2;place();pose(sk);R.render(S,cam)},
    reset(){th=th0;ph=ph0;if(A)goal=need()},
    view(t,p){th=th0+t;ph=p??ph0;if(A)dist=goal=need()},
    dispose(){R.dispose();R.forceContextLoss?.()}};
}
