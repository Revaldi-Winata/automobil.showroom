import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth, DEMO_USERS } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Separator } from '../../components/ui/separator';
import { UserRole } from '../../types/auth';
import { AlertCircle, ArrowRight, Sparkles } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login, demoLogin } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err: any) {
      const msg = err.response?.data?.message || t('auth.invalidCredentials') || 'Email atau kata sandi tidak valid.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async (role: UserRole) => {
    setError(null);
    setLoading(true);
    try {
      await demoLogin(role);
      navigate('/dashboard');
    } catch (err: any) {
      setError(t('auth.demoLoginFailed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title & Subtitle */}
      <div className="space-y-1.5 text-center">
        <h2 className="text-xl font-bold tracking-tight">{t('auth.welcomeBack')}</h2>
        <p className="text-xs text-muted-foreground">{t('auth.loginSubtitle')}</p>
      </div>

      {/* Error Alert Card */}
      {error && (
        <div className="p-3 rounded-[12px] bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Login Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email">{t('auth.email')}</Label>
          <Input
            id="email"
            type="email"
            placeholder="nama@automobil.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="rounded-[12px] h-10 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">{t('auth.password')}</Label>
          </div>
          <Input
            id="password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="rounded-[12px] h-10 text-sm"
          />
        </div>

        <Button
          type="submit"
          disabled={loading}
          className="w-full h-11 rounded-[14px] text-sm font-semibold tracking-wide"
        >
          {loading ? t('common.loading') : t('common.login')}
          {!loading && <ArrowRight className="h-4 w-4 ml-2" />}
        </Button>
      </form>

      {/* Quick Role Switcher for Testing Demo */}
      <Separator className="my-2" />
      <div className="space-y-3">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
          <span>{t('auth.quickDemoLogin')}</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {(Object.keys(DEMO_USERS) as UserRole[]).map((role) => (
            <Button
              key={role}
              type="button"
              variant="outline"
              size="sm"
              disabled={loading}
              onClick={() => handleQuickDemo(role)}
              className="h-8 text-[11px] font-mono px-2 rounded-[8px] justify-center truncate hover:bg-muted/80"
              title={DEMO_USERS[role].name}
            >
              {role}
            </Button>
          ))}
        </div>
      </div>

      {/* Link to Register */}
      <div className="text-center pt-2 text-xs text-muted-foreground">
        <span>{t('auth.noAccount')} </span>
        <Link to="/register" className="font-semibold text-foreground underline underline-offset-4 hover:opacity-80">
          {t('common.register')}
        </Link>
      </div>
    </div>
  );
};
