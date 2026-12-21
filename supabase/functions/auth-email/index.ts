import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import nodemailer from 'npm:nodemailer'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const body = await req.json();
    const { email, type, action, code, newPassword, newEmail, reminderData, success, inviterEmail } = body;
    
    console.log(`[AUTH-EMAIL] Received Action: ${action} for Email: ${email}`);

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const smtpHost = Deno.env.get('SMTP_HOST') || 'smtp.gmail.com';
    const smtpPort = Number(Deno.env.get('SMTP_PORT')) || 587;
    const smtpUser = Deno.env.get('SMTP_USER');
    const smtpPass = Deno.env.get('SMTP_PASS');

    if (!supabaseUrl || !serviceRoleKey) throw new Error("Missing Supabase configuration");

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465, 
      auth: { user: smtpUser, pass: smtpPass },
    });

    // ACTION: track-login
    if (action === 'track-login') {
      const { data: attemptRecord } = await supabaseAdmin
        .from('login_attempts')
        .select('*')
        .eq('email', email)
        .maybeSingle();

      if (success) {
        if (attemptRecord) await supabaseAdmin.from('login_attempts').delete().eq('email', email);
        return new Response(JSON.stringify({ status: 'ok' }), { headers: corsHeaders, status: 200 });
      }

      let count = (attemptRecord?.attempt_count || 0) + 1;
      let blockedUntil = null;
      let blockCount = attemptRecord?.consecutive_blocks || 0;

      if (count >= 3) {
        blockCount += 1;
        const hours = blockCount > 1 ? 48 : 24;
        blockedUntil = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
        count = 0;
      }

      if (attemptRecord) {
        await supabaseAdmin
          .from('login_attempts')
          .update({ attempt_count: count, blocked_until: blockedUntil, consecutive_blocks: blockCount, last_attempt: new Date().toISOString() })
          .eq('email', email);
      } else {
        await supabaseAdmin
          .from('login_attempts')
          .insert({ email, attempt_count: count, blocked_until: blockedUntil, consecutive_blocks: blockCount });
      }
      return new Response(JSON.stringify({ status: 'tracked', blockedUntil }), { headers: corsHeaders, status: 200 });
    }

    // Standardize email
    const safeEmail = email?.toLowerCase().trim();
    const safeNewEmail = newEmail?.toLowerCase().trim();

    // Helper to find user case-insensitively
    const findUserByEmail = async (emailToFind: string) => {
      console.log(`[AUTH-EMAIL] Looking up user: ${emailToFind}`);
      // 1. Try profiles table first
      const { data: profile } = await supabaseAdmin
        .from('profiles')
        .select('id, email')
        .ilike('email', emailToFind)
        .maybeSingle();
      
      if (profile) return profile;

      // 2. Fallback to listUsers
      const { data: { users }, error: listError } = await supabaseAdmin.auth.admin.listUsers();
      if (listError) throw listError;
      return users.find((u: any) => u.email?.toLowerCase() === emailToFind.toLowerCase());
    };

    // ACTION: send (OTP)
    if (action === 'send') {
      const generatedCode = Math.floor(100000 + Math.random() * 900000).toString()
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString(); // 5 mins for safety

      await supabaseAdmin.from('otp_verifications').delete().ilike('email', safeEmail);
      await supabaseAdmin.from('otp_verifications').insert([{ email: safeEmail, code: generatedCode, expires_at: expiresAt }]);

      let subject = "Your ApnaVault Security Code";
      let html = `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px; text-align: center;">
          <h2 style="color: #6366f1;">ApnaVault Security</h2>
          <p>Your verification code is: <strong style="font-size: 24px;">${generatedCode}</strong></p>
          <p style="color: #ef4444;">Expires in 5 minutes.</p>
        </div>
      `;
      await transporter.sendMail({ from: `"ApnaVault" <${smtpUser}>`, to: safeEmail, subject, html });
      return new Response(JSON.stringify({ message: 'OTP sent' }), { headers: corsHeaders, status: 200 });
    }

    // Combined Verification and Action to prevent race conditions or state issues
    if (action === 'change-email' || action === 'update-password' || action === 'reset-password') {
      if (!code) throw new Error("Verification code is required");

      const { data: otpRecord } = await supabaseAdmin
        .from('otp_verifications')
        .select('*')
        .ilike('email', (action === 'change-email' && safeNewEmail) ? safeNewEmail : safeEmail)
        .eq('code', code)
        .gt('expires_at', new Date().toISOString())
        .maybeSingle();

      if (!otpRecord) {
        console.error(`[AUTH-EMAIL] Combined Action Alert: Invalid/Expired OTP for ${safeEmail}. SafeNewEmail: ${safeNewEmail}`);
        throw new Error("Invalid or expired verification code.");
      }

      const user = await findUserByEmail(safeEmail);
      if (!user) throw new Error("Your account could not be found. Please contact support.");

      if (action === 'change-email') {
        console.log(`[AUTH-EMAIL] Finalizing Email Change: ${safeEmail} -> ${safeNewEmail}`);
        const { error: authErr } = await supabaseAdmin.auth.admin.updateUserById(user.id, { email: safeNewEmail, email_confirm: true });
        if (authErr) {
          console.error(`[AUTH-EMAIL] Auth Update Error: ${authErr.message}`);
          throw authErr;
        }
        const { error: profErr } = await supabaseAdmin.from('profiles').update({ email: safeNewEmail }).eq('id', user.id);
        if (profErr) console.warn(`[AUTH-EMAIL] Profile Update Warning: ${profErr.message}`);
      } else {
        const { error: authErr } = await supabaseAdmin.auth.admin.updateUserById(user.id, { password: newPassword, email_confirm: true });
        if (authErr) throw authErr;
      }

      // Cleanup OTP
      await supabaseAdmin.from('otp_verifications').delete().ilike('email', otpRecord.email);

      return new Response(JSON.stringify({ message: 'Success' }), { headers: corsHeaders, status: 200 });
    }

    if (action === 'verify') {
      const { data: records, error: queryError } = await supabaseAdmin.from('otp_verifications').select('*').ilike('email', safeEmail).eq('code', code).gt('expires_at', new Date().toISOString()).limit(1)
      
      if (queryError) {
        console.error(`[AUTH-EMAIL] Verify Query Error: ${queryError.message}`);
        return new Response(JSON.stringify({ error: queryError.message }), { headers: corsHeaders, status: 200 });
      }

      if (!records || records.length === 0) {
        console.warn(`[AUTH-EMAIL] Verify Failed: No matching active OTP for ${safeEmail} with code ${code}`);
        return new Response(JSON.stringify({ error: 'Invalid or expired code' }), { headers: corsHeaders, status: 200 });
      }

      console.log(`[AUTH-EMAIL] Verify Success: Valid OTP found for ${safeEmail}`);
      return new Response(JSON.stringify({ message: 'Verified' }), { headers: corsHeaders, status: 200 });
    }

    // ACTION: invite-manager
    if (action === 'invite-manager') {
      if (!safeEmail || !inviterEmail) throw new Error("Email and Inviter Email are required");
      
      let subject = `Invitation to Manage ApnaVault for ${inviterEmail}`;
      let html = `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px; text-align: center;">
          <h2 style="color: #6366f1;">Collaboration Invitation</h2>
          <p>Hello,</p>
          <p><strong>${inviterEmail}</strong> has invited you to help manage their family insurance vault on <strong>ApnaVault</strong>.</p>
          <p>As a manager, you can view and update insurance policies, documents, and reminders for their family members.</p>
          <div style="margin: 30px 0;">
            <a href="${Deno.env.get('PUBLIC_APP_URL') || 'https://apnavault.vercel.app'}" style="background: #6366f1; color: white; padding: 12px 25px; border-radius: 8px; text-decoration: none; font-weight: bold;">Login to ApnaVault</a>
          </div>
          <p style="font-size: 12px; color: #666;">If you don't have an account yet, please sign up using this email address.</p>
        </div>
      `;
      await transporter.sendMail({ from: `"ApnaVault" <${smtpUser}>`, to: safeEmail, subject, html });
      return new Response(JSON.stringify({ message: 'Invitation sent' }), { headers: corsHeaders, status: 200 });
    }

    if (action === 'remind') {
      const { policyName, memberName, amount, dueDate } = reminderData;
      let subject = `Payment Reminder: ${policyName}`;
      let html = `<div style="text-align: center;"><h2>Reminder</h2><p>Policy: ${policyName}<br>Member: ${memberName}<br>Amount: ${amount}<br>Due: ${dueDate}</p></div>`;
      await transporter.sendMail({ from: `"ApnaVault" <${smtpUser}>`, to: safeEmail, subject, html });
      return new Response(JSON.stringify({ message: 'Reminder sent' }), { headers: corsHeaders, status: 200 });
    }

    throw new Error(`Unhandled action: ${action}`);
  } catch (error: any) {
    console.error(`[AUTH-EMAIL] Final Error Catch: ${error.message}`);
    return new Response(JSON.stringify({ error: error.message }), { 
      headers: corsHeaders, 
      status: 200
    });
  }
})
