import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Car, Lock, Mail, ArrowRight, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('revaldi@automobil.local');
  const [password, setPassword] = useState('SecretPassword123!');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const res = await api.post('/auth/login', { email, password });
      const { accessToken, user } = res.data.data;
      localStorage.setItem('token', accessToken);
      localStorage.setItem('user', JSON.stringify(user));

      if (user.role === 'CUSTOMER') {
        navigate('/catalog');
      } else {
        navigate('/backoffice');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login gagal. Periksa kembali email dan kata sandi Anda.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoAccount = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('SecretPassword123!');
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <Card className="max-w-md w-full border-slate-200 shadow-xl">
        <CardHeader className="text-center space-y-2">
          <div className="mx-auto w-12 h-12 bg-blue-600 text-white rounded-xl flex items-center justify-center shadow-md">
            <Car className="w-6 h-6" />
          </div>
          <CardTitle className="text-2xl font-black text-slate-900 tracking-tight">
            Portal Masuk AutoMobil
          </CardTitle>
          <CardDescription className="text-xs">
            Masuk untuk mengakses sistem internal IMS dan portal pelanggan
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          {error && (
            <div className="bg-red-50 text-red-700 text-xs p-3 rounded-lg border border-red-200 font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Email Akun</label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <Input
                  type="email"
                  required
                  className="pl-9"
                  placeholder="nama@automobil.local"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Kata Sandi</label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <Input
                  type="password"
                  required
                  className="pl-9"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold gap-2"
            >
              {isLoading ? 'Memproses...' : 'Masuk ke Sistem'} <ArrowRight className="w-4 h-4" />
            </Button>
          </form>

          {/* Quick Demo Selector */}
          <div className="pt-4 border-t border-slate-100 space-y-2">
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider text-center">
              Pilihan Demo Cepat Akun Staff
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => handleDemoAccount('revaldi@automobil.local')}
                className="p-2 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 text-left transition-colors"
              >
                <p className="font-bold text-slate-800">Admin Lead</p>
                <p className="text-[10px] text-slate-500">revaldi@automobil.local</p>
              </button>
              <button
                type="button"
                onClick={() => handleDemoAccount('sales@automobil.local')}
                className="p-2 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 text-left transition-colors"
              >
                <p className="font-bold text-slate-800">Sales Executive</p>
                <p className="text-[10px] text-slate-500">sales@automobil.local</p>
              </button>
              <button
                type="button"
                onClick={() => handleDemoAccount('finance@automobil.local')}
                className="p-2 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 text-left transition-colors"
              >
                <p className="font-bold text-slate-800">Finance Staff</p>
                <p className="text-[10px] text-slate-500">finance@automobil.local</p>
              </button>
              <button
                type="button"
                onClick={() => handleDemoAccount('workshop@automobil.local')}
                className="p-2 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 text-left transition-colors"
              >
                <p className="font-bold text-slate-800">Kepala Bengkel</p>
                <p className="text-[10px] text-slate-500">workshop@automobil.local</p>
              </button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
