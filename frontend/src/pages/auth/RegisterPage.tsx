import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { RulesModal, RulesTab } from '../../components/auth/RulesModal';
import { PasswordStrengthMeter } from '../../components/auth/PasswordStrengthMeter';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { Label } from '../../components/ui/label';
import { Checkbox } from '../../components/ui/checkbox';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { register, isLoading, error, clearError } = useAuth();
  const { t, language } = useLanguage();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [registeredSuccess, setRegisteredSuccess] = useState(false);
  const [rulesModalOpen, setRulesModalOpen] = useState(false);
  const [rulesInitialTab, setRulesInitialTab] = useState<RulesTab>('terms');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setFormError(null);

    if (!fullName.trim()) {
      setFormError(language === 'en' ? 'Please enter your full name.' : 'Masukkan nama lengkap Anda.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setFormError(language === 'en' ? 'Please enter a valid email address.' : 'Masukkan alamat email yang valid.');
      return;
    }
    if (!phone.trim() || phone.length < 10) {
      setFormError(language === 'en' ? 'Phone number must be at least 10 digits.' : 'Nomor telepon minimal 10 digit.');
      return;
    }
    if (password.length < 8) {
      setFormError(language === 'en' ? 'Password must be at least 8 characters.' : 'Kata sandi minimal 8 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      setFormError(language === 'en' ? 'Password confirmation does not match.' : 'Konfirmasi kata sandi tidak cocok.');
      return;
    }
    if (!agreeTerms) {
      setFormError(language === 'en' ? 'You must agree to the Terms & Conditions.' : 'Anda harus menyetujui Syarat & Ketentuan.');
      return;
    }

    try {
      const result = await register({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
      });

      if (result.success) {
        setRegisteredSuccess(true);
        setTimeout(() => {
          navigate('/dashboard');
        }, 1500);
      }
    } catch (err: any) {
      setFormError(err?.message || (language === 'en' ? 'Registration failed. Please try again.' : 'Pendaftaran gagal. Silakan coba lagi.'));
    }
  };

  return (
    <AuthLayout
      title={t('auth.registerTitle', 'Daftar')}
      subtitle={t('auth.registerSubtitle', 'Lengkapi data untuk membuat akun baru')}
      maxWidth="md"
    >
      {/* Success Notification */}
      {registeredSuccess && (
        <div className="mb-3.5 p-3.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-800/80 text-zinc-950 dark:text-white flex items-center gap-2.5 text-xs animate-in fade-in duration-200">
          <CheckCircle2 size={16} className="shrink-0" />
          <span>Pendaftaran berhasil. Mengarahkan ke dasbor...</span>
        </div>
      )}

      {/* Error Alert */}
      {(formError || error) && !registeredSuccess && (
        <div className="mb-3.5 p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-800/80 text-zinc-900 dark:text-zinc-100 flex items-center gap-2.5 text-xs">
          <AlertCircle size={15} className="shrink-0 text-zinc-600 dark:text-zinc-300" />
          <span>{formError || error}</span>
        </div>
      )}

      {/* Main Registration Form */}
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {/* Full Name */}
        <div className="space-y-1.5">
          <Label htmlFor="reg-name">{t('auth.fullName', 'Nama Lengkap')}</Label>
          <Input
            id="reg-name"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder={language === 'en' ? 'Full name as per official ID' : 'Nama lengkap sesuai identitas'}
            autoComplete="name"
            required
            className="h-10"
          />
        </div>

        {/* Email & Phone Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {/* Email */}
          <div className="space-y-1.5">
            <Label htmlFor="reg-email">{t('auth.email', 'Email')}</Label>
            <Input
              id="reg-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              autoComplete="email"
              required
              className="h-10"
            />
          </div>

          {/* Phone */}
          <div className="space-y-1.5">
            <Label htmlFor="reg-phone">{t('auth.phone', 'Nomor Telepon')}</Label>
            <Input
              id="reg-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/[^0-9+]/g, ''))}
              placeholder="081234567890"
              autoComplete="tel"
              required
              className="h-10"
            />
          </div>
        </div>

        {/* Password & Confirm Password Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {/* Password */}
          <div className="space-y-1.5">
            <Label htmlFor="reg-password">{t('auth.password', 'Kata Sandi')}</Label>
            <div className="relative">
              <Input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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
          </div>

          {/* Confirm Password */}
          <div className="space-y-1.5">
            <Label htmlFor="reg-confirm-password">{t('auth.confirmPassword', 'Konfirmasi Kata Sandi')}</Label>
            <Input
              id="reg-confirm-password"
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder={language === 'en' ? 'Repeat password' : 'Ulangi kata sandi'}
              autoComplete="new-password"
              required
              className="h-10"
            />
          </div>
        </div>

        {/* Password Strength Indicator */}
        {password && <PasswordStrengthMeter password={password} />}

        {/* Terms Agreement Checkbox */}
        <div className="flex items-start gap-2.5 pt-0.5">
          <Checkbox
            id="reg-terms"
            checked={agreeTerms}
            onCheckedChange={(checked) => setAgreeTerms(!!checked)}
            className="mt-0.5"
          />
          <div className="text-xs text-zinc-600 dark:text-zinc-400 leading-snug">
            {language === 'en' ? 'I agree to the ' : 'Saya menyetujui '}
            <button
              type="button"
              onClick={() => {
                setRulesInitialTab('terms');
                setRulesModalOpen(true);
              }}
              className="font-medium text-zinc-950 dark:text-white underline underline-offset-2 hover:opacity-80 transition-opacity"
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
              className="font-medium text-zinc-950 dark:text-white underline underline-offset-2 hover:opacity-80 transition-opacity"
            >
              {t('common.privacy', 'Kebijakan Privasi')}
            </button>
            .
          </div>
        </div>

        {/* Submit Button */}
        <Button
          type="submit"
          disabled={isLoading || registeredSuccess}
          className="w-full h-10 font-semibold text-sm"
        >
          {isLoading ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              <span>{t('common.processing', 'Memproses...')}</span>
            </>
          ) : registeredSuccess ? (
            language === 'en' ? 'Successfully Registered' : 'Berhasil Terdaftar'
          ) : (
            t('auth.registerButton', 'Daftar Akun')
          )}
        </Button>
      </form>

      {/* Link to Login */}
      <div className="text-center pt-3.5">
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {t('auth.alreadyHaveAccount', 'Sudah punya akun?')}{' '}
          <Link
            to="/login"
            className="font-semibold text-zinc-950 dark:text-white underline underline-offset-4 hover:opacity-80 transition-opacity"
          >
            {t('auth.signInLink', 'Masuk')}
          </Link>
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
