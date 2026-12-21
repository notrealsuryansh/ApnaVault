import { useParams, useNavigate } from 'react-router-dom';
import { useFamilyMembers } from '@/hooks/useFamilyMembers';
import { useDocuments } from '@/hooks/useDocuments';
import { useInsurancePolicies } from '@/hooks/useInsurancePolicies';
import { useReminders } from '@/hooks/useReminders';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    User,
    FileText,
    Shield,
    ArrowLeft,
    Phone,
    Mail,
    Calendar,
    Activity,
    Download,
    ExternalLink,
    Trash2,
    AlertTriangle,
    Clock,
    Lock,
    Edit2,
    Camera,
    Loader2,
    X
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RELATION_OPTIONS } from '@/lib/types';
import { useState, useEffect } from 'react';
import {
    formatCurrency,
    DOCUMENT_TYPE_LABELS,
    INSURANCE_TYPE_LABELS,
    getAvatarColor,
    maskAadhaar,
    maskPan
} from '@/lib/types';
import { format } from 'date-fns';

export default function MemberDetail() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { members, updateMember } = useFamilyMembers();
    const member = members.find(m => m.id === id);

    const { documents, isLoading: docsLoading, getSignedUrl, deleteDocument } = useDocuments(id);
    const { policies, isLoading: policiesLoading } = useInsurancePolicies(id);
    const { reminders } = useReminders();

    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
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

    useEffect(() => {
        if (member) {
            setFormData({
                full_name: member.full_name || '',
                relation: member.relation || '',
                phone: member.phone || '',
                email: member.email || '',
                aadhaar_number: member.aadhaar_number || '',
                pan_number: member.pan_number || '',
                date_of_birth: member.date_of_birth || '',
            });
            setImagePreview(member.profile_photo_url);
        }
    }, [member, isEditDialogOpen]);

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

    const handleEditSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!member) return;

        let profile_photo_url = member.profile_photo_url;

        try {
            if (imageFile) {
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
            }

            await updateMember.mutateAsync({
                id: member.id,
                ...formData,
                profile_photo_url,
            });

            setIsEditDialogOpen(false);
            setImageFile(null);
        } catch (error) {
            console.error('Error updating member:', error);
        }
    };

    const memberReminders = reminders.filter(r => r.policy?.family_member_id === id);

    if (!member) {
        return (
            <div className="text-center py-20">
                <h2 className="text-2xl font-bold">Member not found</h2>
                <Button onClick={() => navigate('/family')} className="mt-4">Back to Family</Button>
            </div>
        );
    }

    const handleDownload = async (fileUrl: string) => {
        try {
            const url = await getSignedUrl(fileUrl);
            window.open(url, '_blank');
        } catch (error) {
            console.error('Error downloading document:', error);
        }
    };

    return (
        <div className="space-y-6 animate-fade-in">
            <Button
                variant="ghost"
                onClick={() => navigate('/family')}
                className="gap-2 -ml-2 text-muted-foreground hover:text-foreground"
            >
                <ArrowLeft className="w-4 h-4" /> Back to Family
            </Button>

            {/* Profile Header */}
            <div className="flex flex-col md:flex-row items-start md:items-center gap-6 bg-card p-8 rounded-3xl border border-border shadow-sm relative overflow-hidden group">
                <div className="relative flex-shrink-0">
                    <Avatar className="w-24 h-24 rounded-3xl shadow-lg">
                        <AvatarImage src={member.profile_photo_url || ''} className="object-cover" />
                        <AvatarFallback className={`rounded-3xl ${getAvatarColor(members.indexOf(member))} text-white font-bold text-4xl`}>
                            {member.full_name.charAt(0)}
                        </AvatarFallback>
                    </Avatar>
                </div>
                <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-3">
                        <h1 className="text-4xl font-black tracking-tight">{member.full_name}</h1>
                        <span className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm font-bold uppercase tracking-wider">
                            {member.relation}
                        </span>
                    </div>
                    <div className="flex flex-wrap gap-4 text-muted-foreground pt-2">
                        {member.phone && <div className="flex items-center gap-1.5 font-medium"><Phone className="w-4 h-4" /> {member.phone}</div>}
                        {member.email && <div className="flex items-center gap-1.5 font-medium"><Mail className="w-4 h-4" /> {member.email}</div>}
                        {member.date_of_birth && <div className="flex items-center gap-1.5 font-medium"><Calendar className="w-4 h-4" /> {format(new Date(member.date_of_birth), 'dd MMM yyyy')}</div>}
                    </div>
                </div>
                <Button
                    onClick={() => setIsEditDialogOpen(true)}
                    className="absolute top-8 right-8 gap-2 bg-primary/10 text-primary hover:bg-primary hover:text-white transition-all rounded-2xl h-12"
                >
                    <Edit2 className="w-4 h-4" /> Edit Profile
                </Button>
            </div>

            <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto rounded-[2.5rem] border-none shadow-2xl p-10">
                    <DialogHeader>
                        <DialogTitle className="text-3xl font-black">Edit Member Profile</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleEditSubmit} className="space-y-6 pt-6">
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
                                    <input type="file" className="hidden" accept="image/*" onChange={handleImageChange} />
                                    <span className="sr-only">Change Photo</span>
                                </label>
                            </div>
                            <p className="text-sm font-bold text-primary">Change Profile Pic</p>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-base font-bold">Full Name *</Label>
                            <Input value={formData.full_name} onChange={(e) => setFormData({ ...formData, full_name: e.target.value })} className="h-14 text-lg rounded-2xl border-none bg-muted/50 font-medium" required />
                        </div>

                        <div className="space-y-2">
                            <Label className="text-base font-bold">Relation *</Label>
                            <Select value={formData.relation} onValueChange={(v) => setFormData({ ...formData, relation: v })} required>
                                <SelectTrigger className="h-14 text-lg rounded-2xl border-none bg-muted/50 font-medium">
                                    <SelectValue placeholder="Select relation" />
                                </SelectTrigger>
                                <SelectContent className="rounded-2xl border-none shadow-xl">
                                    {RELATION_OPTIONS.map((r) => <SelectItem key={r} value={r} className="rounded-xl font-medium">{r}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label className="text-base font-bold">Phone</Label>
                                <Input value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="h-14 text-lg rounded-2xl border-none bg-muted/50 font-medium" />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-base font-bold">Date of Birth</Label>
                                <Input type="date" value={formData.date_of_birth} onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })} className="h-14 text-lg rounded-2xl border-none bg-muted/50 font-medium" />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-base font-bold">Email</Label>
                            <Input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="h-14 text-lg rounded-2xl border-none bg-muted/50 font-medium" />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label className="text-base font-bold">Aadhaar Number</Label>
                                <Input value={formData.aadhaar_number} onChange={(e) => setFormData({ ...formData, aadhaar_number: e.target.value })} className="h-14 text-lg rounded-2xl border-none bg-muted/50 font-medium font-mono" placeholder="12 digits" maxLength={12} />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-base font-bold">PAN Number</Label>
                                <Input value={formData.pan_number} onChange={(e) => setFormData({ ...formData, pan_number: e.target.value.toUpperCase() })} className="h-14 text-lg rounded-2xl border-none bg-muted/50 font-medium font-mono" placeholder="10 characters" maxLength={10} />
                            </div>
                        </div>

                        <div className="flex gap-3 pt-4">
                            <Button type="button" variant="ghost" onClick={() => setIsEditDialogOpen(false)} className="flex-1 h-14 text-lg rounded-2xl font-bold">
                                Cancel
                            </Button>
                            <Button type="submit" className="flex-[2] h-14 text-lg rounded-2xl font-black bg-gradient-primary shadow-lg shadow-primary/20" disabled={updateMember.isPending}>
                                {updateMember.isPending ? <><Loader2 className="w-5 h-5 animate-spin mr-2" /> Saving...</> : 'Save Changes'}
                            </Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>

            <Tabs defaultValue="overview" className="space-y-6">
                <TabsList className="bg-muted/50 p-1.5 h-14 rounded-2xl w-full md:w-auto">
                    <TabsTrigger value="overview" className="rounded-xl px-8 font-bold text-base h-11 data-[state=active]:bg-card data-[state=active]:shadow-sm">Overview</TabsTrigger>
                    <TabsTrigger value="documents" className="rounded-xl px-8 font-bold text-base h-11 data-[state=active]:bg-card data-[state=active]:shadow-sm">Documents ({documents.length})</TabsTrigger>
                    <TabsTrigger value="policies" className="rounded-xl px-8 font-bold text-base h-11 data-[state=active]:bg-card data-[state=active]:shadow-sm">Insurance ({policies.length})</TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-6">
                    <div className="grid md:grid-cols-2 gap-6">
                        <Card className="rounded-3xl border-none bg-primary/5 shadow-none">
                            <CardHeader><CardTitle className="text-xl font-bold flex items-center gap-2"><Activity className="w-5 h-5" /> Identity & Security</CardTitle></CardHeader>
                            <CardContent className="space-y-6">
                                <div className="flex justify-between items-center p-4 bg-card/80 rounded-2xl border border-border/50">
                                    <div>
                                        <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest">Aadhaar Card</p>
                                        <p className="text-xl font-mono mt-1 font-bold">{maskAadhaar(member.aadhaar_number)}</p>
                                    </div>
                                    <Shield className="w-8 h-8 text-primary/20" />
                                </div>
                                <div className="flex justify-between items-center p-4 bg-card/80 rounded-2xl border border-border/50">
                                    <div>
                                        <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest">PAN Card</p>
                                        <p className="text-xl font-mono mt-1 font-bold">{maskPan(member.pan_number)}</p>
                                    </div>
                                    <Shield className="w-8 h-8 text-primary/20" />
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="rounded-3xl border-none bg-primary/5 shadow-none">
                            <CardHeader><CardTitle className="text-xl font-bold flex items-center gap-2"><Clock className="w-5 h-5" /> Active Reminders</CardTitle></CardHeader>
                            <CardContent className="space-y-3">
                                {memberReminders.length === 0 ? (
                                    <p className="text-center py-8 text-muted-foreground font-medium italic">No active reminders</p>
                                ) : (
                                    memberReminders.map(r => (
                                        <div key={r.id} className="flex items-center justify-between p-4 bg-card/80 rounded-2xl border border-border/50">
                                            <div>
                                                <p className="font-bold">{r.policy?.policy_name}</p>
                                                <p className="text-sm text-destructive font-bold">Due {format(new Date(r.reminder_date), 'dd MMM yyyy')}</p>
                                            </div>
                                            <AlertTriangle className="w-5 h-5 text-destructive/40" />
                                        </div>
                                    ))
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </TabsContent>

                <TabsContent value="documents">
                    {docsLoading ? (
                        <div className="text-center py-10 opacity-50 font-bold">Loading Documents...</div>
                    ) : documents.length === 0 ? (
                        <Card className="text-center py-20 border-dashed rounded-3xl">
                            <CardContent>
                                <FileText className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
                                <h3 className="text-xl font-bold mb-1">No Documents Uploaded</h3>
                                <p className="text-muted-foreground">Go to the Documents page to add documents for {member.full_name}.</p>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {documents.map(doc => (
                                <Card key={doc.id} className="rounded-3xl card-interactive overflow-hidden group">
                                    <CardContent className="p-6">
                                        <div className="flex items-start justify-between mb-4">
                                            <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
                                                <FileText className="w-6 h-6" />
                                            </div>
                                            <div className="flex gap-1">
                                                <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground hover:text-primary" onClick={() => handleDownload(doc.file_url)}>
                                                    <ExternalLink className="w-5 h-5" />
                                                </Button>
                                                <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground hover:text-destructive" onClick={() => deleteDocument.mutate({ id: doc.id, fileUrl: doc.file_url })}>
                                                    <Trash2 className="w-5 h-5" />
                                                </Button>
                                            </div>
                                        </div>
                                        <h3 className="text-lg font-black truncate mb-1">{doc.document_name}</h3>
                                        <p className="text-sm font-bold text-muted-foreground">{DOCUMENT_TYPE_LABELS[doc.document_type]}</p>
                                        <div className="mt-4 pt-4 border-t border-border flex items-center justify-between">
                                            <span className="text-xs font-bold text-muted-foreground">{format(new Date(doc.uploaded_at), 'dd MMM yyyy')}</span>
                                            {doc.file_size && <span className="text-xs font-mono font-bold">{(doc.file_size / 1024 / 1024).toFixed(2)} MB</span>}
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </TabsContent>

                <TabsContent value="policies">
                    {policiesLoading ? (
                        <div className="text-center py-10 opacity-50 font-bold">Loading Policies...</div>
                    ) : policies.length === 0 ? (
                        <Card className="text-center py-20 border-dashed rounded-3xl">
                            <CardContent>
                                <Shield className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
                                <h3 className="text-xl font-bold mb-1">No Active Policies</h3>
                                <p className="text-muted-foreground">Protect {member.full_name} by adding their insurance policies.</p>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid md:grid-cols-1 lg:grid-cols-2 gap-6">
                            {policies.map(policy => (
                                <Card key={policy.id} className="rounded-3xl card-interactive border-none bg-primary/5 group">
                                    <CardContent className="p-6">
                                        <div className="flex justify-between items-start mb-4">
                                            <div className="space-y-1">
                                                <h3 className="text-2xl font-black group-hover:text-primary transition-colors">{policy.policy_name}</h3>
                                                <p className="text-lg font-bold text-muted-foreground">{policy.insurance_company}</p>
                                            </div>
                                            <div className="px-4 py-2 bg-white rounded-2xl shadow-sm text-primary font-black">
                                                {INSURANCE_TYPE_LABELS[policy.insurance_type]}
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4 mt-6">
                                            <div className="p-4 bg-white/60 rounded-2xl">
                                                <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Premium</p>
                                                <p className="text-xl font-black">{formatCurrency(policy.premium_amount)}</p>
                                                <p className="text-xs font-bold text-primary mt-1 uppercase">{policy.payment_frequency}</p>
                                            </div>
                                            <div className="p-4 bg-white/60 rounded-2xl">
                                                <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Next Due</p>
                                                <p className="text-xl font-black text-destructive">{format(new Date(policy.next_due_date), 'dd MMM yyyy')}</p>
                                            </div>
                                        </div>
                                        <div className="mt-4 flex gap-2">
                                            <p className="text-sm font-mono text-muted-foreground">Policy #: {policy.policy_number}</p>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </TabsContent>
            </Tabs>
        </div>
    );
}
