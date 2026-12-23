-- Pa'leer · Historias de creadores: envíos, revisión y obras publicadas
-- Se puede correr de nuevo sin romper nada. Requiere supabase.sql (cuentas anónimas).
--
-- Cómo se protege:
--  · Nadie lee ni escribe `historias` directo: todo pasa por las funciones de abajo.
--  · El creador demuestra que la historia es suya con una clave que se crea en su celular (aquí solo queda la huella).
--  · Quien revisa entra con una clave larga. En este repositorio, que es público, NO va ni la clave ni su huella:
--      insert into privado.clave_revisor (huella) values ('<sha256 de la clave, en hexadecimal>');
--    Para quitarle el acceso a todos los celulares: delete from privado.revisores;
--  · Nada sale al público sin rev_decidir(..., 'aprobada'), y solo la versión que se revisó.

create schema if not exists privado;
revoke all on schema privado from public, anon, authenticated;

create table if not exists privado.clave_revisor (huella text primary key);
create table if not exists privado.revisores (
  uid uuid primary key references auth.users on delete cascade,
  desde timestamptz not null default now()
);

-- ---------- Tablas ----------
create table if not exists public.historias (
  id uuid primary key,
  clave text not null,                      -- huella de la clave del creador
  autor uuid references auth.users on delete set null, -- la cuenta anónima que la maneja ahora
  autor_pub text not null,                  -- identificador público del creador (sale de su clave de autor)
  estado text not null default 'subiendo' check (estado in ('subiendo', 'pendiente', 'cambios', 'aprobada', 'rechazada', 'retirada')),
  version int not null default 1,
  datos jsonb not null,
  capitulos jsonb not null,
  nota text not null default '',            -- lo que quien revisa le dice al creador
  obra text unique,                         -- id público, desde la primera aprobación
  creada timestamptz not null default now(),
  cambiada timestamptz not null default now(),
  enviada timestamptz,
  revisada timestamptz
);
create index if not exists historias_estado on public.historias (estado, enviada);
create index if not exists historias_autor on public.historias (autor);
alter table public.historias enable row level security;
revoke all on public.historias from anon, authenticated;

create table if not exists public.publicadas (
  obra text primary key check (obra ~ '^[a-z0-9-]{2,60}$'),
  historia uuid not null unique references public.historias on delete cascade,
  autor_pub text not null,
  edicion int not null,
  datos jsonb not null,                     -- ficha y lista de capítulos; nunca el correo del creador
  paginas text[] not null default '{}',
  creada timestamptz not null default now(),
  actualizada timestamptz not null default now()
);
create table if not exists public.publicadas_textos (
  obra text not null references public.publicadas on delete cascade,
  n int not null, t text not null, texto text not null,
  primary key (obra, n)
);
alter table public.publicadas enable row level security;
alter table public.publicadas_textos enable row level security;
drop policy if exists "ver publicadas" on public.publicadas;
create policy "ver publicadas" on public.publicadas for select using (true);
drop policy if exists "ver textos" on public.publicadas_textos;
create policy "ver textos" on public.publicadas_textos for select using (true);
revoke all on public.publicadas, public.publicadas_textos from anon, authenticated;
grant select on public.publicadas, public.publicadas_textos to anon, authenticated;

create table if not exists public.reportes_obra (
  id bigint generated always as identity primary key,
  obra text not null references public.publicadas on delete cascade,
  motivo text not null check (motivo in ('copia', 'indebido', 'otro')),
  texto text not null default '' check (char_length(texto) <= 1000),
  autor uuid not null references auth.users on delete cascade,
  creado timestamptz not null default now(),
  unique (obra, autor)
);
alter table public.reportes_obra enable row level security;
revoke all on public.reportes_obra from anon, authenticated;

-- ---------- Piezas internas ----------
create or replace function privado.huella(x text) returns text language sql immutable set search_path = '' as $$
  select encode(sha256(convert_to(x, 'UTF8')), 'hex');
