import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { crmApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { CrmCustomer, CustomerClassification } from '../../types/crm';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import {
  CustomerFormErrors,
  CustomerFormFields,
  CustomerFormValues,
} from './CustomerFormFields';
import { Loader2, Pencil } from 'lucide-react';

interface EditCustomerDialogProps {
  customer: CrmCustomer | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const toFormValues = (customer: CrmCustomer | null): CustomerFormValues => ({
  fullName: customer?.fullName ?? '',
  phone: customer?.phone ?? '',
  email: customer?.email ?? '',
  classification: (customer?.classification ?? 'INDIVIDUAL_REGULAR') as CustomerClassification,
  address: customer?.address ?? '',
  city: customer?.city ?? '',
  occupation: customer?.occupation ?? '',
});

export const EditCustomerDialog: React.FC<EditCustomerDialogProps> = ({
  customer,
  open,
  onOpenChange,
}) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [values, setValues] = useState<CustomerFormValues>(() => toFormValues(customer));
  const [errors, setErrors] = useState<CustomerFormErrors>({});

  useEffect(() => {
    if (open && customer) {
      setValues(toFormValues(customer));
      setErrors({});
    }
  }, [open, customer]);

  const initialValues = useMemo(() => toFormValues(customer), [customer]);

  const isDirty = useMemo(() => {
    if (!customer) return false;
    return (
      values.fullName.trim() !== initialValues.fullName.trim() ||
      values.phone.trim() !== initialValues.phone.trim() ||
      values.email.trim() !== initialValues.email.trim() ||
      values.classification !== initialValues.classification ||
      values.address.trim() !== initialValues.address.trim() ||
      values.city.trim() !== initialValues.city.trim() ||
      values.occupation.trim() !== initialValues.occupation.trim()
    );
  }, [customer, values, initialValues]);

  const handleFieldChange = <K extends keyof CustomerFormValues>(
    field: K,
    value: CustomerFormValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!customer) throw new Error('Pelanggan tidak ditemukan.');
      return crmApi.updateCustomer(customer.id, {
        fullName: values.fullName.trim(),
        phone: values.phone.trim(),
        email: values.email.trim() || null,
        address: values.address.trim() || null,
        city: values.city.trim() || null,
        occupation: values.occupation.trim() || null,
        classification: values.classification,
      });
    },
    onSuccess: (res: any) => {
      if (customer) {
        queryClient.invalidateQueries({ queryKey: ['crm-customers'] });
        queryClient.invalidateQueries({ queryKey: ['crm-customer-detail', customer.id] });
      }
      toast.success(res?.message || 'Data pelanggan berhasil diperbarui.');
      onOpenChange(false);
    },
    onError: (err: any) => {
      const status = err?.response?.status;
      if (status === 422 && err?.response?.data?.errors) {
        const backendErrors = err.response.data.errors as Record<string, string[]>;
        const mapped: CustomerFormErrors = {};
        if (backendErrors.fullName?.[0]) mapped.fullName = backendErrors.fullName[0];
        if (backendErrors.phone?.[0]) mapped.phone = backendErrors.phone[0];
        if (backendErrors.email?.[0]) mapped.email = backendErrors.email[0];
        if (backendErrors.classification?.[0])
          mapped.classification = backendErrors.classification[0];
        if (backendErrors.address?.[0]) mapped.address = backendErrors.address[0];
        if (backendErrors.city?.[0]) mapped.city = backendErrors.city[0];
        if (backendErrors.occupation?.[0]) mapped.occupation = backendErrors.occupation[0];
        setErrors(mapped);
        toast.error(err.response.data.message || 'Periksa kembali isian formulir.');
        return;
      }

      if (status === 403) {
        toast.error('Anda tidak memiliki akses untuk fitur Data Pelanggan.');
        return;
      }

      if (status === 404) {
        toast.error('Data pelanggan tidak ditemukan.');
        return;
      }

      toast.error(err?.response?.data?.message || 'Gagal memperbarui data pelanggan.');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isDirty || !values.fullName.trim() || values.phone.trim().length < 8) {
      return;
    }
    updateMutation.mutate();
  };

  const isSubmitDisabled =
    !isDirty ||
    !values.fullName.trim() ||
    values.phone.trim().length < 8 ||
    updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Pencil className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
            <span>Edit Data Pelanggan</span>
          </DialogTitle>
          <DialogDescription>
            Perbarui informasi kontak, klasifikasi, atau domisili pelanggan.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <CustomerFormFields
            values={values}
            errors={errors}
            onChange={handleFieldChange}
            idPrefix="edit-cust"
            layout="dialog"
          />

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={updateMutation.isPending}
            >
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitDisabled}>
              {updateMutation.isPending && (
                <Loader2 className="h-4 w-4 mr-1.5 animate-spin" strokeWidth={1.75} />
              )}
              {updateMutation.isPending ? 'Menyimpan...' : 'Simpan Perubahan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
