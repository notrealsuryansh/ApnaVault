import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import type { Reminder, ReminderStatus } from '@/lib/types';

export function useReminders() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: reminders = [], isLoading, error } = useQuery({
    queryKey: ['reminders', user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from('reminders')
        .select(`
          *,
          policy:insurance_policies(
            *,
            family_member:family_members(*)
          )
        `)
        .eq('owner_id', user.id)
        .eq('status', 'pending')
        .order('reminder_date', { ascending: true });
      
      if (error) throw error;
      return data as Reminder[];
    },
    enabled: !!user,
  });

  const updateReminderStatus = useMutation({
    mutationFn: async ({ id, status, isEmailed }: { id: string; status: ReminderStatus; isEmailed?: boolean }) => {
      const updates: any = { status };
      if (status === 'sent') updates.sent_at = new Date().toISOString();
      if (isEmailed !== undefined) updates.is_emailed = isEmailed;

      const { data, error } = await supabase
        .from('reminders')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
    },
  });

  // Filter reminders by urgency
  const urgentReminders = reminders.filter(r => {
    const daysUntil = Math.ceil(
      (new Date(r.reminder_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
    );
    return daysUntil <= 0;
  });

  const upcomingReminders = reminders.filter(r => {
    const daysUntil = Math.ceil(
      (new Date(r.reminder_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
    );
    return daysUntil > 0 && daysUntil <= 7;
  });

  return {
    reminders: reminders as (Reminder & { is_emailed: boolean })[],
    urgentReminders: urgentReminders as (Reminder & { is_emailed: boolean })[],
    upcomingReminders: upcomingReminders as (Reminder & { is_emailed: boolean })[],
    isLoading,
    error,
    updateReminderStatus,
  };
}
