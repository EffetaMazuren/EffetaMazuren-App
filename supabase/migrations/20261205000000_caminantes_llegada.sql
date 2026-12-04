-- Registro de llegada al retiro: el líder marca "Ya llegó" en
-- Retiro → Tabla. Se guarda si llegó y a qué hora.
alter table caminantes
  add column if not exists llego boolean not null default false,
  add column if not exists llego_at timestamptz;

notify pgrst, 'reload schema';
