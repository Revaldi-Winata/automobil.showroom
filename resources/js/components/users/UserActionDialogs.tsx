import React, { useState, useEffect } from 'react';
import { User } from '../../types/auth';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../ui/dialog';
import { KeyRound, ShieldAlert, Loader2 } from 'lucide-react';

interface UserResetPasswordDialogProps {
  user: User | null;
  onOpenChange: (open: boolean) => void;
  isSubmitting: boolean;
  onConfirm: (userId: number, newPassword: string) => void;
}

export const UserResetPasswordDialog: React.FC<UserResetPasswordDialogProps> = ({
  user,
  onOpenChange,
  isSubmitting,
  onConfirm,
}) => {
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    if (user) setNewPassword('');
  }, [user]);

  const canSubmit = newPassword.length >= 6 && !isSubmitting;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !canSubmit) return;
    onConfirm(user.id, newPassword);
  };

  return (
    <Dialog open={Boolean(user)} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
              Reset Kata Sandi
            </DialogTitle>
            <DialogDescription>
              Tetapkan kata sandi baru untuk akun <strong>{user?.fullName}</strong>.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-4">
            <Label htmlFor="reset-password-input">Kata Sandi Baru *</Label>
            <Input
              id="reset-password-input"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              required
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Batal
            </Button>
            <Button type="submit" disabled={!canSubmit}>
              {isSubmitting && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" strokeWidth={1.75} />}
              Simpan Kata Sandi
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

interface UserStatusConfirmDialogProps {
  user: User | null;
  onOpenChange: (open: boolean) => void;
  isSubmitting: boolean;
  onConfirm: (user: User) => void;
}

export const UserStatusConfirmDialog: React.FC<UserStatusConfirmDialogProps> = ({
  user,
  onOpenChange,
  isSubmitting,
  onConfirm,
}) => {
  const isActive = user?.isActive ?? true;

  return (
    <Dialog open={Boolean(user)} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldAlert className={`h-4 w-4 ${isActive ? 'text-destructive' : 'text-emerald-600'}`} strokeWidth={1.75} />
            {isActive ? 'Nonaktifkan Akun' : 'Aktifkan Akun'}
          </DialogTitle>
          <DialogDescription>
            {isActive
              ? `Akun ${user?.fullName} tidak akan dapat masuk ke sistem setelah dinonaktifkan.`
              : `Akun ${user?.fullName} akan diaktifkan kembali dan dapat mengakses sistem.`}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
            Batal
          </Button>
          <Button
            type="button"
            variant={isActive ? 'destructive' : 'default'}
            disabled={isSubmitting}
            onClick={() => user && onConfirm(user)}
          >
            {isSubmitting && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" strokeWidth={1.75} />}
            {isActive ? 'Nonaktifkan' : 'Aktifkan'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
