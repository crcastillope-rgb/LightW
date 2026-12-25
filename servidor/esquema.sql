-- LightW: servidor de la comunidad (Supabase / Postgres). Se puede correr más de una vez sin perder datos.
-- Regla de seguridad: nadie toca las tablas directamente. Todo pasa por las funciones lw_…, que revisan quién eres y qué puedes ver.
create schema if not exists lw;
create extension if not exists pgcrypto with schema extensions;

-- ---- tablas ----
create table if not exists public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  usuario text not null unique check (usuario ~ '^[a-z0-9][a-z0-9._]{1,18}[a-z0-9]$'),
  nombre text not null check (char_length(nombre) between 1 and 40),
  bio text not null default '' check (char_length(bio) <= 160),
  foto text check (char_length(foto) <= 200),
  privada boolean not null default true,
  invitacion text not null unique,
  invitado_por uuid references public.perfiles (id) on delete set null,
  visto timestamptz not null default now(),
  creado timestamptz not null default now()
);
create table if not exists public.seguidos (
  quien uuid not null references public.perfiles (id) on delete cascade,
  a uuid not null references public.perfiles (id) on delete cascade,
  estado text not null check (estado in ('pide', 'ok')),
  creado timestamptz not null default now(),
  primary key (quien, a), check (quien <> a)
);
create index if not exists seguidos_a on public.seguidos (a, estado);
create table if not exists public.bloqueos (
  quien uuid not null references public.perfiles (id) on delete cascade,
  a uuid not null references public.perfiles (id) on delete cascade,
  creado timestamptz not null default now(), primary key (quien, a), check (quien <> a)
);
create index if not exists bloqueos_a on public.bloqueos (a);
create table if not exists public.publicaciones (
  id uuid primary key default gen_random_uuid(),
  autor uuid not null references public.perfiles (id) on delete cascade,
  tipo text not null check (tipo in ('entreno', 'objetivo', 'foto')),
  texto text not null default '' check (char_length(texto) <= 600),
  datos jsonb not null default '{}' check (jsonb_typeof(datos) = 'object' and octet_length(datos::text) <= 24000),
  foto text check (char_length(foto) <= 200),
  copias integer not null default 0,
  creado timestamptz not null default clock_timestamp()
);
create index if not exists publicaciones_autor on public.publicaciones (autor, creado desc);
create table if not exists public.animos (
  publicacion uuid not null references public.publicaciones (id) on delete cascade,
  quien uuid not null references public.perfiles (id) on delete cascade,
  creado timestamptz not null default now(), primary key (publicacion, quien)
);
create index if not exists animos_quien on public.animos (quien);
create table if not exists public.comentarios (
  id uuid primary key default gen_random_uuid(),
  publicacion uuid not null references public.publicaciones (id) on delete cascade,
  autor uuid not null references public.perfiles (id) on delete cascade,
  texto text not null check (char_length(texto) between 1 and 400),
  creado timestamptz not null default clock_timestamp()
);
create index if not exists comentarios_pub on public.comentarios (publicacion, creado);
create index if not exists comentarios_autor on public.comentarios (autor);
create table if not exists public.semanas (
  quien uuid not null references public.perfiles (id) on delete cascade,
  semana date not null, dias smallint not null default 0 check (dias between 0 and 7), discos integer not null default 0 check (discos between 0 and 2000),
  corre integer check (corre between 0 and 1000000), pega integer check (pega between 0 and 1000000), ritmo integer check (ritmo between 0 and 1000),
  datos jsonb not null default '{}',
  primary key (quien, semana)
);
alter table public.semanas add column if not exists datos jsonb not null default '{}';
create table if not exists public.avisos (
  id uuid primary key default gen_random_uuid(),
  para uuid not null references public.perfiles (id) on delete cascade,
  de uuid not null references public.perfiles (id) on delete cascade,
  tipo text not null check (tipo in ('sigue', 'acepta', 'animo', 'comenta', 'copia')),
  publicacion uuid references public.publicaciones (id) on delete cascade,
  texto text, creado timestamptz not null default clock_timestamp()
);
create index if not exists avisos_para on public.avisos (para, creado desc);
create index if not exists avisos_de on public.avisos (de);
create index if not exists avisos_pub on public.avisos (publicacion);
create table if not exists public.reportes (
  id uuid primary key default gen_random_uuid(),
  quien uuid references public.perfiles (id) on delete set null,
  persona uuid, publicacion uuid, comentario uuid,
  motivo text not null check (char_length(motivo) between 1 and 300),
  copia jsonb, revisado boolean not null default false, creado timestamptz not null default now()
);
create index if not exists reportes_quien on public.reportes (quien);
-- código para recuperar la cuenta: se guarda cifrado y solo lo usa la función «cuenta»
create table if not exists lw.codigos (id uuid primary key references auth.users (id) on delete cascade, hash text not null, intentos integer not null default 0, desde timestamptz not null default now());
create table if not exists lw.config (una boolean primary key default true check (una), llave_maestra text, abierta boolean not null default false);
insert into lw.config (una) values (true) on conflict do nothing;

