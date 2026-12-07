import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { getSafeRedirectTarget } from '../../utils/redirect';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Separator } from '../../components/ui/separator';
import { UserRole } from '../../types/auth';
import { AlertCircle, Loader2, Eye, EyeOff } from 'lucide-react';
import { QuickDemoLoginModal } from '../../components/auth/QuickDemoLoginModal';

export const LoginPage: React.FC = () => {
  const { login, demoLogin } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rawRedirect = searchParams.get('redirect');
  const redirectTarget = getSafeRedirectTarget(rawRedirect);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const loggedInUser = await login(email, password);
      const target = rawRedirect
        ? redirectTarget
        : loggedInUser?.role === 'CUSTOMER'
          ? '/'
          : '/dashboard';
      navigate(target, { replace: true });
    } catch (err: any) {
      const msg = err.response?.data?.message || t('auth.invalidCredentials');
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
      const target = rawRedirect
        ? redirectTarget
        : role === 'CUSTOMER'
          ? '/'
          : '/dashboard';
      navigate(target, { replace: true });
    } catch {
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
        <div className="p-3 rounded-md bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Login Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label
            htmlFor="email"
            className="text-xs sm:text-sm font-medium normal-case tracking-normal text-foreground/85 block"
          >
            {t('auth.email')}
          </Label>
          <Input
            id="email"
            type="email"
            placeholder="email@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="rounded-lg h-10 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label
              htmlFor="password"
              className="text-xs sm:text-sm font-medium normal-case tracking-normal text-foreground/85 block"
            >
              {t('auth.password')}
            </Label>
          </div>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="rounded-lg h-10 text-sm pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-1 focus:outline-none focus-visible:ring-1 focus-visible:ring-ring rounded-md"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <Button
          type="submit"
          disabled={loading}
          className="w-full h-10 rounded-lg text-sm font-semibold tracking-wide transition-all shadow-sm"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{t('common.loading')}</span>
            </span>
          ) : (
            t('common.login')
          )}
        </Button>
      </form>

      {/* Quick Demo Login (Modular - dapat dihapus kapan saja untuk mode produksi) */}
      <Separator className="my-1" />
      <QuickDemoLoginModal onSelectRole={handleQuickDemo} loading={loading} />

      {/* Link to Register */}
      <div className="text-center pt-2 text-xs text-muted-foreground">
        <span>{t('auth.noAccount')}{' '}</span>
        <Link
          to={rawRedirect ? `/register?redirect=${encodeURIComponent(rawRedirect)}` : '/register'}
          className="font-semibold text-foreground underline underline-offset-4 hover:opacity-80 transition-opacity"
        >
          {t('auth.createAccount')}
        </Link>
      </div>
    </div>
  );
};
