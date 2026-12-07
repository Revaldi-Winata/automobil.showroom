import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Loader2, Settings2 } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { financingApi, LeasingProvider } from '../../services/api';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { NumericInput } from '../ui/numeric-input';
import { Switch } from '../ui/switch';

interface ManageLeasingProvidersModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ManageLeasingProvidersModal: React.FC<ManageLeasingProvidersModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [editingProvider, setEditingProvider] = useState<LeasingProvider | null>(null);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [defaultInterestRateStr, setDefaultInterestRateStr] = useState('4.5');
  const [isActive, setIsActive] = useState(true);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['leasing-providers'],
    queryFn: () => financingApi.getProviders(),
    enabled: isOpen,
  });

  const providers: LeasingProvider[] = data?.data?.items || [];

  const resetForm = () => {
    setEditingProvider(null);
    setName('');
    setCode('');
    setDefaultInterestRateStr('4.5');
    setIsActive(true);
    setConfirmDeleteId(null);
  };

  const handleEditSelect = (provider: LeasingProvider) => {
    setEditingProvider(provider);
    setName(provider.name);
    setCode(provider.code || '');
    setDefaultInterestRateStr(String(provider.defaultInterestRate));
    setIsActive(provider.isActive);
    setConfirmDeleteId(null);
  };

  const saveMutation = useMutation({
    mutationFn: () => {
      const rate = Number(defaultInterestRateStr) || 0;
      if (editingProvider) {
        return financingApi.updateProvider(editingProvider.id, {
          name: name.trim(),
          code: code.trim() || null,
          defaultInterestRate: rate,
          isActive,
        });
      }
      return financingApi.createProvider({
        name: name.trim(),
        code: code.trim() || null,
        defaultInterestRate: rate,
        isActive,
      });
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['leasing-providers'] });
      toast.success(
        res.message || 'Data mitra leasing berhasil disimpan.',
        editingProvider ? 'Mitra Diperbarui' : 'Mitra Ditambahkan'
      );
      resetForm();
    },
    onError: (err: any) => {
      toast.error(
        err.response?.data?.message || 'Gagal menyimpan data mitra leasing.',
        'Operasi Gagal'
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => financingApi.deleteProvider(id),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['leasing-providers'] });
      toast.success(res.message || 'Mitra leasing berhasil dihapus.', 'Mitra Dihapus');
      setConfirmDeleteId(null);
      if (editingProvider?.id === confirmDeleteId) {
        resetForm();
      }
    },
    onError: (err: any) => {
      toast.error(
        err.response?.data?.message || 'Gagal menghapus mitra leasing.',
        'Tidak Dapat Menghapus'
      );
      setConfirmDeleteId(null);
    },
  });

  const hasChanges = editingProvider
    ? name.trim() !== editingProvider.name ||
      (code.trim() || '') !== (editingProvider.code || '') ||
      Number(defaultInterestRateStr) !== editingProvider.defaultInterestRate ||
      isActive !== editingProvider.isActive
    : true;

  const isFormValid =
    name.trim().length > 0 &&
    defaultInterestRateStr.trim().length > 0 &&
    Number(defaultInterestRateStr) >= 0 &&
    hasChanges;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isFormValid || saveMutation.isPending) return;
    saveMutation.mutate();
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          resetForm();
          onClose();
        }
      }}
    >
      <DialogContent className="sm:max-w-xl overflow-hidden border bg-card flex flex-col max-h-[85vh]">
        <DialogHeader className="p-5 pb-4 bg-stone-50 border-b border-border shrink-0">
          <DialogTitle className="flex items-center gap-2 text-base font-semibold tracking-tight text-foreground">
            <Settings2 className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
            <span>Kelola Mitra Leasing</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Tambah, ubah bunga default, atau nonaktifkan lembaga pembiayaan mitra dealer.
          </DialogDescription>
        </DialogHeader>

        <div className="p-5 space-y-5 overflow-y-auto flex-1">
          <form onSubmit={handleSubmit} className="p-4 rounded-xl bg-stone-50 border border-border space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground">
                {editingProvider ? `Edit Mitra: ${editingProvider.name}` : 'Tambah Mitra Baru'}
              </span>
              {editingProvider && (
                <Button type="button" variant="outline" size="sm" onClick={resetForm}>
                  Batal Edit
                </Button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  Nama Mitra <span className="text-rose-600">*</span>
                </Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Mis. BCA Finance"
                  disabled={saveMutation.isPending}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Kode Singkat</Label>
                <Input
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="BCAF"
                  maxLength={30}
                  className="font-mono uppercase"
                  disabled={saveMutation.isPending}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  Bunga Default (%) <span className="text-rose-600">*</span>
                </Label>
                <NumericInput
                  allowDecimal
                  value={defaultInterestRateStr}
                  onValueChange={setDefaultInterestRateStr}
                  placeholder="4.5"
                  disabled={saveMutation.isPending}
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border bg-card px-3 h-9">
                <span className="text-xs font-medium text-foreground">Status Aktif</span>
                <Switch
                  checked={isActive}
                  onCheckedChange={setIsActive}
                  disabled={saveMutation.isPending}
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <Button type="submit" size="sm" disabled={saveMutation.isPending || !isFormValid}>
                {saveMutation.isPending && (
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" strokeWidth={1.75} />
                )}
                <span>{saveMutation.isPending ? 'Menyimpan...' : 'Simpan Mitra'}</span>
              </Button>
            </div>
          </form>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-foreground">Daftar Mitra Terdaftar</div>

            {isLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((idx) => (
                  <div key={idx} className="h-12 w-full rounded-lg bg-stone-100 animate-pulse" />
                ))}
              </div>
            ) : isError ? (
              <div className="p-4 rounded-xl border border-border flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-rose-600">
                  <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  <span>Gagal memuat daftar mitra leasing.</span>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
                  Coba Lagi
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-border rounded-xl border border-border overflow-hidden">
                {providers.map((provider) => (
                  <div key={provider.id} className="p-3 bg-card space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-medium text-foreground truncate">
                            {provider.name}
                          </span>
                          {provider.code && (
                            <span className="font-mono text-xs text-muted-foreground">
                              ({provider.code})
                            </span>
                          )}
                          <Badge variant={provider.isActive ? 'success' : 'secondary'}>
                            {provider.isActive ? 'Aktif' : 'Nonaktif'}
                          </Badge>
                        </div>
                        <div className="text-xs text-muted-foreground font-mono tabular-nums mt-0.5">
                          Bunga default {provider.defaultInterestRate}% &bull;{' '}
                          {provider.applicationsCount} aplikasi
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditSelect(provider)}
                        >
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setConfirmDeleteId(provider.id)}
                          disabled={deleteMutation.isPending}
                        >
                          Hapus
                        </Button>
                      </div>
                    </div>

                    {confirmDeleteId === provider.id && (
                      <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs">
                        <span className="text-rose-700 font-medium">
                          Hapus mitra {provider.name}?
                        </span>
                        <div className="flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setConfirmDeleteId(null)}
                            disabled={deleteMutation.isPending}
                          >
                            Batal
                          </Button>
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            onClick={() => deleteMutation.mutate(provider.id)}
                            disabled={deleteMutation.isPending}
                          >
                            {deleteMutation.isPending && (
                              <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" strokeWidth={1.75} />
                            )}
                            Hapus
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="p-4 px-5 bg-card border-t border-border shrink-0 flex flex-row items-center justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              resetForm();
              onClose();
            }}
          >
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