$$;
create or replace function privado.es_revisor() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from privado.revisores where uid = auth.uid());
$$;
create or replace function privado.solo_revisor() returns void language plpgsql stable security definer set search_path = '' as $$
begin if not privado.es_revisor() then raise exception 'No tienes permiso' using errcode = '42501'; end if; end $$;
create or replace function privado.paginas(d jsonb, c jsonb) returns setof text language sql immutable set search_path = '' as $$
  select distinct p from (
    select jsonb_array_elements_text(coalesce(x -> 'paginas', '[]'::jsonb)) p from jsonb_array_elements(c) x
    union all select d ->> 'portada') t where p is not null;
$$;
create or replace function privado.faltan(h public.historias) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(p), '[]'::jsonb) from privado.paginas(h.datos, h.capitulos) p
  where not exists (select 1 from storage.objects o where o.bucket_id = 'historias' and o.name = h.id::text || '/' || p);
$$;
create or replace function privado.espacio() returns bigint language sql stable security definer set search_path = '' as $$
  select coalesce(sum((metadata ->> 'size')::bigint), 0)::bigint from storage.objects where bucket_id in ('historias', 'portadas');
$$;
-- La historia, si la clave es la del creador. De paso queda a nombre de la cuenta de este celular.
create or replace function privado.mia(p_id uuid, p_clave text) returns public.historias language plpgsql security definer set search_path = '' as $$
declare h public.historias;
begin
  if auth.uid() is null then raise exception 'Sin sesión' using errcode = '42501'; end if;
  update public.historias set autor = auth.uid() where id = p_id and clave = privado.huella(p_clave) returning * into h;
  if h.id is null then raise exception 'No encontramos esa historia' using errcode = 'P0002'; end if;
  return h;
end $$;
-- Solo pasan los campos conocidos, con su tamaño máximo
create or replace function privado.limpiar(d jsonb) returns jsonb language plpgsql immutable set search_path = '' as $$
declare r jsonb;
begin
  r := jsonb_build_object(
    'titulo', left(btrim(d ->> 'titulo'), 120), 'sinopsis', left(btrim(d ->> 'sinopsis'), 1200),
    'tipo', d ->> 'tipo', 'clase', d ->> 'clase', 'dir', case when d ->> 'dir' = 'rtl' then 'rtl' else 'ltr' end,
    'publico', case when d ->> 'publico' = '13' then '13' else 'todos' end,
    'generos', (select coalesce(jsonb_agg(left(g, 30)), '[]'::jsonb) from (select jsonb_array_elements_text(d -> 'generos') g limit 3) x),
    'nombre', left(btrim(d ->> 'nombre'), 80), 'pais', left(btrim(d ->> 'pais'), 60), 'bio', left(btrim(coalesce(d ->> 'bio', '')), 400),
    'enlace', case when d ->> 'enlace' ~ '^https://[^\s"<>]{3,250}$' then d ->> 'enlace' else '' end,
    'llave', case when d ->> 'llave' ~ '^[@A-Za-z0-9._+-]{3,80}$' then d ->> 'llave' else '' end,
    'contacto', left(btrim(d ->> 'contacto'), 160), 'portada', d ->> 'portada');
  if coalesce(r ->> 'titulo', '') = '' or coalesce(r ->> 'nombre', '') = '' or coalesce(r ->> 'pais', '') = '' or char_length(coalesce(r ->> 'sinopsis', '')) < 20
    or coalesce(r ->> 'contacto', '') !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' or jsonb_array_length(r -> 'generos') = 0 then raise exception 'Faltan datos de la historia'; end if;
  if not coalesce((r ->> 'tipo' = 'libro' and r ->> 'clase' = 'Novela') or (r ->> 'tipo' = 'comic' and r ->> 'clase' in ('Cómic', 'Manga', 'Manhwa')), false) then raise exception 'Tipo de historia desconocido'; end if;
  if coalesce(r ->> 'portada', '') !~ '^[a-z0-9]{6,30}\.(webp|jpg)$' then raise exception 'Falta la portada'; end if;
  return r;
