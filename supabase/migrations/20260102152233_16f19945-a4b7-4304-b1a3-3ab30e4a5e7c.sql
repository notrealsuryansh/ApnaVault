-- Create profiles table for the single owner
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  pin_code TEXT, -- For app lock feature
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Profile policies - owner can only see their own profile
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Create family_members table
CREATE TABLE public.family_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  full_name TEXT NOT NULL,
  relation TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  aadhaar_number TEXT, -- Will be encrypted
  pan_number TEXT, -- Will be encrypted
  date_of_birth DATE,
  profile_photo_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on family_members
ALTER TABLE public.family_members ENABLE ROW LEVEL SECURITY;

-- Family members policies - only owner can CRUD
CREATE POLICY "Owner can view family members" ON public.family_members
  FOR SELECT USING (auth.uid() = owner_id);

CREATE POLICY "Owner can insert family members" ON public.family_members
  FOR INSERT WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Owner can update family members" ON public.family_members
  FOR UPDATE USING (auth.uid() = owner_id);

CREATE POLICY "Owner can delete family members" ON public.family_members
  FOR DELETE USING (auth.uid() = owner_id);

-- Create document types enum
CREATE TYPE public.document_type AS ENUM (
  'aadhaar',
  'pan',
  'insurance_policy',
  'driving_license',
  'vehicle_rc',
  'medical_report',
  'birth_certificate',
  'passport',
  'other'
);

-- Create documents table
CREATE TABLE public.documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  family_member_id UUID REFERENCES public.family_members(id) ON DELETE CASCADE NOT NULL,
  document_type public.document_type NOT NULL,
  document_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_size INTEGER,
  uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  notes TEXT
);

-- Enable RLS on documents
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

-- Documents policies
CREATE POLICY "Owner can view documents" ON public.documents
  FOR SELECT USING (auth.uid() = owner_id);

CREATE POLICY "Owner can insert documents" ON public.documents
  FOR INSERT WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Owner can update documents" ON public.documents
  FOR UPDATE USING (auth.uid() = owner_id);

CREATE POLICY "Owner can delete documents" ON public.documents
  FOR DELETE USING (auth.uid() = owner_id);

-- Create insurance types enum
CREATE TYPE public.insurance_type AS ENUM (
  'life_insurance',
  'health_insurance',
  'vehicle_insurance',
  'home_insurance',
  'travel_insurance',
  'other'
);

-- Create payment frequency enum
CREATE TYPE public.payment_frequency AS ENUM (
  'monthly',
  'quarterly',
  'half_yearly',
  'yearly',
  'one_time'
);

-- Create insurance_policies table
CREATE TABLE public.insurance_policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  family_member_id UUID REFERENCES public.family_members(id) ON DELETE CASCADE NOT NULL,
  policy_name TEXT NOT NULL,
  policy_number TEXT NOT NULL,
  insurance_type public.insurance_type NOT NULL,
  insurance_company TEXT NOT NULL,
  premium_amount DECIMAL(12, 2) NOT NULL,
  payment_frequency public.payment_frequency NOT NULL,
  next_due_date DATE NOT NULL,
  policy_start_date DATE,
  policy_end_date DATE,
  sum_assured DECIMAL(15, 2),
  policy_document_url TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on insurance_policies
ALTER TABLE public.insurance_policies ENABLE ROW LEVEL SECURITY;

-- Insurance policies
CREATE POLICY "Owner can view policies" ON public.insurance_policies
  FOR SELECT USING (auth.uid() = owner_id);

CREATE POLICY "Owner can insert policies" ON public.insurance_policies
  FOR INSERT WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Owner can update policies" ON public.insurance_policies
  FOR UPDATE USING (auth.uid() = owner_id);

CREATE POLICY "Owner can delete policies" ON public.insurance_policies
  FOR DELETE USING (auth.uid() = owner_id);

-- Create reminder status enum
CREATE TYPE public.reminder_status AS ENUM (
  'pending',
  'sent',
  'acknowledged',
  'missed'
);

-- Create reminders table
CREATE TABLE public.reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  policy_id UUID REFERENCES public.insurance_policies(id) ON DELETE CASCADE NOT NULL,
  reminder_date DATE NOT NULL,
  days_before INTEGER NOT NULL, -- 7, 3, 1, 0, -1 (after missed)
  status public.reminder_status DEFAULT 'pending',
  sent_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on reminders
ALTER TABLE public.reminders ENABLE ROW LEVEL SECURITY;

-- Reminders policies
CREATE POLICY "Owner can view reminders" ON public.reminders
  FOR SELECT USING (auth.uid() = owner_id);

CREATE POLICY "Owner can insert reminders" ON public.reminders
  FOR INSERT WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Owner can update reminders" ON public.reminders
  FOR UPDATE USING (auth.uid() = owner_id);

CREATE POLICY "Owner can delete reminders" ON public.reminders
  FOR DELETE USING (auth.uid() = owner_id);

-- Create payment history table
CREATE TABLE public.payment_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  policy_id UUID REFERENCES public.insurance_policies(id) ON DELETE CASCADE NOT NULL,
  amount_paid DECIMAL(12, 2) NOT NULL,
  payment_date DATE NOT NULL,
  payment_method TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on payment_history
ALTER TABLE public.payment_history ENABLE ROW LEVEL SECURITY;

-- Payment history policies
CREATE POLICY "Owner can view payment history" ON public.payment_history
  FOR SELECT USING (auth.uid() = owner_id);

CREATE POLICY "Owner can insert payment history" ON public.payment_history
  FOR INSERT WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Owner can update payment history" ON public.payment_history
  FOR UPDATE USING (auth.uid() = owner_id);

CREATE POLICY "Owner can delete payment history" ON public.payment_history
  FOR DELETE USING (auth.uid() = owner_id);

-- Create function to auto-create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', 'Family Owner'),
    NEW.email
  );
  RETURN NEW;
END;
$$;

-- Create trigger for new user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Add triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_family_members_updated_at
  BEFORE UPDATE ON public.family_members
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_insurance_policies_updated_at
  BEFORE UPDATE ON public.insurance_policies
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to generate reminders for a policy
CREATE OR REPLACE FUNCTION public.generate_policy_reminders()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  -- Delete existing pending reminders for this policy
  DELETE FROM public.reminders 
  WHERE policy_id = NEW.id AND status = 'pending';
  
  -- Create new reminders: 7 days, 3 days, 1 day before, on due date
  INSERT INTO public.reminders (owner_id, policy_id, reminder_date, days_before)
  VALUES 
    (NEW.owner_id, NEW.id, NEW.next_due_date - INTERVAL '7 days', 7),
    (NEW.owner_id, NEW.id, NEW.next_due_date - INTERVAL '3 days', 3),
    (NEW.owner_id, NEW.id, NEW.next_due_date - INTERVAL '1 day', 1),
    (NEW.owner_id, NEW.id, NEW.next_due_date, 0);
  
  RETURN NEW;
END;
$$;

-- Trigger to auto-generate reminders when policy is created or due date updated
CREATE TRIGGER generate_reminders_on_policy_change
  AFTER INSERT OR UPDATE OF next_due_date ON public.insurance_policies
  FOR EACH ROW 
  WHEN (NEW.is_active = TRUE)
  EXECUTE FUNCTION public.generate_policy_reminders();