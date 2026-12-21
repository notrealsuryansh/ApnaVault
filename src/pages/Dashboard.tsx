import { useEffect } from 'react';
import { useFamilyMembers } from '@/hooks/useFamilyMembers';
import { useInsurancePolicies } from '@/hooks/useInsurancePolicies';
import { useReminders } from '@/hooks/useReminders';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Shield, Bell, FileText, Calendar, AlertTriangle, Mail } from 'lucide-react';
import { formatCurrency, getDaysUntilDue, INSURANCE_TYPE_LABELS } from '@/lib/types';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useProfile } from '@/hooks/useProfile';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

export default function Dashboard() {
  const { members } = useFamilyMembers();
  const { policies, upcomingDue } = useInsurancePolicies();
  const { urgentReminders, upcomingReminders, updateReminderStatus } = useReminders();
  const { user, sendReminder } = useAuth();
  const { profile } = useProfile();
  const navigate = useNavigate();

  useEffect(() => {
    const processReminders = async () => {
      if (!user?.email || urgentReminders.length === 0) return;
      const pendingEmails = urgentReminders.filter(r => !r.is_emailed);
      for (const reminder of pendingEmails) {
        try {
          const { error } = await sendReminder(user.email, {
            policyName: reminder.policy?.policy_name,
            company: reminder.policy?.insurance_company,
            memberName: reminder.policy?.family_member?.full_name,
            amount: formatCurrency(reminder.policy?.premium_amount || 0),
            dueDate: format(new Date(reminder.reminder_date), 'dd MMM yyyy'),
          });
          if (!error) {
            await updateReminderStatus.mutateAsync({
              id: reminder.id,
              status: 'pending',
              isEmailed: true
            });
          }
        } catch (err) {
          console.error("Failed to auto-send reminder:", err);
        }
      }
    };
    processReminders();
  }, [urgentReminders, user?.email]);

  const stats = [
    { icon: Users, label: 'Family Members', value: members.length, color: 'bg-family-blue', onClick: () => navigate('/family') },
    { icon: Shield, label: 'Active Policies', value: policies.filter(p => p.is_active).length, color: 'bg-primary', onClick: () => navigate('/insurance') },
    { icon: Bell, label: 'Pending Reminders', value: urgentReminders.length + upcomingReminders.length, color: 'bg-warning', onClick: () => navigate('/reminders') },
    { icon: FileText, label: 'Documents', value: '-', color: 'bg-family-purple', onClick: () => navigate('/documents') },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar className="w-16 h-16 border-2 border-primary/20 shadow-glow">
            <AvatarImage src={profile?.avatar_url || ''} />
            <AvatarFallback className="text-2xl font-black bg-primary text-white">
              {profile?.full_name?.charAt(0) || user?.email?.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-3xl font-black text-foreground tracking-tight">
              Hello, {profile?.full_name?.split(' ')[0] || 'Member'}!
            </h1>
            <p className="text-muted-foreground text-lg font-medium">Your family's protection at a glance</p>
          </div>
        </div>
        <div className="flex flex-col text-right">
          <p className="text-sm font-black text-muted-foreground uppercase tracking-widest">{format(new Date(), 'EEEE')}</p>
          <p className="text-2xl font-black text-primary">{format(new Date(), 'dd MMMM yyyy')}</p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Card
            key={stat.label}
            className="card-interactive cursor-pointer"
            onClick={stat.onClick}
          >
            <CardContent className="p-6">
              <div className={`w-14 h-14 rounded-2xl ${stat.color} flex items-center justify-center mb-4 text-white shadow-sm`}>
                <stat.icon className="w-7 h-7" />
              </div>
              <p className="text-3xl font-bold">{stat.value}</p>
              <p className="text-muted-foreground">{stat.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Urgent Reminders */}
      {urgentReminders.length > 0 && (
        <Card className="border-destructive/50 bg-destructive/5 overflow-hidden">
          <CardHeader className="flex flex-row items-center gap-3 bg-destructive/5 border-b border-destructive/10">
            <AlertTriangle className="w-6 h-6 text-destructive animate-pulse" />
            <CardTitle className="text-destructive">Urgent Notifications Sent</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-destructive/10">
              {urgentReminders.slice(0, 3).map((reminder) => (
                <div key={reminder.id} className="p-6 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-lg">{reminder.policy?.policy_name}</p>
                    <p className="text-muted-foreground">
                      {reminder.policy?.family_member?.full_name} • {formatCurrency(reminder.policy?.premium_amount || 0)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-destructive font-semibold bg-destructive/10 px-3 py-1 rounded-full">
                    <Mail className="w-4 h-4" /> Emailed
                  </div>
                </div>
              ))}
            </div>
            {urgentReminders.length > 3 && (
              <div className="p-4 text-center border-t border-destructive/10">
                <button onClick={() => navigate('/reminders')} className="text-destructive font-medium hover:underline">
                  View all {urgentReminders.length} urgent reminders
                </button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Upcoming Payments */}
      {upcomingDue.length > 0 && (
        <Card className="overflow-hidden">
          <CardHeader className="bg-muted/30 border-b border-border">
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-6 h-6 text-primary" />
              Upcoming Payments
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {upcomingDue.slice(0, 5).map((policy) => {
                const daysUntil = getDaysUntilDue(policy.next_due_date);
                return (
                  <div key={policy.id} className="flex items-center justify-between p-6 group hover:bg-muted/10 transition-colors">
                    <div>
                      <p className="font-bold text-lg">{policy.policy_name}</p>
                      <p className="text-sm text-muted-foreground">
                        {policy.family_member?.full_name} • {INSURANCE_TYPE_LABELS[policy.insurance_type]}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-xl">{formatCurrency(policy.premium_amount)}</p>
                      <p className={`text-sm font-medium ${daysUntil <= 3 ? 'text-destructive' : 'text-primary'}`}>
                        {daysUntil === 0 ? 'Due today' : daysUntil < 0 ? `${Math.abs(daysUntil)} days overdue` : `In ${daysUntil} days`}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {members.length === 0 && (
        <Card className="text-center py-20 border-dashed">
          <CardContent>
            <div className="w-20 h-20 bg-accent rounded-full flex items-center justify-center mx-auto mb-6">
              <Users className="w-10 h-10 text-white" />
            </div>
            <h3 className="text-2xl font-bold mb-2">Welcome to ApnaVault</h3>
            <p className="text-muted-foreground text-lg max-w-sm mx-auto mb-8">
              Start by adding your family members to organize documents and insurance policies in one secure place.
            </p>
            <Button size="lg" onClick={() => navigate('/family')} className="h-14 px-8 text-lg font-bold">
              Add Your First Member
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