end $$;
create or replace function privado.limpiar_capitulos(c jsonb, tipo text) returns jsonb language plpgsql immutable set search_path = '' as $$
declare r jsonb := '[]'::jsonb; x jsonb; t text; total int := 0;
begin
  if jsonb_typeof(c) is distinct from 'array' or jsonb_array_length(c) not between 1 and 300 then raise exception 'La historia debe tener entre 1 y 300 capítulos'; end if;
  if octet_length(c::text) > 5000000 then raise exception 'La historia es demasiado larga para un solo envío'; end if;
  for x in select * from jsonb_array_elements(c) loop
    t := left(btrim(coalesce(x ->> 't', '')), 120); if t = '' then raise exception 'Hay un capítulo sin título'; end if;
    if tipo = 'libro' then
      if btrim(coalesce(x ->> 'texto', ''), E' \n\t\r') = '' then raise exception 'El capítulo «%» está vacío', t; end if;
      r := r || jsonb_build_object('t', t, 'texto', x ->> 'texto');
    else
      if jsonb_typeof(x -> 'paginas') is distinct from 'array' or jsonb_array_length(x -> 'paginas') not between 1 and 200 then raise exception 'El capítulo «%» debe tener entre 1 y 200 páginas', t; end if;
      if exists (select 1 from jsonb_array_elements_text(x -> 'paginas') p where p !~ '^[a-z0-9]{6,30}\.(webp|jpg)$') then raise exception 'Hay una página con un nombre inválido'; end if;
      total := total + jsonb_array_length(x -> 'paginas');
      r := r || jsonb_build_object('t', t, 'paginas', x -> 'paginas');
    end if;
  end loop;
  if total > 600 then raise exception 'Son demasiadas páginas: el máximo por historia es 600'; end if;
  return r;
end $$;

