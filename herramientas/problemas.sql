-- Pa'leer · «Contar un problema»: avisos de los lectores que se ven en el panel (#/revisar/problemas)
-- Se puede correr de nuevo sin romper nada. Requiere supabase.sql (cuentas anónimas) y creadores.sql (esquema privado y revisores).
--
--  · Nadie lee ni escribe la tabla directo: está en `privado`, que la API no muestra. Todo pasa por las funciones de abajo.
--  · Solo quien entró al panel con la clave puede leer, cerrar o borrar avisos.
--  · Los resueltos se borran a los 90 días, y todos al año: es lo que promete la política de privacidad.

create table if not exists privado.problemas (
  id uuid primary key,                       -- lo crea el celular: si reintenta por mala señal, no llega dos veces
  texto text not null check (char_length(texto) between 3 and 1500),
  contacto text not null default '' check (char_length(contacto) <= 120),
  datos jsonb not null default '{}'::jsonb,  -- dónde estaba y en qué celular; la app se lo muestra a la persona antes de enviar
  autor uuid references auth.users on delete set null,
  creado timestamptz not null default now(),
  resuelto timestamptz
);
create index if not exists problemas_creado on privado.problemas (creado desc);
create index if not exists problemas_autor on privado.problemas (autor, creado);
alter table privado.problemas enable row level security;
revoke all on privado.problemas from public, anon, authenticated;

create or replace function privado.limpiar_problemas() returns void language sql security definer set search_path = '' as $$
  delete from privado.problemas where resuelto < now() - interval '90 days' or creado < now() - interval '1 year';
$$;

create or replace function public.contar_problema(p_id uuid, p_texto text, p_contacto text, p_datos jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare t text := btrim(left(coalesce(p_texto, ''), 1500)); d jsonb := coalesce(p_datos, '{}'::jsonb);
begin
  if auth.uid() is null then raise exception 'Sin sesión' using errcode = '42501'; end if;
  if p_id is null or char_length(t) < 3 then raise exception 'Escribe un poco más'; end if;
  if exists (select 1 from privado.problemas where id = p_id) then return; end if;
  if jsonb_typeof(d) <> 'object' or char_length(d::text) > 3000 then d := '{}'::jsonb; end if;
  -- topes contra spam: por persona, y uno general porque las cuentas anónimas son gratis
  if (select count(*) from privado.problemas where autor = auth.uid() and creado > now() - interval '1 day') >= 10
    or (select count(*) from privado.problemas where creado > now() - interval '1 day') >= 300 then
    raise exception 'Hoy ya nos llegaron muchos avisos. Intenta mañana o escribe a contacto@beltec.me';
  end if;
  perform privado.limpiar_problemas();
  insert into privado.problemas (id, texto, contacto, datos, autor)
    values (p_id, t, btrim(left(coalesce(p_contacto, ''), 120)), d, auth.uid()) on conflict (id) do nothing;
end $$;

create or replace function public.rev_problemas() returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform privado.solo_revisor(); perform privado.limpiar_problemas();
  return (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'texto', texto, 'contacto', contacto, 'datos', datos, 'creado', creado, 'resuelto', resuelto) order by creado desc), '[]'::jsonb)
    from (select * from privado.problemas order by resuelto is not null, creado desc limit 300) p);
end $$;
create or replace function public.rev_problema(p_id uuid, p_que text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform privado.solo_revisor();
  if p_que = 'borrar' then delete from privado.problemas where id = p_id;
  elsif p_que in ('resuelto', 'abierto') then update privado.problemas set resuelto = case when p_que = 'resuelto' then now() end where id = p_id;
  else raise exception 'No se reconoce %', p_que; end if;
end $$;

revoke execute on function privado.limpiar_problemas() from public, anon, authenticated;
revoke execute on function public.contar_problema(uuid, text, text, jsonb), public.rev_problemas(), public.rev_problema(uuid, text) from public, anon;
grant execute on function public.contar_problema(uuid, text, text, jsonb), public.rev_problemas(), public.rev_problema(uuid, text) to authenticated;
