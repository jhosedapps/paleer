-- Pa'leer · Estudio de grabación: las voces que se graban en el panel (#/revisar/estudio)
-- Se puede correr de nuevo sin romper nada. Requiere supabase.sql (cuentas anónimas) y creadores.sql (esquema privado y revisores).
--
--  · Los audios van en el espacio `estudio`, que es privado: solo los sube, oye y borra quien entró al panel con la clave.
--  · Nadie lee ni escribe la tabla directo: está en `privado`, que la API no muestra. Todo pasa por las funciones de abajo.
--  · Nada de esto sale al público. Aquí se guarda siempre la grabación original, sin limpiar.

create table if not exists privado.tomas (
  id uuid primary key,                       -- lo crea el celular: si reintenta por mala señal, no queda dos veces
  linea text not null check (linea ~ '^[a-z0-9-]{3,60}$'), -- el pedazo del guion (id en data/estudio.json)
  archivo text not null unique,              -- nombre en el espacio `estudio`
  datos jsonb not null default '{}'::jsonb,  -- personaje, texto que se leyó y medidas (duración, volumen, ruido)
  elegida boolean not null default false,    -- la que vale para ese pedazo
  creada timestamptz not null default now()
);
create index if not exists tomas_linea on privado.tomas (linea, creada);
create unique index if not exists tomas_elegida on privado.tomas (linea) where elegida;
alter table privado.tomas enable row level security;
revoke all on privado.tomas from public, anon, authenticated;

create or replace function public.rev_tomas() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.solo_revisor();
  return (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'linea', linea, 'archivo', archivo, 'datos', datos, 'elegida', elegida, 'creada', creada) order by creada), '[]'::jsonb) from privado.tomas);
end $$;
-- Con el audio ya subido, lo anota. La última que se guarda es la que vale.
create or replace function public.rev_toma_guardar(p_id uuid, p_linea text, p_archivo text, p_datos jsonb) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform privado.solo_revisor();
  if exists (select 1 from privado.tomas where id = p_id) then return; end if;
  if p_archivo !~ ('^' || p_id::text || '\.(webm|m4a|ogg)$') or not exists (select 1 from storage.objects where bucket_id = 'estudio' and name = p_archivo) then raise exception 'El audio no alcanzó a subir. Intenta otra vez'; end if;
  if jsonb_typeof(p_datos) is distinct from 'object' or char_length(p_datos::text) > 4000 then raise exception 'Datos inválidos'; end if;
  update privado.tomas set elegida = false where linea = p_linea and elegida;
  insert into privado.tomas (id, linea, archivo, datos, elegida) values (p_id, p_linea, p_archivo, p_datos, true);
end $$;
create or replace function public.rev_toma_elegir(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare l text;
begin
  perform privado.solo_revisor();
  select linea into l from privado.tomas where id = p_id;
  if l is null then raise exception 'Esa grabación ya no está'; end if;
  update privado.tomas set elegida = false where linea = l and elegida;
  update privado.tomas set elegida = true where id = p_id;
end $$;
-- El audio lo borra la app antes. Si era la que valía, queda la más nueva de las otras.
create or replace function public.rev_toma_borrar(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare t privado.tomas;
begin
  perform privado.solo_revisor();
  delete from privado.tomas where id = p_id returning * into t;
  if t.elegida then update privado.tomas set elegida = true where id = (select id from privado.tomas where linea = t.linea order by creada desc limit 1); end if;
end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('estudio', 'estudio', false, 10485760, array['audio/webm', 'audio/mp4', 'audio/ogg'])
  on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "estudio: subir" on storage.objects;
create policy "estudio: subir" on storage.objects for insert to authenticated with check (bucket_id = 'estudio' and public.soy_revisor());
drop policy if exists "estudio: oir" on storage.objects;
create policy "estudio: oir" on storage.objects for select to authenticated using (bucket_id = 'estudio' and public.soy_revisor());
drop policy if exists "estudio: borrar" on storage.objects;
create policy "estudio: borrar" on storage.objects for delete to authenticated using (bucket_id = 'estudio' and public.soy_revisor());

revoke execute on function public.rev_tomas(), public.rev_toma_guardar(uuid, text, text, jsonb), public.rev_toma_elegir(uuid), public.rev_toma_borrar(uuid) from public, anon;
grant execute on function public.rev_tomas(), public.rev_toma_guardar(uuid, text, text, jsonb), public.rev_toma_elegir(uuid), public.rev_toma_borrar(uuid) to authenticated;

-- ---------- Parte 2: cómo se une cada guion y si ya está listo para publicarse ----------
create table if not exists privado.guiones_voz (
  guion text primary key check (guion ~ '^[a-z0-9-]{3,60}$'),
  ajustes jsonb not null default '{}'::jsonb, -- pausas y fondo que escogió quien graba
  lista timestamptz,                          -- cuándo dijo que estaba listo para publicarse
  cambiada timestamptz not null default now()
);
alter table privado.guiones_voz enable row level security;
revoke all on privado.guiones_voz from public, anon, authenticated;
create or replace function public.rev_guiones_voz() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform privado.solo_revisor();
  return (select coalesce(jsonb_object_agg(guion, jsonb_build_object('ajustes', ajustes, 'lista', lista)), '{}'::jsonb) from privado.guiones_voz);
end $$;
create or replace function public.rev_guion_voz(p_guion text, p_ajustes jsonb, p_lista boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform privado.solo_revisor();
  if jsonb_typeof(p_ajustes) is distinct from 'object' or char_length(p_ajustes::text) > 1000 then raise exception 'Datos inválidos'; end if;
  insert into privado.guiones_voz (guion, ajustes, lista) values (p_guion, p_ajustes, case when p_lista then now() end)
    on conflict (guion) do update set ajustes = excluded.ajustes, lista = excluded.lista, cambiada = now();
end $$;
revoke execute on function public.rev_guiones_voz(), public.rev_guion_voz(text, jsonb, boolean) from public, anon;
grant execute on function public.rev_guiones_voz(), public.rev_guion_voz(text, jsonb, boolean) to authenticated;
