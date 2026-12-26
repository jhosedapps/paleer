-- Pa'leer · «Leer juntos»: dos personas leen la misma obra, ven por dónde va la otra y se dejan notas (js/juntos.js)
-- Se puede correr de nuevo sin romper nada. Requiere supabase.sql (cuentas anónimas) y creadores.sql (esquema privado, huella y revisores).
--
--  · Nadie lee ni escribe las tablas directo: están en `privado`, que la API no muestra. Todo pasa por las funciones de abajo.
--  · Cada quien demuestra que es parte de la pareja con una clave que se crea en su dispositivo. Aquí solo queda la huella,
--    igual que la del enlace de invitación.
--  · Una nota no sale de la base hasta que la otra persona termina ese capítulo: antes solo se dice que existe.
--  · Salir borra la pareja entera. Una invitación sin usar se borra a los 7 días, y una pareja sin movimiento a los 6 meses.
--    Los reportes se borran a los 90 días de resueltos, y todos al año. Es lo que promete la política de privacidad.

create table if not exists privado.juntos (
  id uuid primary key,                       -- lo crea el celular: si reintenta por mala señal, no se hace dos veces
  obra text not null check (obra ~ '^[a-z0-9-]{2,60}$'),
  codigo text not null unique,               -- huella del código del enlace
  creado timestamptz not null default now(),
  movido timestamptz not null default now()  -- última vez que alguno abrió la obra
);
create index if not exists juntos_movido on privado.juntos (movido);
create table if not exists privado.juntos_quien (
  juntos uuid not null references privado.juntos on delete cascade,
  lado smallint not null check (lado in (1, 2)), -- 1: quien invitó · 2: quien aceptó. Nunca hay un tercero
  uid uuid not null references auth.users on delete cascade,
  clave text not null,
  nombre text not null check (char_length(nombre) between 2 and 24),
  va int not null default 0 check (va between 0 and 999),
  leidos int[] not null default '{}',
  fin boolean not null default false,
  desde timestamptz not null default now(),
  primary key (juntos, lado)
);
create index if not exists juntos_quien_uid on privado.juntos_quien (uid);
create table if not exists privado.juntos_notas (
  juntos uuid not null,
  lado smallint not null,
  cap int not null check (cap between 0 and 999),
  texto text not null check (char_length(texto) between 1 and 500),
  creada timestamptz not null default now(),
  primary key (juntos, lado, cap),           -- una por capítulo y persona: son notas, no un chat
  foreign key (juntos, lado) references privado.juntos_quien on delete cascade
);
-- a quién no quiere volver a encontrarse cada quien. La otra persona no se entera
create table if not exists privado.juntos_bloqueos (
  id uuid primary key default gen_random_uuid(),
  de uuid not null references auth.users on delete cascade,
  a uuid not null references auth.users on delete cascade,
  creado timestamptz not null default now(),
  unique (de, a)
);
create table if not exists privado.juntos_reportes (
  id bigint generated always as identity primary key,
  obra text not null,
  nombre text not null,                      -- el de la persona reportada
  uid uuid references auth.users on delete set null,
  autor uuid references auth.users on delete set null,
  texto text not null default '' check (char_length(texto) <= 1000),
  notas jsonb not null default '[]'::jsonb,  -- copia de las notas que quien reporta ya podía leer: si el otro sale, no se pierden
  creado timestamptz not null default now(),
  resuelto timestamptz
);
-- cuentas que ya no pueden usar «Leer juntos» (lo decide quien revisa un reporte)
create table if not exists privado.juntos_vetados (uid uuid primary key references auth.users on delete cascade, creado timestamptz not null default now());

alter table privado.juntos enable row level security;
alter table privado.juntos_quien enable row level security;
alter table privado.juntos_notas enable row level security;
alter table privado.juntos_bloqueos enable row level security;
alter table privado.juntos_reportes enable row level security;
alter table privado.juntos_vetados enable row level security;
revoke all on privado.juntos, privado.juntos_quien, privado.juntos_notas, privado.juntos_bloqueos, privado.juntos_reportes, privado.juntos_vetados from public, anon, authenticated;

-- ---------- Piezas ----------
create or replace function privado.juntos_limpiar() returns void language sql security definer set search_path = '' as $$
  delete from privado.juntos j where j.movido < now() - interval '6 months'
    or j.creado < now() - interval '7 days' and not exists (select 1 from privado.juntos_quien q where q.juntos = j.id and q.lado = 2);
  delete from privado.juntos_reportes where resuelto < now() - interval '90 days' or creado < now() - interval '1 year';
