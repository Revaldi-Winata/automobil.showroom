import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, AlertCircle, Loader2, Sparkles, UserCheck } from 'lucide-react';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { RulesModal, RulesTab } from '../../components/auth/RulesModal';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { Label } from '../../components/ui/label';
import { Checkbox } from '../../components/ui/checkbox';
import { useAuth, DEMO_ACCOUNTS } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { UserRole } from '../../types';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login, loginAsDemo, isLoading, error, clearError } = useAuth();
  const { t, language } = useLanguage();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [rulesModalOpen, setRulesModalOpen] = useState(false);
  const [rulesInitialTab, setRulesInitialTab] = useState<RulesTab>('terms');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setFormError(null);

    if (!email.trim()) {
      setFormError(language === 'en' ? 'Please enter your email.' : 'Masukkan email Anda.');
      return;
    }
    if (!password) {
      setFormError(language === 'en' ? 'Please enter your password.' : 'Masukkan kata sandi Anda.');
      return;
    }

    try {
      await login({
        email: email.trim(),
        password,
        rememberMe,
      });
      navigate('/dashboard');
    } catch (err: any) {
      setFormError(err?.message || (language === 'en' ? 'Invalid email or password.' : 'Email atau kata sandi salah.'));
    }
  };

  const handleQuickDemoLogin = async (role: UserRole) => {
    clearError();
    setFormError(null);
    try {
      await loginAsDemo(role);
      navigate('/dashboard');
    } catch (err: any) {
      setFormError(err?.message || 'Login demo gagal.');
    }
  };

  return (
    <AuthLayout
      title={t('auth.loginTitle', 'Masuk ke Dealership OS')}
      subtitle={t('auth.loginSubtitle', 'Masukkan kredensial untuk mengakses dasbor operasional AutoMobil')}
      maxWidth="md"
    >
      {/* Error Banner */}
      {(formError || error) && (
        <div className="mb-4 p-3 rounded-[12px] border border-rose-300 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 flex items-center gap-2.5 text-xs font-medium">
          <AlertCircle size={16} className="shrink-0 text-rose-600 dark:text-rose-400" />
          <span>{formError || error}</span>
        </div>
      )}

      {/* Main Login Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Email Field */}
        <div className="space-y-1.5">
          <Label htmlFor="login-email" className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">
            {t('auth.email', 'Email Pengguna')}
          </Label>
          <Input
            id="login-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@automobil.local"
            autoComplete="email"
            required
          />
        </div>

        {/* Password Field */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="login-password" className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              {t('auth.password', 'Kata Sandi')}
            </Label>
            <Link
              to="/forgot-password"
              className="text-xs text-zinc-500 hover:text-zinc-950 dark:hover:text-white transition-colors"
            >
              {t('auth.forgotPassword', 'Lupa kata sandi?')}
            </Link>
          </div>
          <div className="relative">
            <Input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              required
              className="pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Sembunyikan sandi' : 'Lihat sandi'}
              className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        {/* Remember Me Checkbox */}
        <div className="flex items-center gap-2.5 pt-0.5">
          <Checkbox
            id="remember-me"
            checked={rememberMe}
            onCheckedChange={(checked) => setRememberMe(!!checked)}
          />
          <label
            htmlFor="remember-me"
            className="text-xs text-zinc-600 dark:text-zinc-400 cursor-pointer select-none leading-none font-medium"
          >
            {t('auth.rememberMe', 'Ingat saya di perangkat ini')}
          </label>
        </div>

        {/* Submit Button */}
        <Button
          type="submit"
          disabled={isLoading}
          className="w-full h-11 text-xs font-bold uppercase tracking-wider shadow-tinted-sm hover:opacity-90 transition-all"
        >
          {isLoading ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              <span>{t('common.processing', 'Memverifikasi...')}</span>
            </>
          ) : (
            t('auth.signInButton', 'Masuk ke Konsol')
          )}
        </Button>
      </form>

      {/* Quick Demo Accounts Fast Switcher */}
      <div className="mt-6 pt-5 border-t border-zinc-200 dark:border-zinc-800 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 font-semibold flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-zinc-400" />
            Quick Demo Access (1-Click)
          </span>
          <span className="text-[10px] font-mono text-zinc-400">Test All 6 Roles</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.role}
              type="button"
              onClick={() => handleQuickDemoLogin(acc.role)}
              disabled={isLoading}
              className="p-2.5 rounded-[12px] bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800/80 dark:hover:bg-zinc-700 text-left border border-zinc-200 dark:border-zinc-700/60 transition-all active:scale-[0.98] group"
            >
              <div className="flex items-center justify-between mb-0.5">
                <span className="text-[11px] font-bold text-zinc-900 dark:text-white truncate">
                  {acc.role.replace('_', ' ')}
                </span>
                <UserCheck className="w-3 h-3 text-zinc-400 group-hover:text-emerald-500 transition-colors" />
              </div>
              <p className="text-[10px] font-mono text-zinc-500 truncate">{acc.name}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Link to Register */}
      <div className="text-center pt-5">
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {t('auth.dontHaveAccount', 'Belum punya akun?')}{' '}
          <Link
            to="/register"
            className="font-semibold text-zinc-950 dark:text-white underline underline-offset-4 hover:opacity-80 transition-opacity"
          >
            {t('auth.registerLink', 'Daftar Akun Baru')}
          </Link>
        </p>
      </div>

      {/* Rules & Privacy Clickable Text */}
      <div className="text-center pt-3 border-t border-zinc-200 dark:border-zinc-800/80 mt-4">
        <p className="text-[11px] text-zinc-400 dark:text-zinc-500 leading-relaxed font-mono">
          {t('auth.byContinuing', 'Dengan masuk, Anda menyetujui')}{' '}
          <button
            type="button"
            onClick={() => {
              setRulesInitialTab('terms');
              setRulesModalOpen(true);
            }}
            className="underline underline-offset-2 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white transition-colors"
          >
            {t('common.terms', 'Syarat & Ketentuan')}
          </button>{' '}
          {t('auth.and', 'serta')}{' '}
          <button
            type="button"
            onClick={() => {
              setRulesInitialTab('privacy');
              setRulesModalOpen(true);
            }}
            className="underline underline-offset-2 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white transition-colors"
          >
            {t('common.privacy', 'Kebijakan Privasi')}
          </button>
        </p>
      </div>

      {/* Rules Modal */}
      <RulesModal
        isOpen={rulesModalOpen}
        onClose={() => setRulesModalOpen(false)}
        initialTab={rulesInitialTab}
      />
    </AuthLayout>
  );
};

export default LoginPage;