-- ---------- Lo que usa el creador ----------
-- 1) guarda ficha y capítulos, y dice qué imágenes faltan por subir
create or replace function public.guardar_envio(p_id uuid, p_clave text, p_autor text, p_datos jsonb, p_capitulos jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare h public.historias; d jsonb; c jsonb;
begin
  if auth.uid() is null then raise exception 'Sin sesión' using errcode = '42501'; end if;
  if char_length(coalesce(p_clave, '')) < 20 or char_length(coalesce(p_autor, '')) < 20 then raise exception 'Clave inválida'; end if;
  d := privado.limpiar(p_datos); c := privado.limpiar_capitulos(p_capitulos, d ->> 'tipo');
  if exists (select 1 from public.historias where id = p_id) then
    h := privado.mia(p_id, p_clave);
    if h.datos ->> 'tipo' is not null and h.datos ->> 'tipo' <> d ->> 'tipo' then raise exception 'Una novela no puede pasar a cómic: crea otra historia'; end if;
  else
    if (select count(*) from public.historias where autor = auth.uid() and estado in ('subiendo', 'pendiente')) >= 5 then raise exception 'Ya tienes 5 historias en revisión. Espera la respuesta antes de enviar otra'; end if;
    if (select count(*) from public.historias where estado in ('subiendo', 'pendiente')) >= 300 then raise exception 'Tenemos muchas historias por revisar. Intenta de nuevo en unos días'; end if;
  end if;
  if d ->> 'tipo' = 'comic' and privado.espacio() > 900000000 then raise exception 'Por ahora no nos cabe otro cómic. Escríbenos a contacto@beltec.me'; end if;
  insert into public.historias as x (id, clave, autor, autor_pub, datos, capitulos)
    values (p_id, privado.huella(p_clave), auth.uid(), 'a-' || left(privado.huella(p_autor), 12), d, c)
    on conflict (id) do update set datos = excluded.datos, capitulos = excluded.capitulos, autor_pub = excluded.autor_pub, estado = 'subiendo', version = x.version + 1, cambiada = now()
    where x.clave = excluded.clave
    returning * into h;
  if h.id is null then raise exception 'No encontramos esa historia' using errcode = 'P0002'; end if;
  return jsonb_build_object('version', h.version, 'faltan', privado.faltan(h));
end $$;
-- 2) con todo arriba, pasa a revisión
create or replace function public.enviar_historia(p_id uuid, p_clave text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare h public.historias; f jsonb;
begin
  h := privado.mia(p_id, p_clave); f := privado.faltan(h);
  if jsonb_array_length(f) = 0 and h.estado = 'subiendo' then
    update public.historias set estado = 'pendiente', enviada = now(), nota = '' where id = p_id returning * into h;
  end if;
  return jsonb_build_object('estado', h.estado, 'version', h.version, 'faltan', f);
end $$;
-- Cómo van mis historias. p: [{"id": "...", "clave": "..."}]
create or replace function public.mis_historias(p jsonb) returns table (id uuid, estado text, version int, nota text, obra text, publicada boolean) language sql stable security definer set search_path = '' as $$
  select h.id, h.estado, h.version, h.nota, h.obra, exists (select 1 from public.publicadas x where x.historia = h.id)
  from jsonb_array_elements(p) e join public.historias h on h.id::text = e ->> 'id' and h.clave = privado.huella(e ->> 'clave');
$$;
-- Retirarla la quita de la app y borra lo que nos mandó. Devuelve las imágenes que faltan por borrar.
create or replace function public.retirar_historia(p_id uuid, p_clave text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare h public.historias;
begin
  h := privado.mia(p_id, p_clave);
  delete from public.publicadas where historia = p_id;
  update public.historias set estado = 'retirada', datos = jsonb_build_object('titulo', h.datos ->> 'titulo', 'tipo', h.datos ->> 'tipo', 'nombre', h.datos ->> 'nombre'), capitulos = '[]'::jsonb, nota = '', cambiada = now(), version = version + 1 where id = p_id;
  return (select coalesce(jsonb_agg(name), '[]'::jsonb) from storage.objects where bucket_id = 'historias' and name like p_id::text || '/%');
end $$;
create or replace function public.reportar_obra(p_obra text, p_motivo text, p_texto text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sin sesión' using errcode = '42501'; end if;
  insert into public.reportes_obra (obra, motivo, texto, autor) values (p_obra, p_motivo, left(btrim(coalesce(p_texto, '')), 1000), auth.uid())
    on conflict (obra, autor) do update set motivo = excluded.motivo, texto = excluded.texto, creado = now();
end $$;

-- ---------- Lo que usa quien revisa ----------
create or replace function public.entrar_revisor(p_clave text) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not exists (select 1 from privado.clave_revisor where huella = privado.huella(p_clave)) then return false; end if;
  insert into privado.revisores (uid) values (auth.uid()) on conflict do nothing;
  return true;
end $$;
create or replace function public.soy_revisor() returns boolean language sql stable security definer set search_path = '' as $$ select privado.es_revisor(); $$;
create or replace function public.salir_revisor() returns void language sql security definer set search_path = '' as $$ delete from privado.revisores where uid = auth.uid(); $$;
create or replace function public.rev_lista() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.solo_revisor();
  return jsonb_build_object('espacio', privado.espacio(),
    'historias', (select coalesce(jsonb_agg(jsonb_build_object('id', h.id, 'estado', h.estado, 'version', h.version, 'datos', h.datos, 'nota', h.nota, 'obra', h.obra, 'enviada', h.enviada, 'revisada', h.revisada,
        'caps', jsonb_array_length(h.capitulos), 'publicada', p.edicion, 'fichaPub', p.datos) order by h.enviada), '[]'::jsonb)
      from public.historias h left join public.publicadas p on p.historia = h.id where h.enviada is not null),
    'reportes', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'obra', r.obra, 'historia', p.historia, 'titulo', p.datos ->> 'titulo', 'motivo', r.motivo, 'texto', r.texto, 'creado', r.creado) order by r.creado), '[]'::jsonb)
      from public.reportes_obra r join public.publicadas p using (obra)));
