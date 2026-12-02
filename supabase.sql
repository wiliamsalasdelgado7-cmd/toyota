-- MiNube: tabla + bucket + políticas RLS (solo rol authenticated)
-- Se puede ejecutar TODAS las veces que quieras: primero borra lo anterior y luego lo crea de nuevo.
-- Ejecutar completo en Supabase → SQL Editor → New query → Run

-- ============================================================
-- 0) LIMPIEZA: borra lo que exista de ejecuciones anteriores
-- ============================================================

-- Políticas de Storage (viven en storage.objects, por eso se borran aparte)
drop policy if exists "subir a mi carpeta"   on storage.objects;
drop policy if exists "borrar de mi carpeta" on storage.objects;

-- Tabla (cascade se lleva también sus políticas y dependencias)
drop table if exists public.archivos cascade;

-- OJO con el bucket: Supabase NO permite borrar buckets ni archivos con SQL
-- (lo bloquea para no dejar archivos huérfanos). Por eso el paso 2 lo vuelve a
-- configurar. Si además quieres vaciarlo: Storage → archivos → seleccionar todo → Delete,
-- o eliminar el bucket desde el panel y volver a ejecutar este script.

-- ============================================================
-- 1) TABLA con los DATOS de cada imagen (la imagen en sí va en Storage)
-- ============================================================
create table public.archivos (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  titulo      text not null,
  ruta        text not null,      -- ruta dentro del bucket: id_usuario/imagen.ext
  tipo        text,               -- image/png, image/jpeg, image/webp
  created_at  timestamptz not null default now()
);

alter table public.archivos enable row level security;

create policy "ver mis archivos"
  on public.archivos for select to authenticated
  using (auth.uid() = user_id);

create policy "registrar mis archivos"
  on public.archivos for insert to authenticated
  with check (auth.uid() = user_id);

create policy "borrar mis archivos"
  on public.archivos for delete to authenticated
  using (auth.uid() = user_id);

-- ============================================================
-- 2) BUCKET público de lectura, SOLO IMÁGENES y máximo 2 MB
--    (si ya existe, se vuelve a configurar con estos valores)
-- ============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('archivos', 'archivos', true, 2097152,
        array['image/png','image/jpeg','image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ============================================================
-- 3) POLÍTICAS de Storage: solo un usuario authenticated sube o borra
--    dentro de SU carpeta (la primera carpeta de la ruta es su id)
-- ============================================================
create policy "subir a mi carpeta"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'archivos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "borrar de mi carpeta"
  on storage.objects for delete to authenticated
  using (bucket_id = 'archivos' and (storage.foldername(name))[1] = auth.uid()::text);
