import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import type { FamilyMember } from '@/lib/types';

export function useFamilyMembers() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: members = [], isLoading, error } = useQuery({
    queryKey: ['family-members', user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from('family_members')
        .select('*')
        .eq('owner_id', user.id)
        .order('created_at', { ascending: true });
      
      if (error) throw error;
      return data as FamilyMember[];
    },
    enabled: !!user,
  });

  const addMember = useMutation({
    mutationFn: async (member: Omit<FamilyMember, 'id' | 'owner_id' | 'created_at' | 'updated_at'>) => {
      if (!user) throw new Error('Not authenticated');
      
      const { data, error } = await supabase
        .from('family_members')
        .insert({
          ...member,
          owner_id: user.id,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['family-members'] });
      toast({
        title: 'Family Member Added',
        description: 'The family member has been added successfully.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: 'Failed to add family member. Please try again.',
        variant: 'destructive',
      });
    },
  });

  const updateMember = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<FamilyMember> & { id: string }) => {
      const { data, error } = await supabase
        .from('family_members')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['family-members'] });
      toast({
        title: 'Member Updated',
        description: 'The family member has been updated successfully.',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to update family member. Please try again.',
        variant: 'destructive',
      });
    },
  });

  const deleteMember = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('family_members')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['family-members'] });
      toast({
        title: 'Member Removed',
        description: 'The family member has been removed.',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to remove family member. Please try again.',
        variant: 'destructive',
      });
    },
  });

  return {
    members,
    isLoading,
    error,
    addMember,
    updateMember,
    deleteMember,
  };
}
