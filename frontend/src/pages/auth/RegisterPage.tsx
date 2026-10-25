import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { AlertCircle, ArrowRight } from 'lucide-react';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    identityNumber: '',
    address: '',
    city: '',
  });

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await register(formData);
      navigate('/dashboard');
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Registrasi gagal. Periksa kembali kelengkapan formulir.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1.5 text-center">
        <h2 className="text-xl font-bold tracking-tight">{t('auth.createAccount')}</h2>
        <p className="text-xs text-muted-foreground">{t('auth.registerSubtitle')}</p>
      </div>

      {error && (
        <div className="p-3 rounded-[12px] bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="space-y-1">
          <Label htmlFor="fullName">{t('auth.fullName')} *</Label>
          <Input
            id="fullName"
            name="fullName"
            placeholder="Ahmad Zulkarnain"
            value={formData.fullName}
            onChange={handleChange}
            required
            className="rounded-[12px] h-9 text-xs"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label htmlFor="email">{t('auth.email')} *</Label>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="ahmad@gmail.com"
              value={formData.email}
              onChange={handleChange}
              required
              className="rounded-[12px] h-9 text-xs"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="phone">{t('auth.phone')} *</Label>
            <Input
              id="phone"
              name="phone"
              placeholder="081234567890"
              value={formData.phone}
              onChange={handleChange}
              required
              className="rounded-[12px] h-9 text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label htmlFor="identityNumber">{t('auth.identityNumber')}</Label>
            <Input
              id="identityNumber"
              name="identityNumber"
              placeholder="3271012304950001"
              value={formData.identityNumber}
              onChange={handleChange}
              className="rounded-[12px] h-9 text-xs"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="city">{t('auth.city')}</Label>
            <Input
              id="city"
              name="city"
              placeholder="Jakarta Selatan"
              value={formData.city}
              onChange={handleChange}
              className="rounded-[12px] h-9 text-xs"
            />
          </div>
        </div>

        <div className="space-y-1">
          <Label htmlFor="address">{t('auth.address')}</Label>
          <Input
            id="address"
            name="address"
            placeholder="Jl. Sudirman No. 12"
            value={formData.address}
            onChange={handleChange}
            className="rounded-[12px] h-9 text-xs"
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="password">{t('auth.password')} * (Min. 8 karakter)</Label>
          <Input
            id="password"
            name="password"
            type="password"
            placeholder="••••••••"
            value={formData.password}
            onChange={handleChange}
            required
            minLength={8}
            className="rounded-[12px] h-9 text-xs"
          />
        </div>

        <Button
          type="submit"
          disabled={loading}
          className="w-full h-11 rounded-[14px] text-sm font-semibold mt-4"
        >
          {loading ? t('common.loading') : t('common.register')}
          {!loading && <ArrowRight className="h-4 w-4 ml-2" />}
        </Button>
      </form>

      <div className="text-center pt-2 text-xs text-muted-foreground">
        <span>{t('auth.haveAccount')} </span>
        <Link to="/login" className="font-semibold text-foreground underline underline-offset-4 hover:opacity-80">
          {t('common.login')}
        </Link>
      </div>
    </div>
  );
};
