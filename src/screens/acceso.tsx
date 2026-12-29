/** Accesibilidad: todo en una página, y cada cambio se ve al momento. */
import { profile, patchProfile } from '../data/store';
import { canSay, say } from '../ruta/voz';
import { access, flash, patchAccess } from '../ui/acceso';
import { PageTop, Section, Segments, Switch } from '../ui/kit';
import { openPage } from '../ui/nav';

export const openAccess = () => openPage(() => <AccessPage />, { key: 'acc', label: 'Accesibilidad' });
const lv = (v: string) => (+v || undefined) as 1 | 2 | undefined;
function AccessPage() {
  const a = access(); return <><PageTop title={<h2>Accesibilidad</h2>} /><div class="body set-p acc">
    <Section title="Para leer mejor"><div class="menu">
      <div class="line"><span class="li-t"><b>Tamaño</b><small>Letras, números y botones</small></span><Segments label="Tamaño" value={String(a.size || 0)} onChange={v => patchAccess({ size: lv(v) })} options={[['0', 'A', 'Normal'], ['1', 'A', 'Grande'], ['2', 'A', 'Muy grande']]} /></div>
      <Switch label="Más contraste" text="Letras más claras y bordes marcados. También ayuda al sol" on={!!a.contrast} onChange={contrast => patchAccess({ contrast })} />
      <Switch label="Avisos más largos" text="Los mensajes se quedan más del doble de tiempo" on={!!a.long} onChange={long => patchAccess({ long })} />
      <Switch label="Menos movimiento" text="Sin transiciones, y sin temblores de cámara en los juegos" on={profile.value.motion === 'less'} onChange={v => patchProfile({ motion: v ? 'less' : 'auto' })} /></div></Section>
    <Section title="Al terminar el descanso"><div class="menu">
      {canSay() && <Switch label="Decir la serie que viene" text="En voz alta: ejercicio, peso y repeticiones" on={!!a.voice} onChange={voice => { patchAccess({ voice }); if (voice) say('Así va a sonar. Sentadilla con barra, serie 2 de 4. 80 kilos, 8 repeticiones'); }} />}
      <Switch label="Destello en la pantalla" text="Por si no escuchas el sonido" on={!!a.flash} onChange={v => { patchAccess({ flash: v }); if (v) flash(); }} /></div></Section>
    <Section title="Juegos"><div class="menu">
      <div class="line col"><span class="li-t"><b>Ritmo</b><small>Más lento da más tiempo para reaccionar. Tu descanso dura lo mismo</small></span><Segments label="Ritmo de los juegos" value={String(a.pace || 0)} onChange={v => patchAccess({ pace: lv(v) })} options={[['0', 'Normal'], ['1', 'Tranquilo'], ['2', 'Lento']]} /></div>
      <Switch label="Jugar con botones" text="Botones grandes abajo, en vez de deslizar o dibujar" on={!!a.keys} onChange={keys => patchAccess({ keys })} /></div></Section></div></>;
}
