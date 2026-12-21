import { useState } from 'react';
import { useInsurancePolicies } from '@/hooks/useInsurancePolicies';
import { useFamilyMembers } from '@/hooks/useFamilyMembers';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Shield, Calendar, Building2, Trash2 } from 'lucide-react';
import { formatCurrency, getDaysUntilDue, getReminderUrgencyClass, INSURANCE_TYPE_LABELS, PAYMENT_FREQUENCY_LABELS, InsuranceType, PaymentFrequency } from '@/lib/types';
import { format } from 'date-fns';

export default function Insurance() {
  const { policies, isLoading, addPolicy, deletePolicy } = useInsurancePolicies();
  const { members } = useFamilyMembers();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    family_member_id: '', policy_name: '', policy_number: '', insurance_type: '' as InsuranceType,
    insurance_company: '', premium_amount: '', payment_frequency: '' as PaymentFrequency, next_due_date: '',
    sum_assured: '', notes: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await addPolicy.mutateAsync({
      ...formData,
      premium_amount: parseFloat(formData.premium_amount),
      sum_assured: formData.sum_assured ? parseFloat(formData.sum_assured) : undefined,
    });
    setFormData({ family_member_id: '', policy_name: '', policy_number: '', insurance_type: '' as InsuranceType, insurance_company: '', premium_amount: '', payment_frequency: '' as PaymentFrequency, next_due_date: '', sum_assured: '', notes: '' });
    setIsDialogOpen(false);
  };

  if (isLoading) return <div className="text-center py-12"><p className="text-muted-foreground text-lg">Loading...</p></div>;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Insurance Policies</h1>
          <p className="text-muted-foreground text-lg">Track all your family's policies</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button size="lg" className="gap-2 h-14 px-6 text-lg" disabled={members.length === 0}>
              <Plus className="w-5 h-5" /> Add Policy
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle className="text-2xl">Add Insurance Policy</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>Family Member *</Label>
                <Select value={formData.family_member_id} onValueChange={(v) => setFormData({ ...formData, family_member_id: v })} required>
                  <SelectTrigger className="h-12"><SelectValue placeholder="Select member" /></SelectTrigger>
                  <SelectContent>{members.map((m) => <SelectItem key={m.id} value={m.id}>{m.full_name} ({m.relation})</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label>Policy Name *</Label><Input value={formData.policy_name} onChange={(e) => setFormData({ ...formData, policy_name: e.target.value })} className="h-12" required /></div>
                <div className="space-y-2"><Label>Policy Number *</Label><Input value={formData.policy_number} onChange={(e) => setFormData({ ...formData, policy_number: e.target.value })} className="h-12" required /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Insurance Type *</Label>
                  <Select value={formData.insurance_type} onValueChange={(v) => setFormData({ ...formData, insurance_type: v as InsuranceType })} required>
                    <SelectTrigger className="h-12"><SelectValue placeholder="Select type" /></SelectTrigger>
                    <SelectContent>{Object.entries(INSURANCE_TYPE_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>Company *</Label><Input value={formData.insurance_company} onChange={(e) => setFormData({ ...formData, insurance_company: e.target.value })} className="h-12" required /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label>Premium Amount (₹) *</Label><Input type="number" value={formData.premium_amount} onChange={(e) => setFormData({ ...formData, premium_amount: e.target.value })} className="h-12" required /></div>
                <div className="space-y-2">
                  <Label>Frequency *</Label>
                  <Select value={formData.payment_frequency} onValueChange={(v) => setFormData({ ...formData, payment_frequency: v as PaymentFrequency })} required>
                    <SelectTrigger className="h-12"><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>{Object.entries(PAYMENT_FREQUENCY_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label>Next Due Date *</Label><Input type="date" value={formData.next_due_date} onChange={(e) => setFormData({ ...formData, next_due_date: e.target.value })} className="h-12" required /></div>
                <div className="space-y-2"><Label>Sum Assured (₹)</Label><Input type="number" value={formData.sum_assured} onChange={(e) => setFormData({ ...formData, sum_assured: e.target.value })} className="h-12" /></div>
              </div>
              <Button type="submit" className="w-full h-14 text-lg" disabled={addPolicy.isPending}>{addPolicy.isPending ? 'Adding...' : 'Add Policy'}</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {members.length === 0 ? (
        <Card className="text-center py-16"><CardContent><p className="text-muted-foreground text-lg">Add family members first to create policies.</p></CardContent></Card>
      ) : policies.length === 0 ? (
        <Card className="text-center py-16"><CardContent><Shield className="w-20 h-20 text-muted-foreground mx-auto mb-4" /><h3 className="text-2xl font-semibold mb-2">No Policies Yet</h3><p className="text-muted-foreground text-lg">Add your first insurance policy.</p></CardContent></Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-6 stagger-children">
          {policies.map((policy) => {
            const daysUntil = getDaysUntilDue(policy.next_due_date);
            return (
              <Card key={policy.id} className={`card-interactive ${getReminderUrgencyClass(daysUntil)}`}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-xl font-semibold">{policy.policy_name}</h3>
                      <p className="text-muted-foreground">{policy.family_member?.full_name}</p>
                    </div>
                    <span className="px-3 py-1 rounded-full text-sm font-medium bg-primary/10 text-primary">{INSURANCE_TYPE_LABELS[policy.insurance_type]}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-base">
                    <div className="flex items-center gap-2"><Building2 className="w-5 h-5 text-muted-foreground" />{policy.insurance_company}</div>
                    <div className="flex items-center gap-2"><Calendar className="w-5 h-5 text-muted-foreground" />{format(new Date(policy.next_due_date), 'dd MMM yyyy')}</div>
                  </div>
                  <div className="mt-4 pt-4 border-t flex items-center justify-between">
                    <div><p className="text-sm text-muted-foreground">Premium</p><p className="text-2xl font-bold">{formatCurrency(policy.premium_amount)}</p><p className="text-sm text-muted-foreground">{PAYMENT_FREQUENCY_LABELS[policy.payment_frequency]}</p></div>
                    <div className="text-right">
                      <p className={`text-lg font-semibold ${daysUntil <= 3 ? 'text-destructive' : daysUntil <= 7 ? 'text-warning' : 'text-success'}`}>
                        {daysUntil === 0 ? 'Due today' : daysUntil < 0 ? `${Math.abs(daysUntil)}d overdue` : `${daysUntil}d left`}
                      </p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" className="mt-4 text-destructive hover:text-destructive" onClick={() => deletePolicy.mutate(policy.id)}><Trash2 className="w-4 h-4 mr-2" /> Delete</Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
