/* Mesa de prueba: dibuja varias poses del maniquí para revisarlas. */
import * as THREE from 'three';
import { loadAthlete } from '../../src/engine/athlete';
import { Body } from '../../src/arena/rig';
import * as M from '../../src/arena/moves';
import { Stage } from '../../src/arena/stage';
(async () => {
  const A = await loadAthlete(new URL('app/', document.baseURI).href), c = document.createElement('canvas'); c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh'; document.body.append(c); const st = new Stage(c, { fov: 30, dpr: 1 }); st.scene.background = new THREE.Color('#3a2273');
  st.key.position.set(-200, 420, 260); st.light('#ff7a86', 2, 500, 120, -100); st.light('#8f6bff', 1.6, -200, 100, -400); const fl = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ color: '#24134d' })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; st.scene.add(fl);
  const b = new Body(A); b.paint({ m: ['cuadriceps', 'gemelos', 'soleo'], m2: ['gluteo_mayor', 'femoral'], m3: ['abdomen', 'gluteo_medio'] }); st.scene.add(b.root);
  (window as any).shot = (name: string, args: number[], az = 90, el = 10, D = 560) => { b.set((M as any)[name](...args)); b.effort(0.4, 1); const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180; st.base.set(D * Math.cos(e) * Math.cos(a), 90 + D * Math.sin(e), D * Math.cos(e) * Math.sin(a)); st.look.set(0, 88, 0); st.render(0, 1); return c.toDataURL('image/jpeg', 0.85); }; document.title = 'listo';
})();
