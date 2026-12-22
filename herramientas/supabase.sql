-- Pa'leer · Comunidad (comentarios por capítulo, reportes y votaciones)
-- Pegar completo en Supabase → SQL Editor → Run. Se puede correr de nuevo sin romper nada.
-- Cuentas: anónimas (una por dispositivo). Activar en Authentication → Sign In / Providers → «Allow anonymous sign-ins».

-- ---------- Comentarios (solo obras del catálogo) ----------
create table if not exists public.comentarios (
  id bigint generated always as identity primary key,
  obra text not null check (obra ~ '^[a-z0-9-]{2,60}$'),
  cap int not null check (cap >= 0 and cap < 1000),
  autor uuid not null default auth.uid() references auth.users on delete cascade,
  apodo text not null check (char_length(apodo) between 2 and 24),
  texto text not null check (char_length(texto) between 1 and 500),
  spoiler boolean not null default false,
  reportes int not null default 0,
  oculto boolean not null default false,
  creado timestamptz not null default now()
);
create index if not exists comentarios_obra_cap on public.comentarios (obra, cap, creado desc);
alter table public.comentarios enable row level security;
drop policy if exists "ver comentarios" on public.comentarios;
create policy "ver comentarios" on public.comentarios for select using (not oculto);
drop policy if exists "comentar" on public.comentarios;
create policy "comentar" on public.comentarios for insert to authenticated
  with check (autor = auth.uid() and reportes = 0 and oculto = false);
drop policy if exists "borrar mis comentarios" on public.comentarios;
create policy "borrar mis comentarios" on public.comentarios for delete to authenticated using (autor = auth.uid());

-- Máximo un comentario cada 20 segundos por persona (contra spam)
create or replace function public.limitar_comentarios() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from comentarios where autor = new.autor and creado > now() - interval '20 seconds') then
    raise exception 'Espera unos segundos antes de comentar otra vez';
  end if;
  return new;
end $$;
drop trigger if exists limitar_comentarios on public.comentarios;
create trigger limitar_comentarios before insert on public.comentarios for each row execute function public.limitar_comentarios();

-- ---------- Reportes: con 3 reportes el comentario se oculta solo ----------
create table if not exists public.reportes (
  comentario bigint references public.comentarios on delete cascade,
  autor uuid not null default auth.uid() references auth.users on delete cascade,
  creado timestamptz not null default now(),
  primary key (comentario, autor)
);
alter table public.reportes enable row level security;
drop policy if exists "reportar" on public.reportes;
create policy "reportar" on public.reportes for insert to authenticated with check (autor = auth.uid());
create or replace function public.contar_reporte() returns trigger language plpgsql security definer set search_path = public as $$
begin
  update comentarios set reportes = reportes + 1, oculto = (reportes + 1 >= 3) where id = new.comentario;
  return new;
end $$;
drop trigger if exists contar_reporte on public.reportes;
create trigger contar_reporte after insert on public.reportes for each row execute function public.contar_reporte();

-- ---------- Votaciones: un voto por persona, se puede cambiar ----------
create table if not exists public.encuestas (
  id text primary key,
  pregunta text not null,
  opciones jsonb not null,
  abierta boolean not null default true,
  creada timestamptz not null default now()
);
alter table public.encuestas enable row level security;
drop policy if exists "ver encuestas" on public.encuestas;
create policy "ver encuestas" on public.encuestas for select using (true);

create table if not exists public.votos (
  encuesta text references public.encuestas on delete cascade,
  autor uuid not null default auth.uid() references auth.users on delete cascade,
  opcion int not null,
  creado timestamptz not null default now(),
  primary key (encuesta, autor)
);
alter table public.votos enable row level security;
create or replace function public.voto_valido(e text, o int) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from encuestas where id = e and abierta and o >= 0 and o < jsonb_array_length(opciones));
$$;
drop policy if exists "ver mi voto" on public.votos;
create policy "ver mi voto" on public.votos for select to authenticated using (autor = auth.uid());
drop policy if exists "votar" on public.votos;
create policy "votar" on public.votos for insert to authenticated with check (autor = auth.uid() and public.voto_valido(encuesta, opcion));
drop policy if exists "cambiar voto" on public.votos;
create policy "cambiar voto" on public.votos for update to authenticated using (autor = auth.uid()) with check (autor = auth.uid() and public.voto_valido(encuesta, opcion));

