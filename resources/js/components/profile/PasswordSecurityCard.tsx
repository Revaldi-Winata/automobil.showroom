import React, { useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { authApi } from '../../services/api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Lock, Eye, EyeOff, Loader2, KeyRound } from 'lucide-react';

export const PasswordSecurityCard: React.FC = () => {
  const { toast } = useToast();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  const isMismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;
  const isTooShort = newPassword.length > 0 && newPassword.length < 6;
  const canSubmit =
    currentPassword.length > 0 &&
    newPassword.length >= 6 &&
    newPassword === confirmPassword &&
    !isUpdating;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    setIsUpdating(true);
    try {
      const res = await authApi.updatePassword({ currentPassword, newPassword });
      if (res.success) {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        toast.success(res.message || 'Kata sandi Anda berhasil diubah.', 'Kata Sandi Diperbarui');
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Gagal memperbarui kata sandi.';
      toast.error(msg, 'Gagal Memperbarui');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <Card className="rounded-xl border-border bg-card">
      <form onSubmit={handleSubmit}>
        <CardHeader>
          <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
            <Lock className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
            Keamanan & Kata Sandi
          </CardTitle>
          <CardDescription>Gunakan minimal 6 karakter kombinasi huruf dan angka untuk menjaga keamanan akun.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 max-w-lg">
          <div className="space-y-2">
            <Label htmlFor="current-password">Kata Sandi Saat Ini *</Label>
            <div className="relative">
              <Input
                id="current-password"
                type={showCurrent ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Masukkan kata sandi saat ini"
                required
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 -translate-y-1/2"
                onClick={() => setShowCurrent((v) => !v)}
                aria-label="Tampilkan kata sandi saat ini"
              >
                {showCurrent ? <EyeOff className="h-4 w-4" strokeWidth={1.75} /> : <Eye className="h-4 w-4" strokeWidth={1.75} />}
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="new-password">Kata Sandi Baru *</Label>
            <div className="relative">
              <Input
                id="new-password"
                type={showNew ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                required
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 -translate-y-1/2"
                onClick={() => setShowNew((v) => !v)}
                aria-label="Tampilkan kata sandi baru"
              >
                {showNew ? <EyeOff className="h-4 w-4" strokeWidth={1.75} /> : <Eye className="h-4 w-4" strokeWidth={1.75} />}
              </Button>
            </div>
            {isTooShort && <p className="text-xs text-rose-600">Kata sandi baru minimal 6 karakter.</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirm-password">Konfirmasi Kata Sandi Baru *</Label>
            <div className="relative">
              <Input
                id="confirm-password"
                type={showConfirm ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ulangi kata sandi baru"
                required
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 -translate-y-1/2"
                onClick={() => setShowConfirm((v) => !v)}
                aria-label="Tampilkan konfirmasi kata sandi"
              >
                {showConfirm ? <EyeOff className="h-4 w-4" strokeWidth={1.75} /> : <Eye className="h-4 w-4" strokeWidth={1.75} />}
              </Button>
            </div>
            {isMismatch && <p className="text-xs text-rose-600">Konfirmasi kata sandi tidak cocok.</p>}
          </div>
        </CardContent>
        <CardFooter className="border-t border-border pt-4 flex justify-end">
          <Button type="submit" disabled={!canSubmit}>
            {isUpdating ? (
              <Loader2 className="h-4 w-4 mr-1.5 animate-spin" strokeWidth={1.75} />
            ) : (
              <KeyRound className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
            )}
            Perbarui Kata Sandi
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
};
