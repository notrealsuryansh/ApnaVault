-- Create OTP Verifications table
CREATE TABLE IF NOT EXISTS public.otp_verifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL,
    code TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '10 minutes')
);

-- Index for faster lookups
CREATE INDEX IF NOT EXISTS idx_otp_email ON public.otp_verifications(email);

-- RLS: Security Definer functions will handle verification, but let's keep it safe
ALTER TABLE public.otp_verifications ENABLE ROW LEVEL SECURITY;

-- No one should read/write directly from front-end except via Edge Functions (which use Service Role)
