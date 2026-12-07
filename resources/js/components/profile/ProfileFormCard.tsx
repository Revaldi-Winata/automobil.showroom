import React, { useState, useEffect, useMemo } from 'react';
import { AxiosError } from 'axios';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authApi, customerPortalApi } from '../../services/api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { NumericInput } from '../ui/numeric-input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { User, Mail, Phone, CreditCard, MapPin, Loader2, Save } from 'lucide-react';

const DEFAULT_CITY = 'Kota Tangerang Selatan';
const DEFAULT_ADDRESS = 'Jl. Raya Puspiptek No. 46, Buaran, Kec. Pamulang, Kota Tangerang Selatan, Banten 15310';

export const ProfileFormCard: React.FC = () => {
  const { user, role, updateUser } = useAuth();
  const { toast } = useToast();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [identityNumber, setIdentityNumber] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [loadedInitial, setLoadedInitial] = useState<{
    fullName: string;
    phone: string;
    identityNumber: string;
    city: string;
    address: string;
  } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [isSaving, setIsSaving] = useState(false);

  const initialValues = useMemo(() => {
    if (loadedInitial) return loadedInitial;
    const profile = user?.customerProfile;
    return {
      fullName: user?.fullName || '',
      phone: user?.phone || profile?.phone || '',
      identityNumber: profile?.identityNumber || '',
      city: profile?.city || DEFAULT_CITY,
      address: profile?.address || DEFAULT_ADDRESS,
    };
  }, [user, loadedInitial]);

  useEffect(() => {
    if (role !== 'CUSTOMER') return;
    let active = true;
    customerPortalApi
      .getProfile()
      .then((res) => {
        if (!active || !res?.data) return;
        setLoadedInitial({
          fullName: res.data.fullName || '',
          phone: res.data.phone || '',
          identityNumber: res.data.identityNumber || '',
          city: res.data.city || '',
          address: res.data.address || '',
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [role]);

  useEffect(() => {
    setFullName(initialValues.fullName);
    setPhone(initialValues.phone);
    setIdentityNumber(initialValues.identityNumber);
    setCity(initialValues.city);
    setAddress(initialValues.address);
  }, [initialValues]);

  const isDirty =
    fullName.trim() !== initialValues.fullName.trim() ||
    phone.trim() !== initialValues.phone.trim() ||
    identityNumber.trim() !== initialValues.identityNumber.trim() ||
    city.trim() !== initialValues.city.trim() ||
    address.trim() !== initialValues.address.trim();

  const canSubmit = fullName.trim().length > 0 && isDirty && !isSaving;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    setIsSaving(true);
    setFieldErrors({});
    try {
      if (role === 'CUSTOMER') {
        const res = await customerPortalApi.updateProfile({
          fullName: fullName.trim(),
          phone: phone.trim(),
          identityNumber: identityNumber.trim() || null,
          city: city.trim() || null,
          address: address.trim() || null,
        });
        if (res.success && res.data) {
          setLoadedInitial({
            fullName: res.data.fullName || '',
            phone: res.data.phone || '',
            identityNumber: res.data.identityNumber || '',
            city: res.data.city || '',
            address: res.data.address || '',
          });
          if (user) {
            updateUser({
              ...user,
              fullName: res.data.fullName,
              phone: res.data.phone,
              customerProfile: {
                ...(user.customerProfile || {}),
                phone: res.data.phone,
                address: res.data.address,
                city: res.data.city,
                identityNumber: res.data.identityNumber,
              },
            } as any);
          }
          toast.success('Profil berhasil diperbarui', 'Profil Diperbarui');
        }
      } else {
        const res = await authApi.updateProfile({
          fullName: fullName.trim(),
          phone: phone.trim() || undefined,
          identityNumber: identityNumber.trim() || undefined,
          city: city.trim() || undefined,
          address: address.trim() || undefined,
        });

        if (res.success && res.data) {
          updateUser(res.data);
          toast.success(res.message || 'Data profil Anda berhasil disimpan.', 'Profil Diperbarui');
        }
      }
    } catch (err) {
      const axiosErr = err as AxiosError<{ message?: string; errors?: Record<string, string[]> }>;
      if (axiosErr?.response?.status === 422 && axiosErr.response.data?.errors) {
        setFieldErrors(axiosErr.response.data.errors);
      }
      const msg = axiosErr?.response?.data?.message || 'Gagal memperbarui profil.';
      toast.error(msg, 'Gagal Menyimpan');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card className="rounded-xl border-border bg-card">
      <form onSubmit={handleSubmit}>
        <CardHeader>
          <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
            <User className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
            Informasi Pribadi
          </CardTitle>
          <CardDescription>Perbarui nama lengkap, kontak telepon, dan alamat operasional Anda.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="profile-fullname">Nama Lengkap *</Label>
              <Input
                id="profile-fullname"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Masukkan nama lengkap"
                required
              />
              {fieldErrors.fullName?.[0] && <p className="text-xs text-rose-600">{fieldErrors.fullName[0]}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-email" className="flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                Alamat Email
              </Label>
              <Input id="profile-email" value={user?.email || ''} disabled className="bg-muted text-muted-foreground" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-phone" className="flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                Nomor Telepon / WhatsApp
              </Label>
              <NumericInput
                id="profile-phone"
                value={phone}
                onValueChange={setPhone}
                placeholder="081234567890"
                maxLength={20}
              />
              {fieldErrors.phone?.[0] && <p className="text-xs text-rose-600">{fieldErrors.phone[0]}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-nik" className="flex items-center gap-1.5">
                <CreditCard className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                Nomor Identitas (NIK)
              </Label>
              <NumericInput
                id="profile-nik"
                value={identityNumber}
                onValueChange={setIdentityNumber}
                placeholder="3674xxxxxxxxxxxx"
                maxLength={20}
              />
              {fieldErrors.identityNumber?.[0] && (
                <p className="text-xs text-rose-600">{fieldErrors.identityNumber[0]}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="profile-city" className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
              Kota / Kabupaten
            </Label>
            <Input id="profile-city" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Kota Tangerang Selatan" />
          </div>

          <div className="space-y-2">
            <Label htmlFor="profile-address">Alamat Lengkap</Label>
            <Textarea
              id="profile-address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Masukkan alamat lengkap"
              rows={3}
            />
          </div>
        </CardContent>
        <CardFooter className="border-t border-border pt-4 flex justify-end">
          <Button type="submit" disabled={!canSubmit}>
            {isSaving ? (
              <Loader2 className="h-4 w-4 mr-1.5 animate-spin" strokeWidth={1.75} />
            ) : (
              <Save className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
            )}
            Simpan Perubahan
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
};
