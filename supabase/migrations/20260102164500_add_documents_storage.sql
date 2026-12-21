-- Create documents bucket
INSERT INTO storage.buckets (id, name, public) 
VALUES ('family-documents', 'family-documents', false)
ON CONFLICT (id) DO NOTHING;

-- Set up RLS for documents bucket
-- Policy: Only owner can upload their documents
CREATE POLICY "Users can upload their own documents"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'family-documents' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- Policy: Only owner can view their documents
CREATE POLICY "Users can view their own documents"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'family-documents' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- Policy: Only owner can delete their documents
CREATE POLICY "Users can delete their own documents"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'family-documents' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- Policy: Only owner can update their documents
CREATE POLICY "Users can update their own documents"
ON storage.objects FOR UPDATE
TO authenticated
WITH CHECK (
  bucket_id = 'family-documents' AND
  (storage.foldername(name))[1] = auth.uid()::text
);