do $$ declare t text; begin
  foreach t in array array['perfiles', 'seguidos', 'bloqueos', 'publicaciones', 'animos', 'comentarios', 'semanas', 'avisos', 'reportes'] loop
    execute format('alter table public.%I enable row level security', t); execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;
alter table lw.codigos enable row level security; alter table lw.config enable row level security;
revoke all on all tables in schema lw from public, anon, authenticated;

-- ---- piezas internas ----
create or replace function lw.yo() returns uuid language plpgsql stable set search_path = '' as $$
declare u uuid := (select auth.uid()); begin if u is null or not exists (select 1 from public.perfiles where id = u) then raise exception 'Entra a tu cuenta para seguir' using errcode = 'P0401'; end if; return u; end $$;
create or replace function lw.bloqueado(x uuid, y uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.bloqueos where (quien = x and a = y) or (quien = y and a = x)) $$;
/* Quién ve qué: lo tuyo siempre; lo de otros si no hay bloqueo y te aceptaron, o si su cuenta es abierta. */
create or replace function lw.puede_ver(yo uuid, dueno uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select yo is not null and exists (select 1 from public.perfiles where id = yo) and (yo = dueno or (not lw.bloqueado(yo, dueno) and (exists (select 1 from public.seguidos s where s.quien = yo and s.a = dueno and s.estado = 'ok') or exists (select 1 from public.perfiles p where p.id = dueno and not p.privada)))) $$;
create or replace function lw.codigo(n integer) returns text language sql volatile set search_path = '' as $$
  select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + (get_byte(b, i) % 31), 1), '') from (select extensions.gen_random_bytes(n) as b) q, generate_series(0, n - 1) i $$;
create or replace function lw.persona(yo uuid, quien uuid) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'user', p.usuario, 'name', p.nombre, 'bio', p.bio, 'photo', p.foto, 'private', p.privada,
    'rel', case when p.id = yo then 'me' else coalesce((select case s.estado when 'ok' then 'following' else 'asked' end from public.seguidos s where s.quien = yo and s.a = p.id), 'none') end,
    'back', (select case s.estado when 'ok' then 'sigue' else 'pide' end from public.seguidos s where s.quien = p.id and s.a = yo))
  from public.perfiles p where p.id = quien $$;
create or replace function lw.numeros(de uuid) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('posts', (select count(*) from public.publicaciones p where p.autor = numeros.de), 'followers', (select count(*) from public.seguidos s where s.a = numeros.de and s.estado = 'ok'), 'following', (select count(*) from public.seguidos s where s.quien = numeros.de and s.estado = 'ok'),
    'month', (select coalesce(sum(s.dias), 0) from public.semanas s where s.quien = numeros.de and s.semana > current_date - 35), 'days', coalesce((select s.dias from public.semanas s where s.quien = numeros.de and s.semana >= current_date - 6 order by s.semana desc limit 1), 0)) $$;
