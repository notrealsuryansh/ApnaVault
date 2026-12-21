import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Settings as SettingsIcon,
  Mail,
  Lock,
  Shield,
  UserPlus,
  User,
  CheckCircle,
  Clock,
  Trash2,
  Key,
  Camera,
  Loader2
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useProfile } from '@/hooks/useProfile';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp"
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

export default function Settings() {
  const { user, sendOtp, changeEmail, changePassword, grantVaultAccess } = useAuth();
  const { profile, updateProfile, uploadAvatar, isLoading: profileLoading } = useProfile();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [activeAction, setActiveAction] = useState<'email' | 'password' | 'access' | null>(null);

  // States for forms
  const [fullName, setFullName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [managerEmail, setManagerEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [showOtpDialog, setShowOtpDialog] = useState(false);
  const [sharedUsers, setSharedUsers] = useState<any[]>([]);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
    }
  }, [profile]);

  useEffect(() => {
    fetchSharedUsers();
  }, [user]);

  const fetchSharedUsers = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('vault_access')
      .select('*')
      .eq('vault_owner_id', user.id);
    setSharedUsers(data || []);
  };

  const handleProfileUpdate = async () => {
    await updateProfile.mutateAsync({ full_name: fullName });
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await uploadAvatar.mutateAsync(file);
    }
  };

  const handleInitiateAction = async (action: 'email' | 'password') => {
    if (!user?.email) return;
    setLoading(true);
    setActiveAction(action);
    const targetEmail = action === 'email' ? newEmail : user.email;
    const { error } = await sendOtp(targetEmail, 'settings');
    setLoading(false);
    if (!error) setShowOtpDialog(true);
  };

  const handleVerifyAndSubmit = async () => {
    if (!user?.email) return;
    setLoading(true);

    let result;
    if (activeAction === 'email') {
      result = await changeEmail(user.email, otp, newEmail);
    } else if (activeAction === 'password') {
      result = await changePassword(user.email, otp, newPassword);
    }

    setLoading(false);
    if (result && !result.error) {
      setShowOtpDialog(false);
      setOtp('');
      setNewEmail('');
      setNewPassword('');
      setActiveAction(null);
    }
  };

  const handleAddAccess = async () => {
    if (!managerEmail) return;
    setLoading(true);
    const { error } = await grantVaultAccess(managerEmail);
    setLoading(false);
    if (!error) {
      setManagerEmail('');
      fetchSharedUsers();
    }
  };

  const revokeAccess = async (id: string) => {
    const { error } = await supabase.from('vault_access').delete().eq('id', id);
    if (!error) {
      toast({ title: "Access Revoked", description: "The user can no longer manage your vault." });
      fetchSharedUsers();
    }
  };

  return (
    <div className="space-y-10 animate-fade-in pb-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-black tracking-tight flex items-center gap-3">
            <SettingsIcon className="w-10 h-10 text-primary" /> Security & Settings
          </h1>
          <p className="text-muted-foreground text-lg font-medium mt-1">Manage your identity and collaborative permissions</p>
        </div>
        <div className="hidden md:flex items-center gap-2 bg-primary/5 px-4 py-2 rounded-2xl border border-primary/10">
          <Shield className="w-5 h-5 text-primary" />
          <span className="text-sm font-bold text-primary">Advanced Fraud Protection Is Active</span>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Profile Settings */}
        <section className="space-y-6">
          <Card className="rounded-[2rem] border-none shadow-md overflow-hidden bg-white dark:bg-black/20">
            <CardHeader className="bg-muted/30 pb-6 border-b">
              <CardTitle className="flex items-center gap-2 text-2xl font-black"><User className="w-6 h-6 text-primary" /> Public Profile</CardTitle>
              <CardDescription className="text-base font-medium">Manage how others see you in the vault</CardDescription>
            </CardHeader>
            <CardContent className="p-8 space-y-8">
              <div className="flex flex-col items-center gap-6">
                <div className="relative group">
                  <Avatar className="w-32 h-32 border-4 border-white shadow-xl">
                    <AvatarImage src={profile?.avatar_url || ''} />
                    <AvatarFallback className="text-3xl font-black bg-primary text-white">
                      {profile?.full_name?.charAt(0) || user?.email?.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <label
                    htmlFor="avatar-upload"
                    className="absolute bottom-0 right-0 w-10 h-10 bg-primary text-white rounded-full flex items-center justify-center cursor-pointer shadow-lg hover:scale-110 transition-transform"
                  >
                    {uploadAvatar.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Camera className="w-5 h-5" />}
                    <input
                      id="avatar-upload"
                      type="file"
                      className="hidden"
                      accept="image/*"
                      onChange={handleAvatarChange}
                      disabled={uploadAvatar.isPending}
                    />
                  </label>
                </div>

                <div className="w-full space-y-4">
                  <div className="space-y-2">
                    <Label className="text-base font-bold">Display Name</Label>
                    <div className="flex gap-4">
                      <Input
                        placeholder="Your full name"
                        className="h-14 rounded-2xl bg-muted/20 border-border focus:ring-primary font-medium px-6 text-lg"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                      />
                      <Button
                        className="h-14 px-8 rounded-2xl font-bold shadow-lg"
                        onClick={handleProfileUpdate}
                        disabled={updateProfile.isPending || !fullName}
                      >
                        {updateProfile.isPending ? 'Saving...' : 'Save'}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-[2rem] border-none shadow-md overflow-hidden bg-white dark:bg-black/20">
            <CardHeader className="bg-muted/30 pb-6 border-b">
              <CardTitle className="flex items-center gap-2 text-2xl font-black"><Key className="w-6 h-6 text-primary" /> Credentials</CardTitle>
              <CardDescription className="text-base font-medium">Update your authenticated email and password</CardDescription>
            </CardHeader>
            <CardContent className="p-8 space-y-8">
              {/* Change Email */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-base font-bold">Registration Email</Label>
                  <span className="text-sm font-bold text-primary px-3 py-1 bg-primary/10 rounded-full">{user?.email}</span>
                </div>
                <div className="flex gap-4">
                  <Input
                    placeholder="New email address"
                    className="h-14 rounded-2xl bg-muted/20 border-border focus:ring-primary font-medium px-6 text-lg"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                  />
                  <Button
                    variant="outline"
                    className="h-14 px-8 rounded-2xl font-bold hover:bg-primary hover:text-white transition-all shadow-sm"
                    onClick={() => handleInitiateAction('email')}
                    disabled={loading || !newEmail}
                  >
                    Change
                  </Button>
                </div>
              </div>

              <div className="h-px bg-border/50" />

              {/* Change Password */}
              <div className="space-y-4">
                <Label className="text-base font-bold">New Security Password</Label>
                <div className="flex gap-4">
                  <Input
                    type="password"
                    placeholder="Min 6 characters"
                    className="h-14 rounded-2xl bg-muted/20 border-border focus:ring-primary px-6 text-lg"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                  <Button
                    variant="outline"
                    className="h-14 px-8 rounded-2xl font-bold hover:bg-primary hover:text-white transition-all shadow-sm"
                    onClick={() => handleInitiateAction('password')}
                    disabled={loading || !newPassword}
                  >
                    Update
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Access Management */}
        <section className="space-y-6">
          <Card className="rounded-[2rem] border-none shadow-md overflow-hidden bg-white dark:bg-black/20">
            <CardHeader className="bg-muted/30 pb-6 border-b">
              <CardTitle className="flex items-center gap-2 text-2xl font-black"><UserPlus className="w-6 h-6 text-primary" /> Shared Management</CardTitle>
              <CardDescription className="text-base font-medium">Grant other users permissions to manage this vault</CardDescription>
            </CardHeader>
            <CardContent className="p-8 space-y-6">
              <div className="space-y-4">
                <Label className="text-base font-bold">Give Access To</Label>
                <div className="flex gap-4">
                  <Input
                    placeholder="Manager's Gmail address"
                    className="h-14 rounded-2xl bg-muted/20 border-border focus:ring-primary px-6 text-lg"
                    value={managerEmail}
                    onChange={(e) => setManagerEmail(e.target.value)}
                  />
                  <Button
                    className="h-14 px-8 rounded-2xl font-bold shadow-lg"
                    onClick={handleAddAccess}
                    disabled={loading || !managerEmail}
                  >
                    Invite
                  </Button>
                </div>
              </div>

              <div className="space-y-4">
                <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest px-1">Active Collaborators</p>
                <div className="space-y-3">
                  {sharedUsers.length === 0 ? (
                    <div className="p-8 border-2 border-dashed rounded-3xl text-center space-y-2">
                      <User className="w-10 h-10 text-muted-foreground/30 mx-auto" />
                      <p className="text-muted-foreground font-medium">No external managers added yet.</p>
                    </div>
                  ) : (
                    sharedUsers.map(share => (
                      <div key={share.id} className="flex items-center justify-between p-4 bg-muted/30 rounded-2xl border border-white/10 group hover:bg-white dark:hover:bg-black transition-all">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-bold">
                            {share.manager_email.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-bold">{share.manager_email}</p>
                            <p className="text-xs font-bold text-primary uppercase tracking-tighter">{share.status}</p>
                          </div>
                        </div>
                        <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => revokeAccess(share.id)}>
                          <Trash2 className="w-5 h-5" />
                        </Button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </section>
      </div>

      {/* OTP Verification Dialog */}
      <Dialog open={showOtpDialog} onOpenChange={setShowOtpDialog}>
        <DialogContent className="rounded-[2.5rem] p-10 max-w-md border-none shadow-2xl">
          <DialogHeader className="space-y-4 text-center">
            <div className="w-20 h-20 bg-primary/10 rounded-3xl flex items-center justify-center mx-auto mb-2">
              <Shield className="w-10 h-10 text-primary animate-pulse" />
            </div>
            <DialogTitle className="text-3xl font-black">Security Verification</DialogTitle>
            <DialogDescription className="text-lg font-medium leading-relaxed">
              We've sent a 6-digit code to <span className="font-bold text-primary">{activeAction === 'email' ? newEmail : user?.email}</span>. It will expire in <span className="text-destructive font-black">5 minutes</span>.
            </DialogDescription>
          </DialogHeader>

          <div className="flex justify-center py-8">
            <InputOTP maxLength={6} value={otp} onChange={setOtp} className="gap-4">
              <InputOTPGroup className="gap-3">
                <InputOTPSlot index={0} className="w-12 h-14 rounded-xl border-2 text-2xl font-black focus:ring-primary shadow-sm" />
                <InputOTPSlot index={1} className="w-12 h-14 rounded-xl border-2 text-2xl font-black focus:ring-primary shadow-sm" />
                <InputOTPSlot index={2} className="w-12 h-14 rounded-xl border-2 text-2xl font-black focus:ring-primary shadow-sm" />
              </InputOTPGroup>
              <InputOTPGroup className="gap-3 ml-3">
                <InputOTPSlot index={3} className="w-12 h-14 rounded-xl border-2 text-2xl font-black focus:ring-primary shadow-sm" />
                <InputOTPSlot index={4} className="w-12 h-14 rounded-xl border-2 text-2xl font-black focus:ring-primary shadow-sm" />
                <InputOTPSlot index={5} className="w-12 h-14 rounded-xl border-2 text-2xl font-black focus:ring-primary shadow-sm" />
              </InputOTPGroup>
            </InputOTP>
          </div>

          <DialogFooter className="sm:justify-center mt-4">
            <Button
              className="w-full h-14 rounded-2xl text-lg font-black shadow-lg shadow-primary/20 hover:scale-105 transition-all"
              onClick={handleVerifyAndSubmit}
              disabled={loading || otp.length < 6}
            >
              {loading ? 'Verifying...' : 'Verify & Update'}
            </Button>
          </DialogFooter>

          <p className="text-center text-sm text-muted-foreground font-medium mt-6">
            Access denied if verification fails. <br />
            <span className="text-primary cursor-pointer hover:underline font-bold" onClick={() => activeAction && activeAction !== 'access' && handleInitiateAction(activeAction)}>Resend Code</span>
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
