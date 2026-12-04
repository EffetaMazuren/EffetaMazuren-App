-- Implementos de tecnología que se le guardan al caminante al llegar
-- (teléfono, reloj, PC...). Se escribe en Retiro → Tabla.
alter table caminantes
  add column if not exists tecnologia_guardada text;

notify pgrst, 'reload schema';
