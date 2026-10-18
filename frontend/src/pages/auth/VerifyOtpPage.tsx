import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, RotateCw, AlertCircle, Loader2, CheckCircle2 } from 'lucide-react';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { Button } from '../../components/ui/button';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { cn } from '../../lib/utils';

export const VerifyOtpPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const emailParam = searchParams.get('email') || '';

  const { verifyOtp, forgotPassword, isLoading, error, clearError } = useAuth();
  const { t, language } = useLanguage();

  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [countdown, setCountdown] = useState<number>(60);
  const [canResend, setCanResend] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [verifiedSuccess, setVerifiedSuccess] = useState<boolean>(false);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Countdown timer
  useEffect(() => {
    let timer: any;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    } else {
      setCanResend(true);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  // Focus first input on mount
  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  const handleDigitChange = (index: number, value: string) => {
    const cleaned = value.replace(/[^0-9]/g, '');
    const newDigits = [...otpDigits];

    if (cleaned.length > 1) {
      const pasted = cleaned.slice(0, 6).split('');
      for (let i = 0; i < 6; i++) {
        newDigits[i] = pasted[i] || '';
      }
      setOtpDigits(newDigits);
      const nextIndex = Math.min(pasted.length, 5);
      inputRefs.current[nextIndex]?.focus();
      return;
    }

    newDigits[index] = cleaned;
    setOtpDigits(newDigits);
    clearError();
    setFormError(null);

    if (cleaned && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/[^0-9]/g, '').slice(0, 6);
    if (!pastedData) return;

    const newDigits = [...otpDigits];
    for (let i = 0; i < 6; i++) {
      newDigits[i] = pastedData[i] || '';
    }
    setOtpDigits(newDigits);
    const nextIdx = Math.min(pastedData.length, 5);
    inputRefs.current[nextIdx]?.focus();
  };

  const fullOtp = otpDigits.join('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setFormError(null);

    if (fullOtp.length !== 6) {
      setFormError(language === 'en' ? 'Please enter the complete 6-digit OTP code.' : 'Masukkan 6 digit kode OTP lengkap.');
      return;
    }

    try {
      const response = await verifyOtp({
        email: emailParam,
        code: fullOtp,
      });

      if (response.success) {
        setVerifiedSuccess(true);
        setTimeout(() => {
          navigate(
            `/reset-password?email=${encodeURIComponent(emailParam)}&code=${encodeURIComponent(fullOtp)}`
          );
        }, 1000);
      }
    } catch (err: any) {
      setFormError(err?.message || (language === 'en' ? 'Invalid verification code.' : 'Kode verifikasi tidak sesuai.'));
    }
  };

  const handleResend = async () => {
    if (!canResend || isLoading) return;
    setCanResend(false);
    setCountdown(60);
    clearError();
    setFormError(null);

    try {
      await forgotPassword({ email: emailParam });
    } catch (err: any) {
      setFormError(language === 'en' ? 'Failed to resend code.' : 'Gagal mengirim ulang kode.');
    }
  };

  return (
    <AuthLayout
      title={t('auth.verifyOtpTitle', 'Verifikasi OTP')}
      subtitle={
        emailParam
          ? language === 'en'
            ? `Enter the 6-digit code sent to ${emailParam}`
            : `Masukkan 6 digit kode yang dikirim ke ${emailParam}`
          : t('auth.verifyOtpSubtitle', 'Masukkan 6 digit kode verifikasi Anda')
      }
      maxWidth="sm"
    >
      {/* Verified Success Alert */}
      {verifiedSuccess && (
        <div className="mb-4 p-3.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-800/80 text-zinc-950 dark:text-white flex items-center gap-2.5 text-xs animate-in fade-in duration-200">
          <CheckCircle2 size={16} className="shrink-0" />
          <span>{language === 'en' ? 'Verification successful. Redirecting...' : 'Verifikasi berhasil. Mengalihkan...'}</span>
        </div>
      )}

      {/* Error Alert */}
      {(formError || error) && !verifiedSuccess && (
        <div className="mb-4 p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-800/80 text-zinc-900 dark:text-zinc-100 flex items-center gap-2.5 text-xs">
          <AlertCircle size={15} className="shrink-0 text-zinc-600 dark:text-zinc-300" />
          <span>{formError || error}</span>
        </div>
      )}

      {/* OTP Input Grid */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div
          className="flex items-center justify-between gap-2"
          onPaste={handlePaste}
        >
          {otpDigits.map((digit, idx) => (
            <input
              key={idx}
              ref={(el) => {
                inputRefs.current[idx] = el;
              }}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleDigitChange(idx, e.target.value)}
              onKeyDown={(e) => handleKeyDown(idx, e)}
              className={cn(
                'w-11 h-13 sm:w-12 sm:h-14 text-center text-xl font-bold font-mono rounded-lg',
                'bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800',
                'text-zinc-950 dark:text-white',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 dark:focus-visible:ring-white',
                'transition-all duration-150',
                digit ? 'border-zinc-950 dark:border-white' : ''
              )}
            />
          ))}
        </div>

        {/* Resend Action */}
        <div className="flex items-center justify-between text-xs">
          <span className="text-zinc-500">{language === 'en' ? "Didn't receive the code?" : 'Tidak menerima kode?'}</span>
          {canResend ? (
            <button
              type="button"
              onClick={handleResend}
              disabled={isLoading}
              className="inline-flex items-center gap-1 font-semibold text-zinc-950 dark:text-white hover:underline transition-all"
            >
              <RotateCw size={12} />
              <span>{language === 'en' ? 'Resend' : 'Kirim ulang'}</span>
            </button>
          ) : (
            <span className="font-mono text-zinc-400">
              {language === 'en' ? 'Resend in ' : 'Kirim ulang dalam '}
              {String(Math.floor(countdown / 60)).padStart(2, '0')}:
              {String(countdown % 60).padStart(2, '0')}
            </span>
          )}
        </div>

        {/* Submit Button */}
        <Button
          type="submit"
          disabled={isLoading || fullOtp.length !== 6 || verifiedSuccess}
          className="w-full h-10 font-semibold text-sm"
        >
          {isLoading ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              <span>{t('common.processing', 'Memverifikasi...')}</span>
            </>
          ) : (
            language === 'en' ? 'Verify' : 'Verifikasi'
          )}
        </Button>
      </form>

      {/* Back link */}
      <div className="text-center pt-3.5">
        <Link
          to="/forgot-password"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-950 dark:hover:text-white transition-colors"
        >
          <ArrowLeft size={13} />
          <span>{language === 'en' ? 'Change Email' : 'Ganti Email'}</span>
        </Link>
      </div>
    </AuthLayout>
  );
};
