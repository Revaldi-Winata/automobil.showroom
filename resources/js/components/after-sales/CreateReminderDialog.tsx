import React, { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { useQuery } from '@tanstack/react-query';
import { crmApi } from '../../services/api';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { NumericInput } from '../ui/numeric-input';
import { DatePicker } from '../ui/date-picker';
import { Alert, AlertDescription } from '../ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { AlertCircle, Bell, Loader2 } from 'lucide-react';

interface CreateReminderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isPending: boolean;
  onSubmit: (payload: {
    customerId: number;
    reminderDate: string;
    serviceMileage: number;
    reminderNotes: string;
  }) => void;
}

export const CreateReminderDialog: React.FC<CreateReminderDialogProps> = ({
  open, onOpenChange, isPending, onSubmit,
}) => {
  const [customerId, setCustomerId] = useState('');
  const [reminderDate, setReminderDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [serviceMileage, setServiceMileage] = useState('5000');
  const [reminderNotes, setReminderNotes] = useState('');

  const { data: customersData, isLoading, isError, refetch } = useQuery({
    queryKey: ['crm', 'customers', 'select-list'],
    queryFn: () => crmApi.getCustomers({ limit: 100 }),
    enabled: open,
  });

  const customers: Array<{ id: number; fullName?: string; full_name?: string; phone?: string | null }> =
    Array.isArray(customersData?.data) ? customersData.data : (customersData?.data?.items || []);

  useEffect(() => {
    if (open) {
      setCustomerId('');
      setReminderDate(format(new Date(), 'yyyy-MM-dd'));
      setServiceMileage('5000');
      setReminderNotes('');
    }
  }, [open]);

  const parsedMileage = Number(serviceMileage);
  const isFormValid =
    Boolean(customerId) &&
    Boolean(reminderDate) &&
    Number.isInteger(parsedMileage) &&
    parsedMileage >= 1 &&
    parsedMileage <= 1000000 &&
    reminderNotes.trim().length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid) return;
    onSubmit({
      customerId: Number(customerId),
      reminderDate: new Date(`${reminderDate}T09:00:00`).toISOString(),
      serviceMileage: parsedMileage,
      reminderNotes: reminderNotes.trim(),
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-flush-orange-600" />
            <span>Tambah Pengingat Servis</span>
          </DialogTitle>
          <DialogDescription>
            Jadwalkan pengingat servis berkala untuk pelanggan melalui antrean WhatsApp.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs">Pelanggan *</Label>
            {isError ? (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="flex items-center justify-between gap-2 text-xs">
                  <span>Gagal memuat daftar pelanggan.</span>
                  <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>Muat Ulang</Button>
                </AlertDescription>
              </Alert>
            ) : (
              <Select value={customerId} onValueChange={setCustomerId} disabled={isLoading || customers.length === 0}>
                <SelectTrigger className="text-xs">
                  {isLoading ? (
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Memuat pelanggan...
                    </span>
                  ) : (
                    <SelectValue placeholder="Pilih pelanggan..." />
                  )}
                </SelectTrigger>
                <SelectContent>
                  {customers.map((c) => {
                    const name = c.fullName || c.full_name || `Pelanggan #${c.id}`;
                    return (
                      <SelectItem key={c.id} value={String(c.id)} className="text-xs">
                        {name} {c.phone ? `(${c.phone})` : '(Tanpa No. HP)'}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Tanggal Pengingat *</Label>
              <DatePicker
                value={reminderDate}
                onChange={(d) => setReminderDate(format(d, 'yyyy-MM-dd'))}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Target KM *</Label>
              <NumericInput
                value={serviceMileage}
                onValueChange={setServiceMileage}
                placeholder="5000"
                className="h-9 text-xs"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Catatan Servis *</Label>
            <Textarea
              value={reminderNotes}
              onChange={(e) => setReminderNotes(e.target.value)}
              maxLength={255}
              rows={3}
              placeholder="Contoh: Servis berkala 5.000 KM / ganti oli mesin"
              className="text-xs"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
              Batal
            </Button>
            <Button type="submit" disabled={!isFormValid || isPending || isLoading || isError}>
              {isPending && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
              Simpan Pengingat
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
