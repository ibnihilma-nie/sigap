-- Existing school seminars were listed in the parent portal.
ALTER TABLE sigap.materials ADD COLUMN IF NOT EXISTS audience text
  CHECK (audience IN ('siswa', 'keluarga'));
UPDATE sigap.materials SET audience = 'keluarga' WHERE seminar IS NOT NULL AND audience IS NULL;

-- Preserve existing rows and support a rolling update of the application.
ALTER TABLE sigap.schedules ALTER COLUMN token DROP NOT NULL;
