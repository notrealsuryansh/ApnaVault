import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFamilyMembers } from '@/hooks/useFamilyMembers';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, User, Phone, Mail, Calendar, Edit2, Trash2, Camera, Loader2 } from 'lucide-react';
import { RELATION_OPTIONS, maskAadhaar, maskPan, getAvatarColor } from '@/lib/types';
import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

export default function Family() {
  const { members, isLoading, addMember, deleteMember } = useFamilyMembers();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    full_name: '',
    relation: '',
    phone: '',
    email: '',
    aadhaar_number: '',
    pan_number: '',
    date_of_birth: '',
  });

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageFile) return;

    let profile_photo_url = null;

    try {
      const fileExt = imageFile.name.split('.').pop();
      const fileName = `${user?.id}/${Date.now()}.${fileExt}`;
      const filePath = `family-members/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, imageFile);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      profile_photo_url = publicUrl;

      await addMember.mutateAsync({
        ...formData,
        profile_photo_url,
      });

      setFormData({ full_name: '', relation: '', phone: '', email: '', aadhaar_number: '', pan_number: '', date_of_birth: '' });
      setImageFile(null);
      setImagePreview(null);
      setIsDialogOpen(false);
    } catch (error) {
      console.error('Error adding member:', error);
    }
  };

  if (isLoading) {
    return <div className="text-center py-12"><p className="text-muted-foreground text-lg">Loading...</p></div>;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Family Members</h1>
          <p className="text-muted-foreground text-lg">Manage your family profiles</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button size="lg" className="gap-2 h-14 px-6 text-lg">
              <Plus className="w-5 h-5" /> Add Member
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-2xl">Add Family Member</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-5 pt-4">
              <div className="flex flex-col items-center justify-center space-y-4 mb-6">
                <div className="relative group">
                  <div className="w-32 h-32 rounded-3xl bg-muted flex items-center justify-center overflow-hidden border-2 border-dashed border-primary/20 group-hover:border-primary/50 transition-colors">
                    {imagePreview ? (
                      <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <Camera className="w-10 h-10 text-muted-foreground opacity-50" />
                    )}
                  </div>
                  <label className="absolute inset-0 cursor-pointer flex items-center justify-center bg-black/0 group-hover:bg-black/20 transition-all rounded-3xl">
                    <input type="file" className="hidden" accept="image/*" onChange={handleImageChange} required />
                    {!imagePreview && <span className="sr-only">Upload Photo</span>}
                  </label>
                </div>
                <div className="text-center">
                  <p className="text-sm font-bold text-primary">Upload Profile Pic *</p>
                  <p className="text-xs text-muted-foreground">Compulsory for family identification</p>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-base">Full Name *</Label>
                <Input value={formData.full_name} onChange={(e) => setFormData({ ...formData, full_name: e.target.value })} className="h-12 text-lg" required />
              </div>
              <div className="space-y-2">
                <Label className="text-base">Relation *</Label>
                <Select value={formData.relation} onValueChange={(v) => setFormData({ ...formData, relation: v })} required>
                  <SelectTrigger className="h-12 text-lg"><SelectValue placeholder="Select relation" /></SelectTrigger>
                  <SelectContent>
                    {RELATION_OPTIONS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-base">Phone</Label>
                  <Input value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="h-12" />
                </div>
                <div className="space-y-2">
                  <Label className="text-base">Date of Birth</Label>
                  <Input type="date" value={formData.date_of_birth} onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })} className="h-12" />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-base">Email</Label>
                <Input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="h-12" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-base">Aadhaar Number</Label>
                  <Input value={formData.aadhaar_number} onChange={(e) => setFormData({ ...formData, aadhaar_number: e.target.value })} className="h-12" placeholder="12 digits" maxLength={12} />
                </div>
                <div className="space-y-2">
                  <Label className="text-base">PAN Number</Label>
                  <Input value={formData.pan_number} onChange={(e) => setFormData({ ...formData, pan_number: e.target.value.toUpperCase() })} className="h-12" placeholder="10 characters" maxLength={10} />
                </div>
              </div>
              <Button type="submit" className="w-full h-14 text-lg bg-gradient-primary" disabled={addMember.isPending || !imageFile}>
                {addMember.isPending ? (
                  <><Loader2 className="w-5 h-5 animate-spin mr-2" /> Adding...</>
                ) : 'Add Member'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {members.length === 0 ? (
        <Card className="text-center py-16">
          <CardContent>
            <User className="w-20 h-20 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-2xl font-semibold mb-2">No Family Members Yet</h3>
            <p className="text-muted-foreground text-lg">Add your first family member to get started.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6 stagger-children">
          {members.map((member, index) => (
            <Card
              key={member.id}
              className="card-interactive overflow-hidden cursor-pointer"
              onClick={() => navigate(`/family/${member.id}`)}
            >
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className="relative flex-shrink-0">
                    <Avatar className="w-16 h-16 rounded-2xl shadow-sm">
                      <AvatarImage src={member.profile_photo_url || ''} className="object-cover" />
                      <AvatarFallback className={`rounded-2xl ${getAvatarColor(index)} text-white font-bold text-xl`}>
                        {member.full_name.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-xl font-bold truncate group-hover:text-primary transition-colors">{member.full_name}</h3>
                    <p className="text-primary font-bold uppercase text-xs tracking-wider">{member.relation}</p>
                  </div>
                </div>
                <div className="mt-6 space-y-3 text-base">
                  {member.phone && (
                    <div className="flex items-center gap-3 text-muted-foreground font-medium">
                      <Phone className="w-5 h-5 opacity-50" /> {member.phone}
                    </div>
                  )}
                  {member.email && (
                    <div className="flex items-center gap-3 text-muted-foreground truncate font-medium">
                      <Mail className="w-5 h-5 opacity-50" /> {member.email}
                    </div>
                  )}
                  {member.date_of_birth && (
                    <div className="flex items-center gap-3 text-muted-foreground font-medium">
                      <Calendar className="w-5 h-5 opacity-50" /> {format(new Date(member.date_of_birth), 'dd MMM yyyy')}
                    </div>
                  )}
                </div>
                {(member.aadhaar_number || member.pan_number) && (
                  <div className="mt-4 pt-4 border-t border-border grid grid-cols-2 gap-3 text-sm">
                    {member.aadhaar_number && (
                      <div><p className="text-xs font-bold text-muted-foreground uppercase opacity-60">Aadhaar</p><p className="font-mono sensitive-mask font-bold">{maskAadhaar(member.aadhaar_number)}</p></div>
                    )}
                    {member.pan_number && (
                      <div><p className="text-xs font-bold text-muted-foreground uppercase opacity-60">PAN</p><p className="font-mono sensitive-mask font-bold">{maskPan(member.pan_number)}</p></div>
                    )}
                  </div>
                )}
                <div className="mt-6 flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1 h-11 font-bold group-hover:bg-primary group-hover:text-white transition-all">
                    View Details
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-11 w-11 p-0 text-destructive hover:text-destructive hover:bg-destructive/5"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteMember.mutate(member.id);
                    }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
