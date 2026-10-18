import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, AlertCircle, Loader2, CheckCircle2 } from 'lucide-react';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { PasswordStrengthMeter } from '../../components/auth/PasswordStrengthMeter';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { Label } from '../../components/ui/label';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export const ResetPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const emailParam = searchParams.get('email') || '';
  const codeParam = searchParams.get('code') || '';

  const { resetPassword, isLoading, error, clearError } = useAuth();
  const { t, language } = useLanguage();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [resetSuccess, setResetSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setFormError(null);

    if (newPassword.length < 8) {
      setFormError(language === 'en' ? 'Password must be at least 8 characters.' : 'Kata sandi minimal 8 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setFormError(language === 'en' ? 'Password confirmation does not match.' : 'Konfirmasi kata sandi tidak cocok.');
      return;
    }

    try {
      const response = await resetPassword({
        email: emailParam,
        code: codeParam,
        newPassword,
      });

      if (response.success) {
        setResetSuccess(true);
      }
    } catch (err: any) {
      setFormError(err?.message || (language === 'en' ? 'Failed to reset password.' : 'Gagal mengatur ulang kata sandi.'));
    }
  };

  return (
    <AuthLayout
      title={t('auth.resetPasswordTitle', 'Kata Sandi Baru')}
      subtitle={t('auth.resetPasswordSubtitle', 'Masukkan kata sandi baru untuk akun Anda')}
      maxWidth="sm"
    >
      {resetSuccess ? (
        <div className="text-center space-y-4 animate-in fade-in duration-200">
          <div className="w-12 h-12 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-950 dark:text-white flex items-center justify-center mx-auto">
            <CheckCircle2 size={24} />
          </div>

          <div className="space-y-1">
            <h2 className="text-lg font-bold text-zinc-950 dark:text-white">
              {language === 'en' ? 'Password Updated' : 'Kata Sandi Diperbarui'}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {language === 'en'
                ? 'Your account password has been updated successfully.'
                : 'Kata sandi akun Anda telah berhasil diperbarui.'}
            </p>
          </div>

          <div className="pt-2">
            <Button
              onClick={() => navigate('/login')}
              className="w-full h-10 font-semibold text-sm"
            >
              {language === 'en' ? 'Sign In Now' : 'Masuk Sekarang'}
            </Button>
          </div>
        </div>
      ) : (
        <>
          {/* Error Alert */}
          {(formError || error) && (
            <div className="mb-4 p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-800/80 text-zinc-900 dark:text-zinc-100 flex items-center gap-2.5 text-xs">
              <AlertCircle size={15} className="shrink-0 text-zinc-600 dark:text-zinc-300" />
              <span>{formError || error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {/* New Password */}
            <div className="space-y-1.5">
              <Label htmlFor="reset-new-password">{t('auth.password', 'Kata Sandi Baru')}</Label>
              <div className="relative">
                <Input
                  id="reset-new-password"
                  type={showPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={language === 'en' ? 'Minimum 8 characters' : 'Minimal 8 karakter'}
                  autoComplete="new-password"
                  required
                  className="h-10 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Sembunyikan' : 'Lihat'}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {newPassword && <PasswordStrengthMeter password={newPassword} />}
            </div>

            {/* Confirm Password */}
            <div className="space-y-1.5">
              <Label htmlFor="reset-confirm-password">{t('auth.confirmPassword', 'Konfirmasi Kata Sandi')}</Label>
              <Input
                id="reset-confirm-password"
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={language === 'en' ? 'Repeat new password' : 'Ulangi kata sandi baru'}
                autoComplete="new-password"
                required
                className="h-10"
              />
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-10 font-semibold text-sm"
            >
              {isLoading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>{t('common.processing', 'Menyimpan...')}</span>
                </>
              ) : (
                language === 'en' ? 'Save New Password' : 'Simpan Kata Sandi'
              )}
            </Button>
          </form>

          {/* Back link */}
          <div className="text-center pt-3.5">
            <Link
              to="/login"
              className="text-xs text-zinc-500 hover:text-zinc-950 dark:hover:text-white transition-colors"
            >
              {language === 'en' ? 'Back to Sign In' : 'Kembali ke Masuk'}
            </Link>
          </div>
        </>
      )}
    </AuthLayout>
  );
};