create or replace function lw.publicacion(yo uuid, p public.publicaciones) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'by', lw.persona(yo, p.autor), 'at', round(extract(epoch from p.creado) * 1000), 'kind', p.tipo, 'text', p.texto, 'data', p.datos, 'photo', p.foto,
    'cheers', (select count(*) from public.animos a where a.publicacion = p.id), 'cheered', exists (select 1 from public.animos a where a.publicacion = p.id and a.quien = yo),
    'comments', (select count(*) from public.comentarios c where c.publicacion = p.id and not lw.bloqueado(yo, c.autor)), 'copies', p.copias, 'mine', p.autor = yo) $$;
create or replace function lw.avisar(a uuid, tipo text, pub uuid default null, texto text default null) returns void language plpgsql set search_path = '' as $$
declare u uuid := lw.yo(); begin
  if a = u or lw.bloqueado(u, a) then return; end if;
  if avisar.tipo <> 'comenta' then delete from public.avisos v where v.para = a and v.de = u and v.tipo = avisar.tipo and v.publicacion is not distinct from pub; end if;
  insert into public.avisos (para, de, tipo, publicacion, texto) values (a, u, avisar.tipo, pub, left(avisar.texto, 120));
  delete from public.avisos v where v.para = a and v.id in (select id from public.avisos w where w.para = a order by creado desc offset 200);
end $$;
/* La publicación, solo si puedes verla. */
create or replace function lw.una(pub uuid) returns public.publicaciones language plpgsql stable set search_path = '' as $$
declare p public.publicaciones; begin select * into p from public.publicaciones where id = pub; if p.id is null or not lw.puede_ver(lw.yo(), p.autor) then raise exception 'Esa publicación ya no está disponible' using errcode = 'P0404'; end if; return p; end $$;

-- ---- tu cuenta ----
create or replace function public.lw_yo() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := lw.yo(); begin return lw.persona(u, u) || jsonb_build_object('stats', lw.numeros(u), 'invite', (select invitacion from public.perfiles where id = u)); end $$;
create or replace function public.lw_guardar_perfil(nombre text, bio text, privada boolean, foto text default null, cambia_foto boolean default false) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := lw.yo(); begin
  if cambia_foto and foto is not null and foto not like 'avatar/' || u || '/%' then raise exception 'Foto no válida'; end if;
  update public.perfiles p set nombre = left(btrim(lw_guardar_perfil.nombre), 40), bio = left(btrim(coalesce(lw_guardar_perfil.bio, '')), 160), privada = lw_guardar_perfil.privada, foto = case when cambia_foto then lw_guardar_perfil.foto else p.foto end where p.id = u;
  if not lw_guardar_perfil.privada then update public.seguidos set estado = 'ok' where a = u and estado = 'pide'; end if; return public.lw_yo(); end $$;
create or replace function public.lw_borrar_cuenta() returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := lw.yo(); begin delete from auth.users where id = u; end $$;

