import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import type { InsurancePolicy, InsuranceType, PaymentFrequency } from '@/lib/types';

export function useInsurancePolicies(familyMemberId?: string) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: policies = [], isLoading, error } = useQuery({
    queryKey: ['insurance-policies', user?.id, familyMemberId],
    queryFn: async () => {
      if (!user) return [];
      
      let query = supabase
        .from('insurance_policies')
        .select(`
          *,
          family_member:family_members(*)
        `)
        .eq('owner_id', user.id);
      
      if (familyMemberId) {
        query = query.eq('family_member_id', familyMemberId);
      }
      
      const { data, error } = await query.order('next_due_date', { ascending: true });
      
      if (error) throw error;
      return data as InsurancePolicy[];
    },
    enabled: !!user,
  });

  const addPolicy = useMutation({
    mutationFn: async (policy: {
      family_member_id: string;
      policy_name: string;
      policy_number: string;
      insurance_type: InsuranceType;
      insurance_company: string;
      premium_amount: number;
      payment_frequency: PaymentFrequency;
      next_due_date: string;
      policy_start_date?: string;
      policy_end_date?: string;
      sum_assured?: number;
      notes?: string;
    }) => {
      if (!user) throw new Error('Not authenticated');
      
      const { data, error } = await supabase
        .from('insurance_policies')
        .insert({
          ...policy,
          owner_id: user.id,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['insurance-policies'] });
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
      toast({
        title: 'Policy Added',
        description: 'The insurance policy has been added successfully.',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to add policy. Please try again.',
        variant: 'destructive',
      });
    },
  });

  const updatePolicy = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<InsurancePolicy> & { id: string }) => {
      const { data, error } = await supabase
        .from('insurance_policies')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['insurance-policies'] });
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
      toast({
        title: 'Policy Updated',
        description: 'The insurance policy has been updated successfully.',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to update policy. Please try again.',
        variant: 'destructive',
      });
    },
  });

  const deletePolicy = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('insurance_policies')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['insurance-policies'] });
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
      toast({
        title: 'Policy Removed',
        description: 'The insurance policy has been removed.',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to remove policy. Please try again.',
        variant: 'destructive',
      });
    },
  });

  // Get upcoming due policies
  const upcomingDue = policies.filter(p => {
    if (!p.is_active) return false;
    const daysUntil = Math.ceil(
      (new Date(p.next_due_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
    );
    return daysUntil <= 30;
  });

  return {
    policies,
    upcomingDue,
    isLoading,
    error,
    addPolicy,
    updatePolicy,
    deletePolicy,
  };
}
