// Función «cuenta»: crea cuentas con invitación y las recupera con código, sin pedir correo.
// Corre en Supabase (Deno). Es la única pieza que usa la llave secreta, y esa llave nunca sale del servidor.
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
/** Las cuentas no llevan correo: por dentro se arma una dirección que no recibe mensajes. */
export const DOMINIO = 'lightw.crcastillope-rgb.github.io';
export interface Env { url: string; secret: string }
const say = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
class Stop extends Error { constructor(m: string, public code = '', public status = 400) { super(m); } }

export async function handler(req: Request, env: Env): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS }); if (req.method !== 'POST') return say({ error: 'Método no permitido' }, 405);
  const h = { apikey: env.secret, Authorization: `Bearer ${env.secret}`, 'Content-Type': 'application/json' };
  const call = async (path: string, method: string, body?: unknown) => { const r = await fetch(env.url + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) }), t = await r.text(), j = t ? JSON.parse(t) : null; if (!r.ok) throw Object.assign(new Error(j?.message || j?.msg || 'servidor'), { http: r.status, code: j?.code || j?.error_code }); return j; };
  const rpc = (f: string, a: unknown) => call('/rest/v1/rpc/' + f, 'POST', a);
  try {
    const b = await req.json().catch(() => ({})), user = String(b.user ?? '').trim().toLowerCase(), pass = String(b.pass ?? ''); if (pass.length < 8 || pass.length > 72) throw new Stop('La clave necesita al menos 8 caracteres.', 'clave');
    if (b.do === 'crear') {
      const name = String(b.name ?? '').trim(); if (!name) throw new Stop('Falta tu nombre.', 'nombre'); const ok = await rpc('lw_admin_revisar', { usuario: user, invitacion: String(b.invite ?? '') }); if (ok.error) throw new Stop(ok.error, ok.code);
      let id = ''; try { id = (await call('/auth/v1/admin/users', 'POST', { email: `${user}@${DOMINIO}`, password: pass, email_confirm: true })).id; } catch (e: any) { if (e.http === 422) throw new Stop(/password|weak/i.test(e.message + e.code) ? 'Esa clave es muy fácil de adivinar. Prueba con otra.' : 'Ese usuario ya existe. Prueba con otro.', /password|weak/i.test(e.message + e.code) ? 'clave' : 'usuario'); throw e; }
      try { return say({ key: await rpc('lw_admin_alta', { uid: id, usuario: user, nombre: name, por: ok.por ?? null }) }); } catch (e) { await call('/auth/v1/admin/users/' + id, 'DELETE').catch(() => {}); throw e; }
    }
    if (b.do === 'recuperar') { const id = await rpc('lw_admin_recuperar', { usuario: user, codigo: String(b.key ?? '') }); if (!id) throw new Stop('Ese código no corresponde a ese usuario.', 'codigo'); await call('/auth/v1/admin/users/' + id, 'PUT', { password: pass }); return say({ key: await rpc('lw_admin_codigo', { uid: id }) }); }
    throw new Stop('No entendí lo que pediste.');
  } catch (e: any) { if (e instanceof Stop) return say({ error: e.message, code: e.code }, e.status); if (String(e?.code || '').startsWith('P04')) return say({ error: e.message, code: 'limite' }, 429); console.error(e); return say({ error: 'El servidor tuvo un problema. Prueba de nuevo en un momento.' }, 500); }
}
const D = (globalThis as any).Deno; if (D?.serve) D.serve((r: Request) => { const get = (k: string) => D.env.get(k); let secret = get('SUPABASE_SERVICE_ROLE_KEY'); try { secret ||= JSON.parse(get('SUPABASE_SECRET_KEYS') || '{}').default; } catch { /* formato antiguo */ } return handler(r, { url: get('SUPABASE_URL'), secret }); });
