// Lee body.bin: posiciones, huesos, músculos y sombra de pliegues
export async function loadBody(url){
  const buf=await (await fetch(url)).arrayBuffer(),dv=new DataView(buf);
  if(String.fromCharCode(...new Uint8Array(buf,0,4))!=='LWB1')throw new Error('body.bin no válido');
  const n=dv.getUint32(4,true),m=dv.getUint32(8,true),lo=[0,1,2].map(i=>dv.getFloat32(12+4*i,true)),hi=[0,1,2].map(i=>dv.getFloat32(24+4*i,true));
  let o=36;const take=(T,len)=>{const a=new T(buf.slice(o,o+len*T.BYTES_PER_ELEMENT));o+=len*T.BYTES_PER_ELEMENT;return a};
  const q=take(Uint16Array,n*3),pos=new Float32Array(n*3);for(let i=0;i<n*3;i++){const k=i%3;pos[i]=lo[k]+q[i]/65535*(hi[k]-lo[k])}
  const bi=take(Uint8Array,n*4),bw=take(Uint8Array,n*4),mi=take(Uint8Array,n*2),mw=take(Uint8Array,n*2),ao=take(Uint8Array,n),idx=take(n<65536?Uint16Array:Uint32Array,m*3);
  return{n,m,pos,bi,bw,mi,mw,ao,idx}}