end $$;
create or replace function public.rev_historia(p_id uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.solo_revisor();
  return (select jsonb_build_object('id', id, 'estado', estado, 'version', version, 'datos', datos, 'capitulos', capitulos, 'nota', nota, 'obra', obra, 'enviada', enviada) from public.historias where id = p_id);
end $$;
-- Aprobar exige la misma versión que se revisó: si el creador la cambió mientras tanto, no sale.
create or replace function public.rev_decidir(p_id uuid, p_version int, p_estado text, p_nota text, p_portada text default null) returns text language plpgsql security definer set search_path = '' as $$
declare h public.historias; o text; d jsonb;
begin
  perform privado.solo_revisor();
  select * into h from public.historias where id = p_id for update;
  if h.id is null then raise exception 'No existe'; end if;
  if p_estado = 'retirada' then
    delete from public.publicadas where historia = p_id;
    update public.historias set estado = 'retirada', nota = left(coalesce(p_nota, ''), 1000), revisada = now() where id = p_id;
    return h.obra;
  end if;
  if h.estado <> 'pendiente' or h.version <> p_version then raise exception 'El creador cambió la historia mientras la revisabas. Ábrela otra vez'; end if;
  if p_estado in ('cambios', 'rechazada') then
    update public.historias set estado = p_estado, nota = left(coalesce(p_nota, ''), 1000), revisada = now() where id = p_id;
    return h.obra;
  end if;
  if p_estado is distinct from 'aprobada' then raise exception 'Decisión desconocida'; end if;
  if jsonb_array_length(privado.faltan(h)) > 0 then raise exception 'Faltan imágenes de esta historia'; end if;
  if not exists (select 1 from storage.objects where bucket_id = 'portadas' and name = p_portada) then raise exception 'Falta publicar la portada'; end if;
  o := coalesce(h.obra, 'c-' || coalesce(nullif(btrim(left(regexp_replace(translate(lower(h.datos ->> 'titulo'), 'áéíóúüñàèìòùâêîôûäëïöç', 'aeiouunaeiouaeiouaeioc'), '[^a-z0-9]+', '-', 'g'), 40), '-'), '') || '-', '') || left(h.id::text, 6));
  d := (h.datos - 'contacto' - 'portada') || jsonb_build_object('portada', p_portada, 'anio', extract(year from h.creada at time zone 'America/Bogota')::int,
    'capitulos', (select jsonb_agg(case when x ? 'texto' then jsonb_build_object('t', x -> 't', 'n', array_length(regexp_split_to_array(btrim(x ->> 'texto', E' \n\t\r'), '\s+'), 1)) else x end order by i) from jsonb_array_elements(h.capitulos) with ordinality e(x, i)));
  insert into public.publicadas as z (obra, historia, autor_pub, edicion, datos, paginas)
    values (o, h.id, h.autor_pub, h.version, d, array(select jsonb_array_elements_text(coalesce(x -> 'paginas', '[]'::jsonb)) from jsonb_array_elements(h.capitulos) x))
    on conflict (obra) do update set autor_pub = excluded.autor_pub, edicion = excluded.edicion, datos = excluded.datos, paginas = excluded.paginas, actualizada = now();
  delete from public.publicadas_textos where obra = o;
  insert into public.publicadas_textos (obra, n, t, texto) select o, i - 1, x ->> 't', x ->> 'texto' from jsonb_array_elements(h.capitulos) with ordinality e(x, i) where x ? 'texto';
  update public.historias set estado = 'aprobada', nota = left(coalesce(p_nota, ''), 1000), obra = o, revisada = now() where id = p_id;
  return o;
end $$;
create or replace function public.rev_cerrar_reporte(p_id bigint) returns void language plpgsql security definer set search_path = '' as $$
begin perform privado.solo_revisor(); delete from public.reportes_obra where id = p_id; end $$;
-- Imágenes que ya no usa nadie: el panel las borra para no llenar el espacio gratis
create or replace function public.rev_sobrantes() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.solo_revisor();
  return jsonb_build_object(
    'historias', (select coalesce(jsonb_agg(o.name), '[]'::jsonb) from (
      select o.name from storage.objects o left join public.historias h on h.id::text = split_part(o.name, '/', 1) left join public.publicadas p on p.historia = h.id
      where o.bucket_id = 'historias' and not coalesce(split_part(o.name, '/', 2) = any (p.paginas), false)
        and (h.id is null or h.estado in ('rechazada', 'retirada') or (h.estado = 'subiendo' and h.cambiada < now() - interval '15 days')
          or (h.estado in ('aprobada', 'pendiente', 'cambios') and split_part(o.name, '/', 2) not in (select privado.paginas(h.datos, h.capitulos)))) limit 500) o),
    'portadas', (select coalesce(jsonb_agg(o.name), '[]'::jsonb) from storage.objects o
      where o.bucket_id = 'portadas' and o.created_at < now() - interval '1 hour' and not exists (select 1 from public.publicadas p where p.datos ->> 'portada' = o.name)));
end $$;

-- ---------- Imágenes ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('historias', 'historias', false, 2097152, array['image/webp', 'image/jpeg']),
  ('portadas', 'portadas', true, 1048576, array['image/webp', 'image/jpeg'])
  on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Solo se sube lo que está en la lista de una historia propia, mientras se está enviando
create or replace function public.img_subir(n text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.historias h where h.id::text = split_part(n, '/', 1) and h.autor = auth.uid() and h.estado = 'subiendo'
    and n = h.id::text || '/' || split_part(n, '/', 2) and split_part(n, '/', 2) in (select privado.paginas(h.datos, h.capitulos)));
$$;
create or replace function public.img_ver(n text) returns boolean language sql stable security definer set search_path = '' as $$
  select privado.es_revisor()
    or exists (select 1 from public.publicadas p where p.historia::text = split_part(n, '/', 1) and split_part(n, '/', 2) = any (p.paginas))
    or exists (select 1 from public.historias h where h.id::text = split_part(n, '/', 1) and h.autor = auth.uid());
$$;
create or replace function public.img_borrar(n text) returns boolean language sql stable security definer set search_path = '' as $$
  select privado.es_revisor() or exists (select 1 from public.historias h where h.id::text = split_part(n, '/', 1) and h.autor = auth.uid() and h.estado = 'retirada');
$$;
drop policy if exists "historias: subir" on storage.objects;
create policy "historias: subir" on storage.objects for insert to authenticated with check (bucket_id = 'historias' and public.img_subir(name));
drop policy if exists "historias: ver" on storage.objects;
create policy "historias: ver" on storage.objects for select to anon, authenticated using (bucket_id = 'historias' and public.img_ver(name));
drop policy if exists "historias: borrar" on storage.objects;
create policy "historias: borrar" on storage.objects for delete to authenticated using (bucket_id = 'historias' and public.img_borrar(name));
drop policy if exists "portadas: publicar" on storage.objects;
create policy "portadas: publicar" on storage.objects for insert to authenticated with check (bucket_id = 'portadas' and public.soy_revisor());
drop policy if exists "portadas: ver" on storage.objects;
create policy "portadas: ver" on storage.objects for select to authenticated using (bucket_id = 'portadas' and public.soy_revisor());
drop policy if exists "portadas: borrar" on storage.objects;
create policy "portadas: borrar" on storage.objects for delete to authenticated using (bucket_id = 'portadas' and public.soy_revisor());

-- ---------- Permisos ----------
revoke execute on all functions in schema privado from public, anon, authenticated;
revoke execute on function public.guardar_envio(uuid, text, text, jsonb, jsonb), public.enviar_historia(uuid, text), public.mis_historias(jsonb), public.retirar_historia(uuid, text), public.reportar_obra(text, text, text),
  public.entrar_revisor(text), public.salir_revisor(), public.soy_revisor(), public.rev_lista(), public.rev_historia(uuid), public.rev_decidir(uuid, int, text, text, text), public.rev_cerrar_reporte(bigint), public.rev_sobrantes(),
  public.img_subir(text), public.img_ver(text), public.img_borrar(text) from public, anon;
grant execute on function public.guardar_envio(uuid, text, text, jsonb, jsonb), public.enviar_historia(uuid, text), public.mis_historias(jsonb), public.retirar_historia(uuid, text), public.reportar_obra(text, text, text),
  public.entrar_revisor(text), public.salir_revisor(), public.soy_revisor(), public.rev_lista(), public.rev_historia(uuid), public.rev_decidir(uuid, int, text, text, text), public.rev_cerrar_reporte(bigint), public.rev_sobrantes(),
  public.img_subir(text), public.img_borrar(text) to authenticated;
grant execute on function public.img_ver(text) to anon, authenticated;