-- Resultados públicos sin mostrar quién votó
create or replace function public.resultados(e text) returns table (opcion int, votos bigint) language sql stable security definer set search_path = public as $$
  select opcion, count(*) from votos where encuesta = e group by opcion;
$$;
grant execute on function public.resultados(text) to anon, authenticated;

-- Primera votación (todas las obras son de dominio público)
insert into public.encuestas (id, pregunta, opciones) values (
  'clasico-enero-2027', '¿Qué clásico agregamos en enero?',
  '["María, de Jorge Isaacs (Colombia)", "Aves sin nido, de Clorinda Matto de Turner (Perú)", "Cumandá, de Juan León Mera (Ecuador)", "El matadero, de Esteban Echeverría (Argentina)"]'
) on conflict (id) do nothing;

-- ---------- Permisos (los proyectos nuevos de Supabase no los dan solos; RLS sigue mandando) ----------
grant usage on schema public to anon, authenticated;
grant select on public.comentarios, public.encuestas to anon, authenticated;
grant insert, delete on public.comentarios to authenticated;
grant insert on public.reportes to authenticated;
grant select, insert, update on public.votos to authenticated;

-- ---------- Impresiones de anuncios por obra/creador (para repartir ganancias) ----------
-- Solo obras del catálogo. Consulta del mes:
--   select obra, creador, tipo, count(*) from impresiones where creado >= date_trunc('month', now()) group by 1, 2, 3 order by 4 desc;
create table if not exists public.impresiones (
  id bigint generated always as identity primary key,
  obra text not null check (obra ~ '^[a-z0-9-]{2,60}$'),
  creador text check (creador is null or creador ~ '^[a-z0-9-]{2,60}$'),
  tipo text not null check (tipo in ('intersticial', 'bonificado', 'banner')),
  autor uuid not null default auth.uid() references auth.users on delete cascade,
  creado timestamptz not null default now()
);
alter table public.impresiones enable row level security;
drop policy if exists "registrar impresion" on public.impresiones;
create policy "registrar impresion" on public.impresiones for insert to authenticated with check (autor = auth.uid());
grant insert on public.impresiones to authenticated;
-- Contra trampas: máximo una impresión por persona cada 60 segundos
create or replace function public.limitar_impresiones() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from impresiones where autor = new.autor and creado > now() - interval '60 seconds') then
    raise exception 'Demasiado seguido';
  end if;
  return new;
end $$;
drop trigger if exists limitar_impresiones on public.impresiones;
create trigger limitar_impresiones before insert on public.impresiones for each row execute function public.limitar_impresiones();

-- ---------- Opiniones de los lectores (botón «Enviar comentarios») ----------
-- Privadas: la app solo puede ENVIAR; nadie puede leerlas con la clave pública.
-- Para leerlas: Table Editor → opiniones, o:  select creado, estrellas, tipo, texto, contacto, version from opiniones order by creado desc;
create table if not exists public.opiniones (
  id bigint generated always as identity primary key,
  autor uuid not null default auth.uid() references auth.users on delete cascade,
  tipo text not null check (tipo in ('idea', 'error', 'otro')),
  estrellas int check (estrellas between 1 and 5),
  texto text not null check (char_length(texto) between 3 and 1500),
  contacto text check (contacto is null or char_length(contacto) <= 120),
  version text check (char_length(version) <= 40),
  plataforma text check (plataforma in ('android', 'web')),
  creado timestamptz not null default now()
);
alter table public.opiniones enable row level security;
drop policy if exists "enviar opinion" on public.opiniones;
create policy "enviar opinion" on public.opiniones for insert to authenticated with check (autor = auth.uid());
grant insert on public.opiniones to authenticated;
-- Máximo una opinión por minuto por persona
create or replace function public.limitar_opiniones() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from opiniones where autor = new.autor and creado > now() - interval '60 seconds') then
    raise exception 'Espera un minuto antes de enviar otra opinión';
  end if;
  return new;
end $$;
drop trigger if exists limitar_opiniones on public.opiniones;
create trigger limitar_opiniones before insert on public.opiniones for each row execute function public.limitar_opiniones();
