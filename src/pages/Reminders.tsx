import { useReminders } from '@/hooks/useReminders';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Bell, AlertTriangle, Clock, Mail, CheckCircle } from 'lucide-react';
import { formatCurrency, INSURANCE_TYPE_LABELS } from '@/lib/types';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';

export default function Reminders() {
  const { urgentReminders, upcomingReminders, isLoading, updateReminderStatus } = useReminders();
  const { user, sendReminder } = useAuth();
  const { toast } = useToast();
  const [sendingId, setSendingId] = useState<string | null>(null);

  const handleSendEmail = async (reminder: any) => {
    if (!user?.email) return;

    setSendingId(reminder.id);
    const { error } = await sendReminder(user.email, {
      policyName: reminder.policy?.policy_name,
      company: reminder.policy?.insurance_company,
      memberName: reminder.policy?.family_member?.full_name,
      amount: formatCurrency(reminder.policy?.premium_amount || 0),
      dueDate: format(new Date(reminder.reminder_date), 'dd MMM yyyy'),
    });

    if (!error) {
      toast({
        title: "Email Sent",
        description: `Reminder for ${reminder.policy?.policy_name} has been sent to your email.`,
      });
      // Optionally mark as sent in DB
      // await updateReminderStatus.mutateAsync({ id: reminder.id, status: 'sent' });
    }
    setSendingId(null);
  };

  if (isLoading) return <div className="text-center py-12"><p className="text-muted-foreground animate-pulse">Loading reminders...</p></div>;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Reminders</h1>
          <p className="text-muted-foreground text-lg">Never miss a payment deadline</p>
        </div>
        <div className="bg-primary/10 px-4 py-2 rounded-full flex items-center gap-2 text-primary font-medium">
          <CheckCircle className="w-5 h-5" />
          <span>Email Notifications Active</span>
        </div>
      </div>

      {urgentReminders.length > 0 && (
        <Card className="border-destructive/50 overflow-hidden">
          <CardHeader className="bg-destructive/5 border-b border-destructive/10">
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="w-6 h-6" /> Urgent Reminders
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="grid grid-cols-1 divide-y divide-destructive/10">
              {urgentReminders.map((r) => (
                <div key={r.id} className="p-6 flex items-center justify-between group hover:bg-destructive/[0.02] transition-colors">
                  <div className="space-y-1">
                    <p className="font-bold text-xl">{r.policy?.policy_name}</p>
                    <p className="text-muted-foreground text-base">
                      {r.policy?.family_member?.full_name} • <span className="text-foreground font-semibold">{formatCurrency(r.policy?.premium_amount || 0)}</span>
                    </p>
                    <p className="text-sm font-medium text-destructive mt-1 flex items-center gap-1">
                      <Clock className="w-4 h-4" /> Due {format(new Date(r.reminder_date), 'dd MMM yyyy')}
                    </p>
                  </div>
                  <Button
                    variant="destructive"
                    size="lg"
                    className="h-12 px-6 gap-2"
                    onClick={() => handleSendEmail(r)}
                    disabled={sendingId === r.id}
                  >
                    <Mail className="w-5 h-5" />
                    {sendingId === r.id ? 'Sending...' : 'Send Email'}
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {upcomingReminders.length > 0 && (
        <Card className="overflow-hidden">
          <CardHeader className="bg-muted/30 border-b border-border">
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-6 h-6 text-primary" /> Upcoming in Next 7 Days
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="grid grid-cols-1 divide-y divide-border">
              {upcomingReminders.map((r) => (
                <div key={r.id} className="p-6 flex items-center justify-between group hover:bg-muted/20 transition-colors">
                  <div className="space-y-1">
                    <p className="font-bold text-lg">{r.policy?.policy_name}</p>
                    <p className="text-muted-foreground">
                      {r.policy?.family_member?.full_name} • <span className="text-foreground font-medium">{formatCurrency(r.policy?.premium_amount || 0)}</span>
                    </p>
                    <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1">
                      <Bell className="w-4 h-4 text-primary" /> {format(new Date(r.reminder_date), 'dd MMM yyyy')}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="lg"
                    className="h-12 px-6 gap-2 border-primary/20 hover:bg-primary/5 hover:text-primary transition-all"
                    onClick={() => handleSendEmail(r)}
                    disabled={sendingId === r.id}
                  >
                    <Mail className="w-5 h-5" />
                    {sendingId === r.id ? 'Sending...' : 'Email Me'}
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {urgentReminders.length === 0 && upcomingReminders.length === 0 && (
        <Card className="text-center py-24 border-dashed bg-muted/20">
          <CardContent>
            <div className="w-24 h-24 bg-card rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
              <Bell className="w-12 h-12 text-muted-foreground/50" />
            </div>
            <h3 className="text-3xl font-bold mb-3">All Caught Up!</h3>
            <p className="text-muted-foreground text-xl max-w-md mx-auto">
              No pending reminders for the next 7 days. We'll automatically notify you when your next insurance premium is due.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