-- ---- muro y publicaciones ----
create or replace function public.lw_muro(antes timestamptz default null, cuantas integer default 10) returns setof jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := lw.yo(); begin return query select lw.publicacion(u, p) from public.publicaciones p where (p.autor = u or exists (select 1 from public.seguidos s where s.quien = u and s.a = p.autor and s.estado = 'ok')) and not lw.bloqueado(u, p.autor) and (antes is null or p.creado < antes) order by p.creado desc limit least(greatest(cuantas, 1), 30); end $$;
create or replace function public.lw_publicaciones(de uuid, antes timestamptz default null) returns setof jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := lw.yo(); begin if not lw.puede_ver(u, de) then return; end if; return query select lw.publicacion(u, p) from public.publicaciones p where p.autor = de and (antes is null or p.creado < antes) order by p.creado desc limit 10; end $$;
create or replace function public.lw_publicacion(id uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$ begin return lw.publicacion(lw.yo(), lw.una(lw_publicacion.id)); end $$;
create or replace function public.lw_publicar(tipo text, texto text, datos jsonb, foto text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := lw.yo(); p public.publicaciones; begin
  if (select count(*) from public.publicaciones x where x.autor = u and x.creado > now() - interval '1 day') >= 20 then raise exception 'Llegaste al máximo de publicaciones por hoy' using errcode = 'P0429'; end if;
  if foto is not null and foto not like 'post/' || u || '/%' then raise exception 'Foto no válida'; end if;
  if lw_publicar.tipo = 'foto' and foto is null and btrim(coalesce(texto, '')) = '' then raise exception 'Escribe algo o agrega una foto'; end if;
  insert into public.publicaciones (autor, tipo, texto, datos, foto) values (u, lw_publicar.tipo, left(btrim(coalesce(lw_publicar.texto, '')), 600), coalesce(lw_publicar.datos, '{}'), lw_publicar.foto) returning * into p; return lw.publicacion(u, p); end $$;
/* Devuelve la foto que quedó suelta, para borrarla del almacenamiento. */
create or replace function public.lw_borrar_publicacion(id uuid) returns text language plpgsql security definer set search_path = '' as $$
declare f text; begin delete from public.publicaciones p where p.id = lw_borrar_publicacion.id and p.autor = lw.yo() returning p.foto into f; return f; end $$;
create or replace function public.lw_animar(id uuid, si boolean) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := lw.yo(); p public.publicaciones := lw.una(lw_animar.id); begin
  if si then insert into public.animos (publicacion, quien) values (p.id, u) on conflict do nothing; if found then perform lw.avisar(p.autor, 'animo', p.id); end if;
  else delete from public.animos a where a.publicacion = p.id and a.quien = u; delete from public.avisos v where v.de = u and v.tipo = 'animo' and v.publicacion = p.id; end if; end $$;
create or replace function public.lw_copiada(id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare p public.publicaciones := lw.una(lw_copiada.id); begin if p.autor <> lw.yo() then update public.publicaciones x set copias = copias + 1 where x.id = p.id; perform lw.avisar(p.autor, 'copia', p.id); end if; end $$;
create or replace function public.lw_comentarios(id uuid) returns setof jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := lw.yo(); p public.publicaciones := lw.una(lw_comentarios.id); begin return query select jsonb_build_object('id', c.id, 'by', lw.persona(u, c.autor), 'at', round(extract(epoch from c.creado) * 1000), 'text', c.texto, 'mine', c.autor = u or p.autor = u) from public.comentarios c where c.publicacion = p.id and not lw.bloqueado(u, c.autor) order by c.creado limit 300; end $$;
create or replace function public.lw_comentar(id uuid, texto text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := lw.yo(); p public.publicaciones := lw.una(lw_comentar.id); c public.comentarios; begin
  if (select count(*) from public.comentarios x where x.autor = u and x.creado > now() - interval '1 hour') >= 60 then raise exception 'Vas muy rápido. Espera un poco para seguir comentando' using errcode = 'P0429'; end if;
  insert into public.comentarios (publicacion, autor, texto) values (p.id, u, left(btrim(lw_comentar.texto), 400)) returning * into c; perform lw.avisar(p.autor, 'comenta', p.id, c.texto); return jsonb_build_object('id', c.id, 'by', lw.persona(u, u), 'at', round(extract(epoch from c.creado) * 1000), 'text', c.texto, 'mine', true); end $$;
create or replace function public.lw_borrar_comentario(id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := lw.yo(); begin delete from public.comentarios c where c.id = lw_borrar_comentario.id and (c.autor = u or exists (select 1 from public.publicaciones p where p.id = c.publicacion and p.autor = u)); end $$;

-- ---- gente ----
create or replace function public.lw_persona(usuario text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := lw.yo(); p uuid := (select x.id from public.perfiles x where x.usuario = lower(lw_persona.usuario)); begin if p is null or exists (select 1 from public.bloqueos b where b.quien = p and b.a = u) then return null; end if; return lw.persona(u, p) || jsonb_build_object('stats', lw.numeros(p), 'blocked', exists (select 1 from public.bloqueos b where b.quien = u and b.a = p)); end $$;
create or replace function public.lw_buscar(q text) returns setof jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := lw.yo(); t text := replace(replace(replace(lower(btrim(q)), '\', ''), '%', ''), '_', '\_'); begin if char_length(t) < 2 then return; end if; return query select lw.persona(u, p.id) from public.perfiles p where p.id <> u and not lw.bloqueado(u, p.id) and (p.usuario like t || '%' or lower(p.nombre) like '%' || t || '%') order by (p.usuario like t || '%') desc, p.usuario limit 20; end $$;
/* Gente nueva: primero los que tienen más amigos en común contigo, después los más activos. */
create or replace function public.lw_sugerencias() returns setof jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := lw.yo(); begin return query
  with mios as (select s.a as id from public.seguidos s where s.quien = u and s.estado = 'ok'),
  c as (select p.id, (select count(*) from public.seguidos s join mios m on m.id = s.quien where s.a = p.id and s.estado = 'ok') as comun, (select coalesce(sum(w.dias), 0) from public.semanas w where w.quien = p.id and w.semana > current_date - 28) as activo from public.perfiles p where p.id <> u and not lw.bloqueado(u, p.id) and not exists (select 1 from public.seguidos s where s.quien = u and s.a = p.id))
  select lw.persona(u, c.id) || jsonb_build_object('mutual', c.comun) from c order by c.comun desc, c.activo desc, c.id limit 12; end $$;
create or replace function public.lw_gente(id uuid, cual text) returns setof jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := lw.yo(); begin if not lw.puede_ver(u, lw_gente.id) then return; end if; return query select lw.persona(u, x.o) from (select case when cual = 'followers' then s.quien else s.a end as o, s.creado from public.seguidos s where s.estado = 'ok' and (case when cual = 'followers' then s.a else s.quien end) = lw_gente.id) x where not lw.bloqueado(u, x.o) order by x.creado desc limit 300; end $$;
create or replace function public.lw_seguir(id uuid) returns text language plpgsql security definer set search_path = '' as $$
declare u uuid := lw.yo(); p public.perfiles; e text; begin select * into p from public.perfiles x where x.id = lw_seguir.id; if p.id is null or p.id = u or lw.bloqueado(u, p.id) then raise exception 'No puedes seguir a esta persona' using errcode = 'P0404'; end if;
  if (select count(*) from public.seguidos s where s.quien = u and s.creado > now() - interval '1 day') >= 80 then raise exception 'Llegaste al máximo de solicitudes por hoy' using errcode = 'P0429'; end if;
  insert into public.seguidos (quien, a, estado) values (u, p.id, case when p.privada then 'pide' else 'ok' end) on conflict (quien, a) do update set quien = excluded.quien returning estado into e; if e = 'ok' then perform lw.avisar(p.id, 'sigue'); end if; return case e when 'ok' then 'following' else 'asked' end; end $$;
create or replace function public.lw_dejar(id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := lw.yo(); begin delete from public.seguidos s where s.quien = u and s.a = lw_dejar.id; delete from public.avisos v where v.de = u and v.para = lw_dejar.id and v.tipo = 'sigue'; end $$;
create or replace function public.lw_responder(id uuid, si boolean) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := lw.yo(); begin if si then update public.seguidos s set estado = 'ok' where s.quien = lw_responder.id and s.a = u and s.estado = 'pide'; if found then perform lw.avisar(lw_responder.id, 'acepta'); end if; else delete from public.seguidos s where s.quien = lw_responder.id and s.a = u and s.estado = 'pide'; end if; end $$;
create or replace function public.lw_quitar_seguidor(id uuid) returns void language plpgsql security definer set search_path = '' as $$ begin delete from public.seguidos s where s.quien = lw_quitar_seguidor.id and s.a = lw.yo(); end $$;
create or replace function public.lw_bloquear(id uuid, si boolean) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := lw.yo(); begin if si then insert into public.bloqueos (quien, a) select u, p.id from public.perfiles p where p.id = lw_bloquear.id and p.id <> u on conflict do nothing; delete from public.seguidos s where (s.quien = u and s.a = lw_bloquear.id) or (s.quien = lw_bloquear.id and s.a = u); delete from public.avisos v where (v.para = u and v.de = lw_bloquear.id) or (v.para = lw_bloquear.id and v.de = u); else delete from public.bloqueos b where b.quien = u and b.a = lw_bloquear.id; end if; end $$;
create or replace function public.lw_bloqueados() returns setof jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := lw.yo(); begin return query select lw.persona(u, b.a) from public.bloqueos b where b.quien = u order by b.creado desc; end $$;
create or replace function public.lw_reportar(motivo text, persona uuid default null, publicacion uuid default null, comentario uuid default null) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := lw.yo(); begin if (select count(*) from public.reportes r where r.quien = u and r.creado > now() - interval '1 day') >= 30 then raise exception 'Ya recibimos varios reportes tuyos hoy' using errcode = 'P0429'; end if;
  insert into public.reportes (quien, persona, publicacion, comentario, motivo, copia) values (u, lw_reportar.persona, lw_reportar.publicacion, lw_reportar.comentario, left(lw_reportar.motivo, 300), (select to_jsonb(p) from public.publicaciones p where p.id = lw_reportar.publicacion) || coalesce((select to_jsonb(c) from public.comentarios c where c.id = lw_reportar.comentario), '{}')); end $$;

-- ---- avisos y ranking ----
create or replace function public.lw_avisos() returns setof jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := lw.yo(); v timestamptz := (select visto from public.perfiles where id = u); begin
  return query select x.j from (select jsonb_build_object('id', 'p' || s.quien, 'at', round(extract(epoch from s.creado) * 1000), 'kind', 'pide', 'by', lw.persona(u, s.quien), 'seen', false) as j, s.creado, 0 as o from public.seguidos s where s.a = u and s.estado = 'pide'
    union all select jsonb_build_object('id', a.id, 'at', round(extract(epoch from a.creado) * 1000), 'kind', a.tipo, 'by', lw.persona(u, a.de), 'post', a.publicacion, 'text', a.texto, 'seen', a.creado <= v), a.creado, 1 from public.avisos a where a.para = u) x order by x.o, x.creado desc limit 100;
  update public.perfiles set visto = clock_timestamp() where id = u; end $$;
create or replace function public.lw_pendientes() returns integer language plpgsql stable security definer set search_path = '' as $$
declare u uuid := lw.yo(); begin return (select count(*) from public.seguidos s where s.a = u and s.estado = 'pide') + (select count(*) from public.avisos a join public.perfiles p on p.id = a.para where a.para = u and a.creado > p.visto); end $$;
-- Solo pasan números dentro de rango y un código de skin bien formado: nada de lo que mande el teléfono se guarda tal cual.
create or replace function lw.entre(x text, tope integer) returns integer language sql immutable set search_path = '' as $$ select case when x ~ '^[0-9]{1,8}$' then least(x::integer, tope) end $$;
create or replace function lw.semana(m jsonb) returns jsonb language sql immutable set search_path = '' as $$ select jsonb_strip_nulls(jsonb_build_object('pts', lw.entre(m->>'pts', 1000), 'goal', lw.entre(m->>'goal', 7), 'on', lw.entre(m->>'on', 2000), 'rests', lw.entre(m->>'rests', 2000), 'marks', lw.entre(m->>'marks', 200), 'retos', lw.entre(m->>'retos', 2000), 'done', lw.entre(m->>'done', 3), 'streak', lw.entre(m->>'streak', 5000), 'salta', lw.entre(m->>'salta', 1000000), 'penal', lw.entre(m->>'penal', 1000000), 'quemada', lw.entre(m->>'quemada', 1000000), 'skin', case when m->>'skin' ~ '^LW-[0-9A-Z]{5}-[0-9A-Z]{6}$' then m->>'skin' end)) $$;
drop function if exists public.lw_semana(date, integer, integer, integer, integer, integer);
create or replace function public.lw_semana(semana date, dias integer, discos integer, corre integer default null, pega integer default null, ritmo integer default null, mas jsonb default '{}') returns void language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare u uuid := lw.yo(); begin if lw_semana.semana not between current_date - 8 and current_date + 1 then return; end if; insert into public.semanas as s values (u, lw_semana.semana, lw_semana.dias, lw_semana.discos, lw_semana.corre, lw_semana.pega, lw_semana.ritmo, lw.semana(coalesce(lw_semana.mas, '{}'))) on conflict (quien, semana) do update set dias = excluded.dias, discos = excluded.discos, corre = excluded.corre, pega = excluded.pega, ritmo = excluded.ritmo, datos = excluded.datos; end $$;
create or replace function public.lw_ranking(semana date) returns setof jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := lw.yo(); begin return query select jsonb_build_object('by', lw.persona(u, p.id), 'days', coalesce(s.dias, 0), 'plates', coalesce(s.discos, 0), 'best', jsonb_strip_nulls(jsonb_build_object('corre', s.corre, 'pega', s.pega, 'ritmo', s.ritmo))) || coalesce(s.datos, '{}') from public.perfiles p left join public.semanas s on s.quien = p.id and s.semana = lw_ranking.semana where p.id = u or (exists (select 1 from public.seguidos f where f.quien = u and f.a = p.id and f.estado = 'ok') and not lw.bloqueado(u, p.id)) order by coalesce((s.datos->>'pts')::integer, 0) desc, coalesce(s.discos, 0) desc, coalesce(s.dias, 0) desc limit 60; end $$;

-- ---- altas y recuperación (solo las llama la función «cuenta» del servidor) ----
create or replace function public.lw_admin_revisar(usuario text, invitacion text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare i uuid; c lw.config; begin select * into c from lw.config;
  if lw_admin_revisar.usuario !~ '^[a-z0-9][a-z0-9._]{1,18}[a-z0-9]$' then return jsonb_build_object('error', 'El usuario lleva de 3 a 20 letras, números, puntos o guiones bajos.', 'code', 'usuario'); end if;
  if exists (select 1 from public.perfiles p where p.usuario = lw_admin_revisar.usuario) then return jsonb_build_object('error', 'Ese usuario ya existe. Prueba con otro.', 'code', 'usuario'); end if;
  select p.id into i from public.perfiles p where p.invitacion = upper(btrim(lw_admin_revisar.invitacion)); if i is null and not c.abierta and (c.llave_maestra is null or upper(btrim(lw_admin_revisar.invitacion)) <> upper(c.llave_maestra)) then return jsonb_build_object('error', 'Esa invitación no existe. Pídele a tu amigo que te la mande de nuevo.', 'code', 'invitacion'); end if;
  return jsonb_build_object('ok', true, 'por', i); end $$;
create or replace function public.lw_admin_codigo(uid uuid) returns text language plpgsql security definer set search_path = '' as $$
declare k text := lw.codigo(4) || '-' || lw.codigo(4) || '-' || lw.codigo(4); begin insert into lw.codigos (id, hash) values (uid, extensions.crypt(k, extensions.gen_salt('bf', 8))) on conflict (id) do update set hash = excluded.hash, intentos = 0, desde = now(); return k; end $$;
/* Crea el perfil. Quien invita y quien llega quedan siguiéndose, para que el muro no parta vacío. */
create or replace function public.lw_admin_alta(uid uuid, usuario text, nombre text, por uuid default null) returns text language plpgsql security definer set search_path = '' as $$
begin insert into public.perfiles (id, usuario, nombre, invitacion, invitado_por) values (uid, lw_admin_alta.usuario, left(btrim(lw_admin_alta.nombre), 40), lw.codigo(6), por);
  if por is not null then insert into public.seguidos (quien, a, estado) values (uid, por, 'ok'), (por, uid, 'ok') on conflict do nothing; insert into public.avisos (para, de, tipo) values (por, uid, 'sigue'); end if; return public.lw_admin_codigo(uid); end $$;
create or replace function public.lw_admin_recuperar(usuario text, codigo text) returns uuid language plpgsql security definer set search_path = '' as $$
declare k lw.codigos; begin select c.* into k from lw.codigos c join public.perfiles p on p.id = c.id where p.usuario = lower(btrim(lw_admin_recuperar.usuario)) for update of c; if k.id is null then return null; end if;
  if k.desde < now() - interval '1 hour' then update lw.codigos set intentos = 0, desde = now() where id = k.id; k.intentos := 0; end if; if k.intentos >= 5 then raise exception 'Demasiados intentos. Prueba en una hora.' using errcode = 'P0429'; end if;
  if k.hash = extensions.crypt(upper(btrim(lw_admin_recuperar.codigo)), k.hash) then return k.id; end if; update lw.codigos set intentos = intentos + 1 where id = k.id; return null; end $$;

-- ---- permisos ----
do $$ declare f record; begin
  for f in select p.oid::regprocedure as s, p.proname as n from pg_catalog.pg_proc p join pg_catalog.pg_namespace q on q.oid = p.pronamespace where q.nspname = 'lw' or (q.nspname = 'public' and p.proname like 'lw\_%') loop
    execute format('revoke all on function %s from public, anon, authenticated', f.s);
    if f.n like 'lw\_admin\_%' then execute format('grant execute on function %s to service_role', f.s); elsif f.n like 'lw\_%' then execute format('grant execute on function %s to authenticated', f.s); end if;
  end loop;
end $$;
grant usage on schema lw to authenticated; grant execute on function lw.puede_ver(uuid, uuid) to authenticated;

-- ---- fotos: los avatares los ve cualquier miembro; las de publicaciones, solo quien puede ver a su dueño ----
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('lightw', 'lightw', false, 3145728, array['image/jpeg', 'image/webp', 'image/png']) on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "lightw: subir lo propio" on storage.objects;
create policy "lightw: subir lo propio" on storage.objects for insert to authenticated with check (bucket_id = 'lightw' and (storage.foldername(name))[1] in ('avatar', 'post') and (storage.foldername(name))[2] = (select auth.uid())::text);
drop policy if exists "lightw: ver" on storage.objects;
create policy "lightw: ver" on storage.objects for select to authenticated using (bucket_id = 'lightw' and ((storage.foldername(name))[2] = (select auth.uid())::text or case when (storage.foldername(name))[1] = 'avatar' then lw.puede_ver((select auth.uid()), (select auth.uid())) when (storage.foldername(name))[1] = 'post' then lw.puede_ver((select auth.uid()), ((storage.foldername(name))[2])::uuid) else false end));
drop policy if exists "lightw: borrar lo propio" on storage.objects;
create policy "lightw: borrar lo propio" on storage.objects for delete to authenticated using (bucket_id = 'lightw' and (storage.foldername(name))[2] = (select auth.uid())::text);
