-- Create login_attempts table to track failed logins and enforce lockouts
CREATE TABLE IF NOT EXISTS public.login_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  attempt_count INTEGER DEFAULT 1,
  last_attempt TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  blocked_until TIMESTAMP WITH TIME ZONE,
  consecutive_blocks INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for quick lookups
CREATE INDEX IF NOT EXISTS idx_login_attempts_email ON public.login_attempts(email);

-- Enable RLS (Service role will manage this primarily, but let's be safe)
ALTER TABLE public.login_attempts ENABLE ROW LEVEL SECURITY;

-- Create vault_access table for sharing manager permissions
CREATE TABLE IF NOT EXISTS public.vault_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vault_owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  manager_email TEXT NOT NULL,
  access_level TEXT DEFAULT 'manage' CHECK (access_level IN ('view', 'manage')),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'revoked')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(vault_owner_id, manager_email)
);

-- Enable RLS on vault_access
ALTER TABLE public.vault_access ENABLE ROW LEVEL SECURITY;

-- Policies for vault_access
CREATE POLICY "Owners can manage their vault access grants" ON public.vault_access
  FOR ALL USING (auth.uid() = vault_owner_id);

CREATE POLICY "Managers can view shared access" ON public.vault_access
  FOR SELECT USING (
    manager_email = (SELECT email FROM auth.users WHERE id = auth.uid())
  );

-- Function to handle OTP expiration (Update existing if possible or ensure 2 mins)
-- We'll also add a trigger or just modify the Edge Function to set expires_at to NOW() + 2 minutes
-- For now, let's ensure the column exists (it should from previous steps)
-- And maybe a cleanup function

CREATE OR REPLACE FUNCTION public.cleanup_expired_otps()
RETURNS void AS $$
BEGIN
  DELETE FROM public.otp_verifications WHERE expires_at < NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
