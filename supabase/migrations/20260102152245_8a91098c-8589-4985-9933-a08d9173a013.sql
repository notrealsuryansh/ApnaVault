-- Fix the function search path issue
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Create storage bucket for family documents
INSERT INTO storage.buckets (id, name, public)
VALUES ('family-documents', 'family-documents', false);

-- Storage policies for family documents bucket
CREATE POLICY "Owner can upload documents"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'family-documents' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Owner can view own documents"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'family-documents' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Owner can delete own documents"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'family-documents' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Owner can update own documents"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'family-documents' AND auth.uid()::text = (storage.foldername(name))[1]);