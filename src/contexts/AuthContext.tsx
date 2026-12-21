import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null; blockedUntil?: string }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ data: any; error: Error | null }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: Error | null }>;
  sendOtp: (email: string, type: 'signup' | 'recovery' | 'settings') => Promise<{ error: Error | null }>;
  verifyActionOtp: (email: string, code: string, type?: string) => Promise<{ error: Error | null }>;
  updatePasswordWithOtp: (email: string, code: string, newPassword: string) => Promise<{ error: Error | null }>;
  changeEmail: (email: string, code: string, newEmail: string) => Promise<{ error: Error | null }>;
  changePassword: (email: string, code: string, newPassword: string) => Promise<{ error: Error | null }>;
  grantVaultAccess: (managerEmail: string) => Promise<{ error: Error | null }>;
  sendReminder: (email: string, data: any) => Promise<{ error: Error | null }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  useEffect(() => {
    // Initial session check
    const checkSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        setSession(session);
        setUser(session?.user ?? null);
      } catch (error) {
        console.error("Session check error:", error);
      } finally {
        setLoading(false);
      }
    };

    checkSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const trackLoginAttempt = async (email: string, success: boolean) => {
    try {
      const { data } = await supabase.functions.invoke('auth-email', {
        body: { action: 'track-login', email, success }
      });
      return data;
    } catch (error) {
      console.error("Failed to track login:", error);
      return null;
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });

      if (error) {
        const trackData = await trackLoginAttempt(email, false);
        const blockedUntil = trackData?.blockedUntil;

        toast({
          title: blockedUntil ? "Account Locked" : "Login Failed",
          description: blockedUntil
            ? `Your account is temporarily blocked for ${trackData.consecutive_blocks > 1 ? '48' : '24'} hours due to too many failed attempts.`
            : error.message,
          variant: "destructive",
        });
        return { error, blockedUntil };
      }

      await trackLoginAttempt(email, true);
      toast({
        title: "Welcome Back!",
        description: "You have successfully logged in.",
      });
      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    try {
      const redirectUrl = `${window.location.origin}/`;
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
          data: { full_name: fullName },
        },
      });

      if (error) {
        toast({
          title: "Registration Failed",
          description: error.message,
          variant: "destructive",
        });
        return { data: null, error };
      }

      await sendOtp(email, 'signup');
      toast({
        title: "Account Created!",
        description: "Verification OTP has been sent to your Gmail.",
      });
      return { data, error: null };
    } catch (error) {
      return { data: null, error: error as Error };
    }
  };

  const signOut = async () => {
    try {
      await supabase.auth.signOut();
      queryClient.clear();
      setUser(null);
      setSession(null);
      toast({
        title: "Signed Out",
        description: "You have been signed out successfully.",
      });
    } catch (error) {
      console.error("Sign out error:", error);
      // Even if catch fails, clear UI state
      setUser(null);
      setSession(null);
    }
  };

  const resetPassword = async (email: string) => {
    return sendOtp(email.trim().toLowerCase(), 'recovery');
  };

  const sendOtp = async (email: string, type: 'signup' | 'recovery' | 'settings') => {
    const safeEmail = email.trim().toLowerCase();
    try {
      const { data, error } = await supabase.functions.invoke('auth-email', {
        body: { email: safeEmail, type, action: 'send' }
      });

      if (error || (data && data.error)) {
        toast({
          title: "Failed to send OTP",
          description: error?.message || data?.error,
          variant: "destructive",
        });
        return { error: error || new Error(data?.error) };
      }

      toast({
        title: "Security OTP Sent",
        description: `Check your Gmail. Code expires in 5 minutes.`,
      });
      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const verifyActionOtp = async (email: string, code: string, type?: string) => {
    const safeEmail = email.trim().toLowerCase();
    const safeCode = code.trim();
    try {
      console.log('[DEBUG] Calling verify with:', { email: safeEmail, code: safeCode, type, action: 'verify' });

      const { data, error } = await supabase.functions.invoke('auth-email', {
        body: { email: safeEmail, code: safeCode, type, action: 'verify' }
      });

      console.log('[DEBUG] Verify response:', { data, error });

      if (error || (data && data.error)) {
        console.log('[DEBUG] Verification FAILED - showing error');
        toast({
          title: "Verification Failed",
          description: error?.message || data?.error,
          variant: "destructive",
        });
        return { error: error || new Error(data?.error) };
      }

      console.log('[DEBUG] Verification SUCCESS');
      return { error: null };
    } catch (error) {
      console.error('[DEBUG] Verification exception:', error);
      return { error: error as Error };
    }
  };


  const updatePasswordWithOtp = async (email: string, code: string, newPassword: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('auth-email', {
        body: {
          email: email.trim().toLowerCase(),
          code: code.trim(),
          newPassword: newPassword.trim(),
          action: 'reset-password'
        }
      });

      if (error || (data && data.error)) throw new Error(error?.message || data?.error);

      toast({
        title: "Password Updated",
        description: "Please sign in with your new credentials.",
      });
      return { error: null };
    } catch (error) {
      toast({
        title: "Update Failed",
        description: (error as Error).message,
        variant: "destructive",
      });
      return { error: error as Error };
    }
  };

  const changeEmail = async (email: string, code: string, newEmail: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('auth-email', {
        body: {
          email: email.trim().toLowerCase(),
          code: code.trim(),
          newEmail: newEmail.trim().toLowerCase(),
          action: 'change-email'
        }
      });

      if (error || (data && data.error)) throw new Error(error?.message || data?.error);

      // Force session refresh to update local user state with the new email
      await supabase.auth.refreshSession();

      toast({ title: "Email Updated", description: "Your login email has been changed successfully." });
      return { error: null };
    } catch (error) {
      toast({ title: "Update Failed", description: (error as Error).message, variant: "destructive" });
      return { error: error as Error };
    }
  };

  const changePassword = async (email: string, code: string, newPassword: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('auth-email', {
        body: {
          email: email.trim().toLowerCase(),
          code: code.trim(),
          newPassword: newPassword.trim(),
          action: 'update-password'
        }
      });

      if (error || (data && data.error)) throw new Error(error?.message || data?.error);

      toast({ title: "Password Changed", description: "Your security credentials have been updated." });
      return { error: null };
    } catch (error) {
      toast({ title: "Update Failed", description: (error as Error).message, variant: "destructive" });
      return { error: error as Error };
    }
  };

  const grantVaultAccess = async (managerEmail: string) => {
    try {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase
        .from('vault_access' as any)
        .insert({ vault_owner_id: user.id, manager_email: managerEmail });

      if (error) throw error;

      // Trigger invitation email
      await supabase.functions.invoke('auth-email', {
        body: {
          action: 'invite-manager',
          email: managerEmail,
          inviterEmail: user.email
        }
      });

      toast({ title: "Access Granted", description: `Invitation sent to ${managerEmail}.` });
      return { error: null };
    } catch (error) {
      toast({ title: "Failed to Grant Access", description: (error as Error).message, variant: "destructive" });
      return { error: error as Error };
    }
  };

  const sendReminder = async (email: string, data: any) => {
    try {
      const { data: resData, error } = await supabase.functions.invoke('auth-email', {
        body: { email, reminderData: data, action: 'remind' }
      });
      if (error || (resData && resData.error)) return { error: error || new Error(resData?.error) };
      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  return (
    <AuthContext.Provider value={{
      user, session, loading, signIn, signUp, signOut, resetPassword,
      sendOtp, verifyActionOtp, updatePasswordWithOtp, changeEmail,
      changePassword, grantVaultAccess, sendReminder
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
