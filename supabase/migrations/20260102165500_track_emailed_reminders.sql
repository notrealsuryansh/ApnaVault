-- Add is_emailed column to reminders
ALTER TABLE public.reminders ADD COLUMN is_emailed BOOLEAN DEFAULT FALSE;

-- Update RLS if needed (usually columns are covered by table-level RLS)