$$;
-- quién soy en esta pareja: 1, 2 o null si no existe o la clave no es
create or replace function privado.juntos_lado(p_id uuid, p_clave text) returns smallint language sql stable security definer set search_path = '' as $$
  select lado from privado.juntos_quien where juntos = p_id and clave = privado.huella(p_clave);
$$;
create or replace function privado.juntos_nombre(p text) returns text language plpgsql immutable set search_path = '' as $$
declare n text := btrim(regexp_replace(coalesce(p, ''), '\s+', ' ', 'g'));
begin
  if char_length(n) not between 2 and 24 then raise exception 'Escribe un nombre de 2 a 24 letras'; end if;
  return n;
end $$;
create or replace function privado.juntos_puede() returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sin sesión' using errcode = '42501'; end if;
  if exists (select 1 from privado.juntos_vetados where uid = auth.uid()) then raise exception 'No puedes usar «Leer juntos» por un reporte. Escribe a contacto@beltec.me'; end if;
end $$;
-- lo que ve cada lado. De una nota del otro en un capítulo que no he terminado solo sale el número del capítulo
create or replace function privado.juntos_estado(p_id uuid, p_lado smallint) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('obra', j.obra, 'yo', y.nombre, 'fin', y.fin,
    'otro', case when o.lado is not null then jsonb_build_object('nombre', o.nombre, 'va', o.va, 'leidos', cardinality(o.leidos), 'fin', o.fin) end,
    'notas', (select coalesce(jsonb_agg(case
          when n.lado = p_lado then jsonb_build_object('cap', n.cap, 'mia', true, 'texto', n.texto, 'abierta', n.cap = any(o.leidos))
          when n.cap = any(y.leidos) then jsonb_build_object('cap', n.cap, 'texto', n.texto, 'creada', n.creada)
          else jsonb_build_object('cap', n.cap, 'cerrada', true) end order by n.cap, n.lado), '[]'::jsonb)
      from privado.juntos_notas n where n.juntos = j.id))
  from privado.juntos j join privado.juntos_quien y on y.juntos = j.id and y.lado = p_lado
    left join privado.juntos_quien o on o.juntos = j.id and o.lado <> p_lado
  where j.id = p_id;
$$;

