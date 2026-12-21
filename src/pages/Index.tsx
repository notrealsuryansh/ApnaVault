import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Shield, Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function Index() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && user) {
      navigate('/dashboard');
    }
  }, [user, loading, navigate]);

  return (
    <div className="min-h-screen bg-gradient-calm flex flex-col items-center justify-center p-6">
      <div className="text-center max-w-2xl animate-fade-in">
        <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-gradient-primary mb-6 shadow-glow">
          <Shield className="w-12 h-12 text-primary-foreground" />
        </div>
        <h1 className="text-5xl font-bold text-foreground mb-4">ApnaVault</h1>
        <p className="text-xl text-muted-foreground mb-8">
          Securely manage your family's documents and insurance policies in one place
        </p>
        <Button size="lg" className="h-16 px-10 text-xl bg-gradient-primary" onClick={() => navigate('/auth')}>
          Get Started
        </Button>
        <div className="mt-12 flex items-center justify-center gap-2 text-muted-foreground">
          <Heart className="w-5 h-5 text-destructive" />
          <span>Built with care for families</span>
        </div>
      </div>
    </div>
  );
}
