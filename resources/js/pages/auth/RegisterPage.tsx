import React, { useState, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { getSafeRedirectTarget } from '../../utils/redirect';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { AlertCircle, Loader2, Eye, EyeOff, Check, X } from 'lucide-react';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rawRedirect = searchParams.get('redirect');
  const redirectTarget = getSafeRedirectTarget(rawRedirect);

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
  });

  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Sanitasi input nomor telepon: hanya menerima karakter angka (0-9) dan membatasi panjang maksimal 15 digit
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const numericOnly = e.target.value.replace(/\D/g, '').slice(0, 15);
    setFormData((prev) => ({ ...prev, phone: numericOnly }));
  };

  // Mencegah input karakter non-numerik saat penekanan tombol keyboard (strict key filtering)
  const handleNumericKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const allowedKeys = [
      'Backspace',
      'Delete',
      'Tab',
      'Escape',
      'Enter',
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'Home',
      'End',
    ];
    if (allowedKeys.includes(e.key) || e.ctrlKey || e.metaKey) {
      return;
    }
    if (!/^\d$/.test(e.key)) {
      e.preventDefault();
    }
  };

  // Penanganan input teks umum
  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  // Kriteria Kompleksitas Password berdasarkan OWASP Top 10 (A07:2021) dan NIST SP 800-63B
  const passwordCriteria = useMemo(() => {
    const pwd = formData.password;
    return [
      { id: 'length', label: 'Minimal 8 karakter', valid: pwd.length >= 8 },
      { id: 'uppercase', label: 'Huruf besar (A-Z)', valid: /[A-Z]/.test(pwd) },
      { id: 'lowercase', label: 'Huruf kecil (a-z)', valid: /[a-z]/.test(pwd) },
      { id: 'number', label: 'Angka (0-9)', valid: /[0-9]/.test(pwd) },
      { id: 'symbol', label: 'Simbol / Karakter khusus (!@#$%^&*)', valid: /[^A-Za-z0-9]/.test(pwd) },
    ];
  }, [formData.password]);

  // Status kelulusan seluruh kriteria keamanan
  const allCriteriaMet = useMemo(() => passwordCriteria.every((c) => c.valid), [passwordCriteria]);

  // Skor entropi password untuk visual progress bar (0 - 5)
  const strengthScore = useMemo(() => {
    return passwordCriteria.filter((c) => c.valid).length;
  }, [passwordCriteria]);

  // Validasi kecocokan konfirmasi password secara real-time
  const passwordMatchStatus = useMemo(() => {
    if (!confirmPassword) return null;
    return formData.password === confirmPassword;
  }, [formData.password, confirmPassword]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Verifikasi validasi password
    if (!allCriteriaMet) {
      setError('Password wajib memenuhi seluruh 5 syarat keamanan (minimal 8 karakter, huruf besar, huruf kecil, angka, dan simbol).');
      return;
    }

    // Verifikasi konfirmasi password
    if (formData.password !== confirmPassword) {
      setError('Konfirmasi password tidak cocok dengan password yang dimasukkan.');
      return;
    }

    // Verifikasi nomor telepon minimal 10 digit
    if (formData.phone.length < 10) {
      setError('Nomor telepon/WhatsApp minimal 10 digit angka.');
      return;
    }

    setLoading(true);

    try {
      await register(formData);
      navigate(redirectTarget, { replace: true });
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Registrasi gagal. Silakan periksa kembali data formulir.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title & Subtitle - Proporsional dan sejajar dengan LoginPage */}
      <div className="space-y-1.5 text-center">
        <h2 className="text-xl font-bold tracking-tight">{t('auth.createAccount')}</h2>
        <p className="text-xs text-muted-foreground">{t('auth.registerSubtitle')}</p>
      </div>

      {/* Error Alert Card */}
      {error && (
        <div className="p-3 rounded-md bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Registration Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Full Name */}
        <div className="space-y-1.5">
          <Label
            htmlFor="fullName"
            className="text-xs sm:text-sm font-medium normal-case tracking-normal text-foreground/85 block"
          >
            {t('auth.fullName')} *
          </Label>
          <Input
            id="fullName"
            name="fullName"
            placeholder="Budi Santoso"
            value={formData.fullName}
            onChange={handleTextChange}
            required
            className="rounded-lg h-10 text-sm"
          />
        </div>

        {/* 2-Column Grid: Email & Phone Number */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-end">
          <div className="space-y-1.5">
            <Label
              htmlFor="email"
              className="text-xs sm:text-sm font-medium normal-case tracking-normal text-foreground/85 block"
            >
              {t('auth.email')} *
            </Label>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="budi@example.com"
              value={formData.email}
              onChange={handleTextChange}
              required
              className="rounded-lg h-10 text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="phone"
              className="text-xs sm:text-sm font-medium normal-case tracking-normal text-foreground/85 block"
            >
              {t('auth.phone')} *
            </Label>
            <Input
              id="phone"
              name="phone"
              type="tel"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="081234567890"
              value={formData.phone}
              onChange={handlePhoneChange}
              onKeyDown={handleNumericKeyDown}
              required
              className="rounded-lg h-10 text-sm"
            />
          </div>
        </div>

        {/* Password 1: Main Password with Criteria & Strength Meter */}
        <div className="space-y-1.5">
          <Label
            htmlFor="password"
            className="text-xs sm:text-sm font-medium normal-case tracking-normal text-foreground/85 block"
          >
            {t('auth.password')} *
          </Label>

          <div className="relative">
            <Input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Minimal 8 karakter..."
              value={formData.password}
              onChange={handleTextChange}
              required
              className="rounded-lg h-10 text-sm pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-1 focus:outline-none focus-visible:ring-1 focus-visible:ring-ring rounded-md"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {/* Password Strength Progress Bar */}
          {formData.password.length > 0 && (
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-muted-foreground">Kekuatan Password:</span>
                <span
                  className={`font-semibold font-mono ${
                    strengthScore <= 2
                      ? 'text-rose-600'
                      : strengthScore <= 4
                      ? 'text-amber-600'
                      : 'text-emerald-600'
                  }`}
                >
                  {strengthScore <= 1
                    ? 'Sangat Lemah'
                    : strengthScore === 2
                    ? 'Lemah'
                    : strengthScore <= 4
                    ? 'Baik'
                    : 'Sangat Kuat'}
                </span>
              </div>
              <div className="h-1.5 w-full bg-zinc-200/80 rounded-full overflow-hidden flex gap-1 p-0.5">
                {[1, 2, 3, 4, 5].map((lvl) => (
                  <div
                    key={lvl}
                    className={`h-full flex-1 rounded-full transition-all duration-300 ${
                      strengthScore >= lvl
                        ? strengthScore <= 2
                          ? 'bg-rose-500'
                          : strengthScore <= 4
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                        : 'bg-transparent'
                    }`}
                  />
                ))}
              </div>
            </div>
          )}

          {/* OWASP Password Checklist Requirements */}
          {formData.password.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1.5 bg-muted/40 p-2.5 rounded-sm border border-border/60">
              {passwordCriteria.map((c) => (
                <div
                  key={c.id}
                  className={`flex items-center gap-1.5 text-[11px] transition-colors ${
                    c.valid ? 'text-emerald-700 font-medium' : 'text-muted-foreground'
                  }`}
                >
                  {c.valid ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <X className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                  )}
                  <span>{c.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Password 2: Confirm Password */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label
              htmlFor="confirmPassword"
              className="text-xs sm:text-sm font-medium normal-case tracking-normal text-foreground/85 block"
            >
              Konfirmasi Password *
            </Label>
            {passwordMatchStatus !== null && (
              <span
                className={`text-[11px] font-medium flex items-center gap-1 ${
                  passwordMatchStatus ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {passwordMatchStatus ? (
                  <>
                    <Check className="h-3 w-3" />
                    <span>Password cocok</span>
                  </>
                ) : (
                  <>
                    <X className="h-3 w-3" />
                    <span>Password tidak cocok</span>
                  </>
                )}
              </span>
            )}
          </div>

          <div className="relative">
            <Input
              id="confirmPassword"
              name="confirmPassword"
              type={showConfirmPassword ? 'text' : 'password'}
              placeholder="Ketik ulang password..."
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              className={`rounded-lg h-10 text-sm pr-10 transition-colors ${
                passwordMatchStatus === false
                  ? 'border-destructive focus-visible:ring-destructive/30'
                  : passwordMatchStatus === true
                  ? 'border-emerald-500 focus-visible:ring-emerald-500/30'
                  : ''
              }`}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={showConfirmPassword ? 'Sembunyikan konfirmasi password' : 'Tampilkan konfirmasi password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-1 focus:outline-none focus-visible:ring-1 focus-visible:ring-ring rounded-md"
            >
              {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Submit Button CTA */}
        <Button
          type="submit"
          disabled={loading || (formData.password.length > 0 && !allCriteriaMet)}
          className="w-full h-10 rounded-lg text-sm font-semibold mt-4 transition-all shadow-sm"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{t('common.loading')}</span>
            </span>
          ) : (
            t('common.register')
          )}
        </Button>
      </form>

      {/* Link to Login */}
      <div className="text-center pt-2 text-xs text-muted-foreground">
        <span>{t('auth.haveAccount')}{' '}</span>
        <Link
          to={rawRedirect ? `/login?redirect=${encodeURIComponent(rawRedirect)}` : '/login'}
          className="font-semibold text-foreground underline underline-offset-4 hover:opacity-80 transition-opacity"
        >
          {t('common.login')}
        </Link>
      </div>
    </div>
  );
};
