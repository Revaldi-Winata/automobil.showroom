import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, AlertCircle, Loader2, CheckCircle2 } from 'lucide-react';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { Label } from '../../components/ui/label';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export const ForgotPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const { forgotPassword, isLoading, error, clearError } = useAuth();
  const { t, language } = useLanguage();

  const [email, setEmail] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<{ message: string; otp?: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setFormError(null);

    if (!email.trim() || !email.includes('@')) {
      setFormError(language === 'en' ? 'Please enter a valid email address.' : 'Masukkan alamat email yang valid.');
      return;
    }

    try {
      const response = await forgotPassword({ email: email.trim() });
      if (response.success) {
        setSuccessInfo({
          message: response.message,
          otp: response.simulatedOtp,
        });

        setTimeout(() => {
          navigate(`/verify-otp?email=${encodeURIComponent(email.trim())}`);
        }, 1500);
      }
    } catch (err: any) {
      setFormError(err?.message || (language === 'en' ? 'Failed to send verification code. Please try again.' : 'Gagal mengirimkan kode verifikasi. Coba lagi.'));
    }
  };

  return (
    <AuthLayout
      title={t('auth.forgotPasswordTitle', 'Lupa Kata Sandi')}
      subtitle={t('auth.forgotPasswordSubtitle', 'Masukkan email terdaftar untuk menerima kode verifikasi')}
      maxWidth="sm"
    >
      {/* Success Notification */}
      {successInfo && (
        <div className="mb-4 p-3.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-800/80 text-zinc-950 dark:text-white space-y-1.5 text-xs animate-in fade-in duration-200">
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 size={15} className="shrink-0" />
            <span>Kode verifikasi terkirim</span>
          </div>
          <p className="text-zinc-600 dark:text-zinc-400">
            {successInfo.message}
          </p>
          {successInfo.otp && (
            <div className="mt-1 p-2 rounded bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 flex items-center justify-between text-xs font-mono">
              <span className="text-zinc-500">Kode OTP:</span>
              <span className="font-bold tracking-widest text-zinc-950 dark:text-white">{successInfo.otp}</span>
            </div>
          )}
        </div>
      )}

      {/* Error Alert */}
      {(formError || error) && !successInfo && (
        <div className="mb-4 p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-800/80 text-zinc-900 dark:text-zinc-100 flex items-center gap-2.5 text-xs">
          <AlertCircle size={15} className="shrink-0 text-zinc-600 dark:text-zinc-300" />
          <span>{formError || error}</span>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="space-y-1.5">
          <Label htmlFor="forgot-email">{t('auth.email', 'Email')}</Label>
          <Input
            id="forgot-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@email.com"
            autoComplete="email"
            required
            className="h-10"
          />
        </div>

        <Button
          type="submit"
          disabled={isLoading || !!successInfo}
          className="w-full h-10 font-semibold text-sm"
        >
          {isLoading ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              <span>{t('common.processing', 'Mengirim...')}</span>
            </>
          ) : (
            language === 'en' ? 'Send Code' : 'Kirim Kode'
          )}
        </Button>
      </form>

      {/* Back to Login */}
      <div className="text-center pt-3.5">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-950 dark:hover:text-white transition-colors"
        >
          <ArrowLeft size={13} />
          <span>{language === 'en' ? 'Back to Sign In' : 'Kembali ke Masuk'}</span>
        </Link>
      </div>
    </AuthLayout>
  );
};
