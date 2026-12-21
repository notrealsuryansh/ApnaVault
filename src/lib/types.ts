export type InsuranceType = 'life_insurance' | 'health_insurance' | 'vehicle_insurance' | 'home_insurance' | 'travel_insurance' | 'other';
export type PaymentFrequency = 'monthly' | 'quarterly' | 'half_yearly' | 'yearly' | 'one_time';
export type DocumentType = 'aadhaar' | 'pan' | 'insurance_policy' | 'driving_license' | 'vehicle_rc' | 'medical_report' | 'birth_certificate' | 'passport' | 'other';
export type ReminderStatus = 'pending' | 'sent' | 'acknowledged' | 'missed';

export interface Profile {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  pin_code: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface FamilyMember {
  id: string;
  owner_id: string;
  full_name: string;
  relation: string;
  phone: string | null;
  email: string | null;
  aadhaar_number: string | null;
  pan_number: string | null;
  date_of_birth: string | null;
  profile_photo_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Document {
  id: string;
  owner_id: string;
  family_member_id: string;
  document_type: DocumentType;
  document_name: string;
  file_url: string;
  file_size: number | null;
  uploaded_at: string;
  notes: string | null;
}

export interface InsurancePolicy {
  id: string;
  owner_id: string;
  family_member_id: string;
  policy_name: string;
  policy_number: string;
  insurance_type: InsuranceType;
  insurance_company: string;
  premium_amount: number;
  payment_frequency: PaymentFrequency;
  next_due_date: string;
  policy_start_date: string | null;
  policy_end_date: string | null;
  sum_assured: number | null;
  policy_document_url: string | null;
  is_active: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
  family_member?: FamilyMember;
}

export interface Reminder {
  id: string;
  owner_id: string;
  policy_id: string;
  reminder_date: string;
  days_before: number;
  status: ReminderStatus;
  sent_at: string | null;
  created_at: string;
  policy?: InsurancePolicy;
}

export interface PaymentHistory {
  id: string;
  owner_id: string;
  policy_id: string;
  amount_paid: number;
  payment_date: string;
  payment_method: string | null;
  notes: string | null;
  created_at: string;
}

// Helper types
export const RELATION_OPTIONS = [
  'Self',
  'Spouse',
  'Father',
  'Mother',
  'Son',
  'Daughter',
  'Brother',
  'Sister',
  'Grandfather',
  'Grandmother',
  'Uncle',
  'Aunt',
  'Cousin',
  'Other'
] as const;

export const INSURANCE_TYPE_LABELS: Record<InsuranceType, string> = {
  life_insurance: 'Life Insurance',
  health_insurance: 'Health Insurance',
  vehicle_insurance: 'Vehicle Insurance',
  home_insurance: 'Home Insurance',
  travel_insurance: 'Travel Insurance',
  other: 'Other'
};

export const PAYMENT_FREQUENCY_LABELS: Record<PaymentFrequency, string> = {
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  half_yearly: 'Half Yearly',
  yearly: 'Yearly',
  one_time: 'One Time'
};

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  aadhaar: 'Aadhaar Card',
  pan: 'PAN Card',
  insurance_policy: 'Insurance Policy',
  driving_license: 'Driving License',
  vehicle_rc: 'Vehicle RC',
  medical_report: 'Medical Report',
  birth_certificate: 'Birth Certificate',
  passport: 'Passport',
  other: 'Other'
};

// Avatar color helper
export const getAvatarColor = (index: number): string => {
  const colors = ['avatar-blue', 'avatar-purple', 'avatar-pink', 'avatar-orange', 'avatar-green'];
  return colors[index % colors.length];
};

// Mask sensitive data
export const maskAadhaar = (aadhaar: string | null): string => {
  if (!aadhaar) return '••••-••••-••••';
  return `••••-••••-${aadhaar.slice(-4)}`;
};

export const maskPan = (pan: string | null): string => {
  if (!pan) return '••••••••••';
  return `••••••${pan.slice(-4)}`;
};

// Format currency
export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

// Days until due date
export const getDaysUntilDue = (dueDate: string): number => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDate);
  due.setHours(0, 0, 0, 0);
  const diffTime = due.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

// Get reminder urgency class
export const getReminderUrgencyClass = (daysUntil: number): string => {
  if (daysUntil < 0) return 'reminder-urgent';
  if (daysUntil <= 3) return 'reminder-warning';
  return 'reminder-normal';
};