-- ---------- Lo que usa la app ----------
create or replace function public.juntos_crear(p_id uuid, p_clave text, p_codigo text, p_obra text, p_nombre text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare n text := privado.juntos_nombre(p_nombre); l smallint;
begin
  perform privado.juntos_puede(); perform privado.juntos_limpiar();
  if p_id is null or char_length(coalesce(p_clave, '')) < 20 or char_length(coalesce(p_codigo, '')) < 20 then raise exception 'Faltan datos'; end if;
  l := privado.juntos_lado(p_id, p_clave);
  if l is not null then return privado.juntos_estado(p_id, l); end if;
  -- topes contra abuso: las cuentas anónimas son gratis
  if (select count(*) from privado.juntos_quien q join privado.juntos j on j.id = q.juntos where q.uid = auth.uid() and q.lado = 1 and j.creado > now() - interval '1 day') >= 10
    or (select count(*) from privado.juntos_quien where uid = auth.uid()) >= 30 then raise exception 'Ya tienes muchas lecturas con alguien. Sal de alguna e intenta otra vez'; end if;
  insert into privado.juntos (id, obra, codigo) values (p_id, p_obra, privado.huella(p_codigo));
  insert into privado.juntos_quien (juntos, lado, uid, clave, nombre) values (p_id, 1, auth.uid(), privado.huella(p_clave), n);
  return privado.juntos_estado(p_id, 1::smallint);
end $$;

-- lo que se ve al abrir un enlace, antes de aceptar. null: no existe, venció o ya lo usaron
create or replace function public.juntos_invitacion(p_codigo text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sin sesión' using errcode = '42501'; end if;
  return (select jsonb_build_object('obra', j.obra, 'nombre', q.nombre)
    from privado.juntos j join privado.juntos_quien q on q.juntos = j.id and q.lado = 1
    where j.codigo = privado.huella(p_codigo) and j.creado > now() - interval '7 days'
      and not exists (select 1 from privado.juntos_quien x where x.juntos = j.id and x.lado = 2)
      and not exists (select 1 from privado.juntos_bloqueos b where (b.de, b.a) in ((q.uid, auth.uid()), (auth.uid(), q.uid))));
end $$;

create or replace function public.juntos_unirse(p_codigo text, p_clave text, p_nombre text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare n text := privado.juntos_nombre(p_nombre); j privado.juntos; l smallint;
begin
  perform privado.juntos_puede();
  if char_length(coalesce(p_clave, '')) < 20 then raise exception 'Faltan datos'; end if;
  select * into j from privado.juntos where codigo = privado.huella(p_codigo) for update; -- si dos abren el enlace a la vez, entra uno
  if j.id is null then return null; end if;
  l := privado.juntos_lado(j.id, p_clave);
  if l is null then
    if public.juntos_invitacion(p_codigo) is null then return null; end if;
    if exists (select 1 from privado.juntos_quien where juntos = j.id and uid = auth.uid()) then raise exception 'Este enlace es tuyo. Envíaselo a la otra persona'; end if;
    if (select count(*) from privado.juntos_quien where uid = auth.uid()) >= 30 then raise exception 'Ya tienes muchas lecturas con alguien. Sal de alguna e intenta otra vez'; end if;
    insert into privado.juntos_quien (juntos, lado, uid, clave, nombre) values (j.id, 2, auth.uid(), privado.huella(p_clave), n);
    update privado.juntos set movido = now() where id = j.id;
    l := 2;
  end if;
  return jsonb_build_object('id', j.id, 'estado', privado.juntos_estado(j.id, l));
end $$;

-- manda por dónde voy y trae lo del otro. Lo leído solo se suma. null: la pareja ya no existe
create or replace function public.juntos_al_dia(p_id uuid, p_clave text, p_va int, p_leidos int[], p_fin boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare l smallint := privado.juntos_lado(p_id, p_clave);
begin
  if l is null then return null; end if;
  if cardinality(p_leidos) > 1000 then raise exception 'Faltan datos'; end if;
  update privado.juntos_quien set va = coalesce(least(greatest(p_va, 0), 999), va), fin = fin or coalesce(p_fin, false),
    leidos = (select coalesce(array_agg(distinct x order by x), '{}') from unnest(leidos || coalesce(p_leidos, '{}')) x where x between 0 and 999)
    where juntos = p_id and lado = l;
  update privado.juntos set movido = now() where id = p_id;
  return privado.juntos_estado(p_id, l);
end $$;

-- deja, cambia o (vacía) borra mi nota de un capítulo que ya terminé
create or replace function public.juntos_nota(p_id uuid, p_clave text, p_cap int, p_texto text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare l smallint := privado.juntos_lado(p_id, p_clave); t text := btrim(coalesce(p_texto, ''), E' \n\r\t');
begin
  if l is null then return null; end if;
  if t = '' then delete from privado.juntos_notas where juntos = p_id and lado = l and cap = p_cap; return privado.juntos_estado(p_id, l); end if;
  perform privado.juntos_puede();
  if char_length(t) > 500 then raise exception 'La nota es muy larga: caben 500 letras'; end if;
  if t ~* 'https?://|www\.|\.(com|net|org|app)\M' then raise exception 'Las notas no pueden llevar enlaces'; end if;
  if not exists (select 1 from privado.juntos_quien where juntos = p_id and lado = l and p_cap = any(leidos)) then raise exception 'Termina el capítulo para dejar tu nota'; end if;
  insert into privado.juntos_notas as n (juntos, lado, cap, texto) values (p_id, l, p_cap, t)
    on conflict (juntos, lado, cap) do update set texto = excluded.texto, creada = now();
  return privado.juntos_estado(p_id, l);
end $$;

-- salir borra todo: nombres, avance y notas de los dos
create or replace function public.juntos_salir(p_id uuid, p_clave text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if privado.juntos_lado(p_id, p_clave) is not null then delete from privado.juntos where id = p_id; end if;
end $$;

-- sale y no deja que esa cuenta vuelva a juntarse con la mía. Devuelve el número del bloqueo, para deshacerlo sin decir qué cuenta es
create or replace function public.juntos_bloquear(p_id uuid, p_clave text) returns uuid language plpgsql security definer set search_path = '' as $$
declare l smallint := privado.juntos_lado(p_id, p_clave); yo uuid; otro uuid; b uuid;
begin
  if l is null then return null; end if;
  select uid into yo from privado.juntos_quien where juntos = p_id and lado = l;
  select uid into otro from privado.juntos_quien where juntos = p_id and lado <> l;
  if otro is not null then
    insert into privado.juntos_bloqueos (de, a) values (yo, otro) on conflict (de, a) do update set creado = now() returning id into b;
  end if;
  delete from privado.juntos where id = p_id;
  return b;
end $$;
create or replace function public.juntos_desbloquear(p_bloqueo uuid) returns void language sql security definer set search_path = '' as $$
  delete from privado.juntos_bloqueos where id = p_bloqueo; -- el número solo lo sabe quien bloqueó
$$;

create or replace function public.juntos_reportar(p_id uuid, p_clave text, p_texto text) returns void language plpgsql security definer set search_path = '' as $$
declare l smallint := privado.juntos_lado(p_id, p_clave); yo privado.juntos_quien; o privado.juntos_quien;
begin
  select * into yo from privado.juntos_quien where juntos = p_id and lado = l;
  select * into o from privado.juntos_quien where juntos = p_id and lado <> l;
  if yo.uid is null or o.uid is null then raise exception 'Esta lectura ya no existe'; end if;
  if (select count(*) from privado.juntos_reportes where autor = yo.uid and creado > now() - interval '1 day') >= 5 then raise exception 'Ya nos llegaron tus reportes. Los vamos a revisar'; end if;
  insert into privado.juntos_reportes (obra, nombre, uid, autor, texto, notas)
    select j.obra, o.nombre, o.uid, yo.uid, btrim(left(coalesce(p_texto, ''), 1000)),
      (select coalesce(jsonb_agg(jsonb_build_object('cap', n.cap, 'texto', n.texto) order by n.cap), '[]'::jsonb) from privado.juntos_notas n where n.juntos = p_id and n.lado = o.lado and n.cap = any(yo.leidos))
    from privado.juntos j where j.id = p_id;
end $$;

-- ---------- Lo que usa quien revisa (#/revisar/juntos) ----------
create or replace function public.rev_juntos() returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform privado.solo_revisor(); perform privado.juntos_limpiar();
  return (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'obra', r.obra, 'nombre', r.nombre, 'texto', r.texto, 'notas', r.notas, 'creado', r.creado, 'resuelto', r.resuelto,
      'vetado', exists (select 1 from privado.juntos_vetados v where v.uid = r.uid)) order by r.creado desc), '[]'::jsonb)
    from (select * from privado.juntos_reportes order by resuelto is not null, creado desc limit 300) r);
end $$;
create or replace function public.rev_juntos_decidir(p_id bigint, p_que text) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid;
begin
  perform privado.solo_revisor();
  select uid into u from privado.juntos_reportes where id = p_id;
  if p_que = 'vetar' then
    insert into privado.juntos_vetados (uid) select u where u is not null on conflict do nothing;
    delete from privado.juntos where id in (select juntos from privado.juntos_quien where uid = u);
    update privado.juntos_reportes set resuelto = now() where id = p_id;
  elsif p_que = 'permitir' then delete from privado.juntos_vetados where uid = u;
  elsif p_que = 'borrar' then delete from privado.juntos_reportes where id = p_id;
  elsif p_que in ('resuelto', 'abierto') then update privado.juntos_reportes set resuelto = case when p_que = 'resuelto' then now() end where id = p_id;
  else raise exception 'No se reconoce %', p_que; end if;
end $$;

-- ---------- Permisos: solo las funciones públicas, y solo con sesión ----------
revoke execute on function privado.juntos_limpiar(), privado.juntos_lado(uuid, text), privado.juntos_nombre(text), privado.juntos_puede(), privado.juntos_estado(uuid, smallint) from public, anon, authenticated;
revoke execute on function public.juntos_crear(uuid, text, text, text, text), public.juntos_invitacion(text), public.juntos_unirse(text, text, text), public.juntos_al_dia(uuid, text, int, int[], boolean), public.juntos_nota(uuid, text, int, text),
  public.juntos_salir(uuid, text), public.juntos_bloquear(uuid, text), public.juntos_desbloquear(uuid), public.juntos_reportar(uuid, text, text), public.rev_juntos(), public.rev_juntos_decidir(bigint, text) from public, anon;
grant execute on function public.juntos_crear(uuid, text, text, text, text), public.juntos_invitacion(text), public.juntos_unirse(text, text, text), public.juntos_al_dia(uuid, text, int, int[], boolean), public.juntos_nota(uuid, text, int, text),
  public.juntos_salir(uuid, text), public.juntos_bloquear(uuid, text), public.juntos_desbloquear(uuid), public.juntos_reportar(uuid, text, text), public.rev_juntos(), public.rev_juntos_decidir(bigint, text) to authenticated;
