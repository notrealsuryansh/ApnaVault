import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import type { Document, DocumentType } from '@/lib/types';

export function useDocuments(familyMemberId?: string) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: documents = [], isLoading, error } = useQuery({
    queryKey: ['documents', user?.id, familyMemberId],
    queryFn: async () => {
      if (!user) return [];
      
      let query = supabase
        .from('documents')
        .select('*')
        .eq('owner_id', user.id)
        .order('uploaded_at', { ascending: false });
      
      if (familyMemberId) {
        query = query.eq('family_member_id', familyMemberId);
      }
      
      const { data, error } = await query;
      
      if (error) throw error;
      return data as Document[];
    },
    enabled: !!user,
  });

  const uploadDocument = useMutation({
    mutationFn: async ({ 
      file, 
      familyMemberId, 
      documentType, 
      documentName, 
      notes 
    }: { 
      file: File; 
      familyMemberId: string; 
      documentType: DocumentType; 
      documentName: string;
      notes?: string;
    }) => {
      if (!user) throw new Error('Not authenticated');
      
      // Upload file to storage
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${familyMemberId}/${Date.now()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('family-documents')
        .upload(fileName, file);
      
      if (uploadError) throw uploadError;
      
      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('family-documents')
        .getPublicUrl(fileName);
      
      // Save document record
      const { data, error } = await supabase
        .from('documents')
        .insert({
          owner_id: user.id,
          family_member_id: familyMemberId,
          document_type: documentType,
          document_name: documentName,
          file_url: fileName,
          file_size: file.size,
          notes,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      toast({
        title: 'Document Uploaded',
        description: 'The document has been uploaded successfully.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Upload Failed',
        description: 'Failed to upload document. Please try again.',
        variant: 'destructive',
      });
    },
  });

  const deleteDocument = useMutation({
    mutationFn: async ({ id, fileUrl }: { id: string; fileUrl: string }) => {
      // Delete from storage
      const { error: storageError } = await supabase.storage
        .from('family-documents')
        .remove([fileUrl]);
      
      if (storageError) throw storageError;
      
      // Delete record
      const { error } = await supabase
        .from('documents')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      toast({
        title: 'Document Deleted',
        description: 'The document has been deleted.',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to delete document. Please try again.',
        variant: 'destructive',
      });
    },
  });

  const getSignedUrl = async (filePath: string) => {
    const { data, error } = await supabase.storage
      .from('family-documents')
      .createSignedUrl(filePath, 3600); // 1 hour
    
    if (error) throw error;
    return data.signedUrl;
  };

  return {
    documents,
    isLoading,
    error,
    uploadDocument,
    deleteDocument,
    getSignedUrl,
  };
}
