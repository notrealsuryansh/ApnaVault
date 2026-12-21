import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Shield, Mail, Lock, User, Eye, EyeOff, Heart, Camera, ArrowLeft } from 'lucide-react';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';

const emailSchema = z.string().email('Please enter a valid email address');
const passwordSchema = z.string().min(6, 'Password must be at least 6 characters');
const nameSchema = z.string().min(2, 'Name must be at least 2 characters');

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [viewReset, setViewReset] = useState(false);
  const [viewOtp, setViewOtp] = useState(false);
  const [viewNewPassword, setViewNewPassword] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<{ email?: string; password?: string; name?: string; otp?: string; newPassword?: string }>({});

  const { signIn, signUp, user, resetPassword, verifyActionOtp, sendOtp, updatePasswordWithOtp } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  const validateForm = (): boolean => {
    const newErrors: { email?: string; password?: string; name?: string } = {};

    const emailResult = emailSchema.safeParse(email);
    if (!emailResult.success) {
      newErrors.email = emailResult.error.errors[0].message;
    }

    const passwordResult = passwordSchema.safeParse(password);
    if (!passwordResult.success) {
      newErrors.password = passwordResult.error.errors[0].message;
    }

    if (!isLogin) {
      const nameResult = nameSchema.safeParse(fullName);
      if (!nameResult.success) {
        newErrors.name = nameResult.error.errors[0].message;
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    setLoading(true);

    if (viewOtp) {
      const sanitizedOtp = otpCode.trim();
      if (sanitizedOtp.length !== 6) {
        setErrors({ otp: 'Please enter a 6-digit code' });
        setLoading(false);
        return;
      }

      const { error } = await verifyActionOtp(normalizedEmail, sanitizedOtp, viewReset ? 'recovery' : 'signup');
      if (!error) {
        if (viewReset) {
          setViewOtp(false);
          setViewNewPassword(true);
        } else {
          navigate('/dashboard');
        }
      } else {
        setErrors({ otp: error.message || 'Invalid or expired code. Please try again.' });
      }
      setLoading(false);
      return;
    }

    if (viewNewPassword) {
      const sanitizedPassword = newPassword.trim();
      if (sanitizedPassword.length < 6) {
        setErrors({ newPassword: 'Password must be at least 6 characters' });
        setLoading(false);
        return;
      }

      const { error } = await updatePasswordWithOtp(normalizedEmail, otpCode.trim(), sanitizedPassword);
      if (!error) {
        setViewNewPassword(false);
        setViewReset(false);
        setIsLogin(true);
      } else {
        setErrors({ newPassword: error.message });
      }
      setLoading(false);
      return;
    }

    if (viewReset) {
      if (!emailSchema.safeParse(normalizedEmail).success) {
        setErrors({ email: 'Please enter a valid email address' });
        setLoading(false);
        return;
      }

      const { error } = await resetPassword(normalizedEmail);
      if (!error) {
        setViewOtp(true);
      } else {
        setErrors({ email: error.message });
      }
      setLoading(false);
      return;
    }

    if (!validateForm()) {
      setLoading(false);
      return;
    }

    if (isLogin) {
      const { error } = await signIn(normalizedEmail, password);
      if (!error) {
        navigate('/dashboard');
      }
    } else {
      const { data, error } = await signUp(normalizedEmail, password, fullName);
      if (error) {
        setLoading(false);
        return;
      }

      if (data?.user && imageFile) {
        const fileExt = imageFile.name.split('.').pop();
        const fileName = `${data.user.id}/avatar.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(fileName, imageFile, { upsert: true });

        if (!uploadError) {
          const { data: { publicUrl } } = supabase.storage
            .from('avatars')
            .getPublicUrl(fileName);

          await supabase
            .from('profiles')
            .update({ avatar_url: publicUrl })
            .eq('id', data.user.id);
        }
      }

      setViewOtp(true);
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-calm flex flex-col items-center justify-center p-6">
      {/* Header */}
      <div className="text-center mb-8 animate-fade-in">
        <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-white mb-4 shadow-glow overflow-hidden p-2">
          <img src="/logo.png" alt="ApnaVault Logo" className="w-full h-full object-contain" />
        </div>
        <h1 className="text-4xl font-bold text-foreground mb-2">ApnaVault</h1>
        <p className="text-muted-foreground text-lg">
          Your personal family document vault
        </p>
      </div>

      {/* Auth Card */}
      <Card className="w-full max-w-md glass-card animate-scale-in">
        <CardHeader className="text-center pb-4">
          <CardTitle className="text-2xl">
            {viewReset ? 'Reset Password' : isLogin ? 'Welcome Back' : 'Create Your Account'}
          </CardTitle>
          <CardDescription className="text-base">
            {viewReset
              ? 'Enter your email to receive a reset link'
              : isLogin
                ? 'Sign in to manage your family\'s protection'
                : 'Set up your family protection hub'
            }
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="name" className="text-base font-medium">
                  Your Name
                </Label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    id="name"
                    type="text"
                    placeholder="Enter your full name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="pl-12 h-14 text-lg"
                    disabled={loading}
                  />
                </div>
                {errors.name && (
                  <p className="text-destructive text-sm">{errors.name}</p>
                )}
              </div>
            )}

            {viewNewPassword ? (
              <div className="space-y-4 py-4">
                <div className="text-center space-y-2">
                  <Label htmlFor="newPassword" className="text-lg font-semibold">
                    Set New Password
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Please enter your new 6+ character password
                  </p>
                </div>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    id="newPassword"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter new password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="pl-12 h-14 text-lg"
                    disabled={loading}
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                {errors.newPassword && (
                  <p className="text-destructive text-sm text-center">{errors.newPassword}</p>
                )}
              </div>
            ) : viewOtp ? (
              <div className="space-y-4 py-4">
                <div className="text-center space-y-2">
                  <Label htmlFor="otp" className="text-lg font-semibold">
                    Enter Verification Code
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    We've sent a 6-digit code to {email}
                  </p>
                </div>
                <div className="relative">
                  <Input
                    id="otp"
                    type="text"
                    maxLength={6}
                    placeholder="000000"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    className="text-center text-3xl h-16 tracking-[10px] font-bold"
                    disabled={loading}
                    autoFocus
                  />
                </div>
                {errors.otp && (
                  <p className="text-destructive text-sm text-center">{errors.otp}</p>
                )}
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => sendOtp(email, viewReset ? 'recovery' : 'signup')}
                    className="text-primary hover:text-primary/80 transition-colors text-sm"
                    disabled={loading}
                  >
                    Didn't receive code? Resend
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-base font-medium">
                    Email Address
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="Enter your email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-12 h-14 text-lg"
                      disabled={loading}
                      required
                    />
                  </div>
                  {errors.email && (
                    <p className="text-destructive text-sm">{errors.email}</p>
                  )}
                </div>

                {!viewReset && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password" className="text-base font-medium">
                        Password
                      </Label>
                      {isLogin && (
                        <button
                          type="button"
                          onClick={() => setViewReset(true)}
                          className="text-primary hover:text-primary/80 transition-colors text-sm"
                          disabled={loading}
                        >
                          Forgot Password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                      <Input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="pl-12 pr-12 h-14 text-lg"
                        disabled={loading}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                    {errors.password && (
                      <p className="text-destructive text-sm">{errors.password}</p>
                    )}
                  </div>
                )}

                {!isLogin && !viewReset && (
                  <div className="space-y-2">
                    <Label htmlFor="avatar" className="text-base font-medium">
                      Profile Picture
                    </Label>
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center overflow-hidden border border-input">
                        {imageFile ? (
                          <img
                            src={URL.createObjectURL(imageFile)}
                            alt="Preview"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Camera className="w-8 h-8 text-muted-foreground" />
                        )}
                      </div>
                      <Input
                        id="avatar"
                        type="file"
                        accept="image/*"
                        onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                        className="cursor-pointer"
                        disabled={loading}
                      />
                    </div>
                  </div>
                )}
              </>
            )}

            <Button
              type="submit"
              className="w-full h-14 text-lg font-semibold bg-gradient-primary hover:opacity-90 transition-opacity"
              disabled={loading}
            >
              {loading ? (
                <span className="animate-pulse">Please wait...</span>
              ) : viewNewPassword ? (
                'Update Password'
              ) : viewOtp ? (
                'Verify Code'
              ) : viewReset ? (
                'Send Code'
              ) : isLogin ? (
                'Sign In'
              ) : (
                'Create Account'
              )}
            </Button>
          </form>

          <div className="mt-6 text-center">
            {viewNewPassword ? (
              <button
                type="button"
                onClick={() => {
                  setViewNewPassword(false);
                  setViewOtp(true);
                }}
                className="inline-flex items-center gap-2 text-primary hover:text-primary/80 transition-colors text-base"
                disabled={loading}
              >
                <ArrowLeft className="w-4 h-4" />
                Back to OTP
              </button>
            ) : viewOtp ? (
              <button
                type="button"
                onClick={() => {
                  setViewOtp(false);
                  setOtpCode('');
                }}
                className="inline-flex items-center gap-2 text-primary hover:text-primary/80 transition-colors text-base"
                disabled={loading}
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
            ) : viewReset ? (
              <button
                type="button"
                onClick={() => setViewReset(false)}
                className="inline-flex items-center gap-2 text-primary hover:text-primary/80 transition-colors text-base"
                disabled={loading}
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Login
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setIsLogin(!isLogin);
                  setErrors({});
                  setImageFile(null);
                }}
                className="text-primary hover:text-primary/80 transition-colors text-base"
                disabled={loading}
              >
                {isLogin ? "Don't have an account? Create one" : 'Already have an account? Sign in'}
              </button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Footer */}
      <div className="mt-8 flex items-center gap-2 text-muted-foreground animate-fade-in">
        <Heart className="w-4 h-4 text-destructive" />
        <span>Built with care for families</span>
      </div>
    </div>
  );
}
