import React, { useState, useEffect } from 'react';
import { User, UserRole } from '../../types/auth';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { NumericInput } from '../ui/numeric-input';
import { Label } from '../ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { UserPlus, Edit2, Loader2 } from 'lucide-react';
import { ROLE_CONFIG, SELECTABLE_ROLES } from './userConstants';

interface UserFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingUser: User | null;
  currentUserId?: number;
  isSubmitting: boolean;
  onSubmit: (payload: {
    fullName: string;
    email?: string;
    password?: string;
    phone?: string;
    role: UserRole;
  }) => void;
}

export const UserFormDialog: React.FC<UserFormDialogProps> = ({
  open,
  onOpenChange,
  editingUser,
  currentUserId,
  isSubmitting,
  onSubmit,
}) => {
  const isEdit = Boolean(editingUser);
  const isSelf = Boolean(editingUser && currentUserId && editingUser.id === currentUserId);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>('SALES');

  useEffect(() => {
    if (open) {
      setFullName(editingUser?.fullName || '');
      setEmail(editingUser?.email || '');
      setPassword('');
      setPhone(editingUser?.phone || '');
      setRole((editingUser?.role as UserRole) || 'SALES');
    }
  }, [open, editingUser]);

  const isDirty = isEdit
    ? fullName.trim() !== (editingUser?.fullName || '').trim() ||
      phone.trim() !== (editingUser?.phone || '').trim() ||
      role !== editingUser?.role
    : true;

  const canSubmit = isEdit
    ? fullName.trim().length > 0 && isDirty && !isSubmitting
    : fullName.trim().length > 0 && email.trim().length > 0 && password.length >= 6 && !isSubmitting;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    onSubmit({
      fullName: fullName.trim(),
      email: isEdit ? undefined : email.trim(),
      password: isEdit ? undefined : password,
      phone: phone.trim() || undefined,
      role,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {isEdit ? (
                <Edit2 className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
              ) : (
                <UserPlus className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
              )}
              {isEdit ? 'Ubah Data & Peran Staf' : 'Tambah Staf Baru'}
            </DialogTitle>
            <DialogDescription>
              {isEdit ? 'Perbarui informasi profil dan hak akses pengguna.' : 'Buat akun staf baru untuk mengakses dashboard operasional.'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="user-fullname">Nama Lengkap *</Label>
              <Input
                id="user-fullname"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nama lengkap staf"
                required
              />
            </div>

            {!isEdit && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="user-email">Alamat Email *</Label>
                  <Input
                    id="user-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="staf@automobil.id"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="user-password">Kata Sandi Awal *</Label>
                  <Input
                    id="user-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    required
                  />
                </div>
              </>
            )}

            <div className="space-y-2">
              <Label htmlFor="user-phone">Nomor Telepon / WhatsApp</Label>
              <NumericInput
                id="user-phone"
                value={phone}
                onValueChange={setPhone}
                placeholder="081234567890"
                maxLength={20}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="user-role">Peran Sistem *</Label>
              <Select value={role} onValueChange={(v) => setRole(v as UserRole)} disabled={isSelf}>
                <SelectTrigger id="user-role">
                  <SelectValue placeholder="Pilih peran" />
                </SelectTrigger>
                <SelectContent>
                  {SELECTABLE_ROLES.map((r) => (
                    <SelectItem key={r} value={r}>
                      {ROLE_CONFIG[r].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {isSelf && <p className="text-xs text-muted-foreground">Peran akun Anda sendiri tidak dapat diubah.</p>}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Batal
            </Button>
            <Button type="submit" disabled={!canSubmit}>
              {isSubmitting && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" strokeWidth={1.75} />}
              {isEdit ? 'Simpan Perubahan' : 'Simpan Staf'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
