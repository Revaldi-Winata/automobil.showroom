import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { crmApi } from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import {
  CustomerFormErrors,
  CustomerFormFields,
  CustomerFormValues,
} from '../../../components/crm/CustomerFormFields';
import { Button } from '../../../components/ui/button';
import { ArrowLeft, Loader2 } from 'lucide-react';

const INITIAL_VALUES: CustomerFormValues = {
  fullName: '',
  phone: '',
  email: '',
  classification: 'INDIVIDUAL_REGULAR',
  address: '',
  city: '',
  occupation: '',
};

export const NewCustomerPage: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [values, setValues] = useState<CustomerFormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<CustomerFormErrors>({});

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

  const createMutation = useMutation({
    mutationFn: async () => {
      return crmApi.createCustomer({
        fullName: values.fullName.trim(),
        phone: values.phone.trim(),
        email: values.email.trim() || undefined,
        address: values.address.trim() || undefined,
        city: values.city.trim() || undefined,
        occupation: values.occupation.trim() || undefined,
        classification: values.classification,
      });
    },
    onSuccess: (res: { message?: string }) => {
      queryClient.invalidateQueries({ queryKey: ['crm-customers'] });
      toast.success(res?.message || 'Pelanggan baru berhasil didaftarkan.');
      navigate('/dashboard/crm/customers');
    },
    onError: (err: unknown) => {
      const errorObj = err as {
        response?: {
          status?: number;
          data?: { message?: string; errors?: Record<string, string[]> };
        };
      };
      const status = errorObj?.response?.status;
      const backendErrors = errorObj?.response?.data?.errors;

      if (status === 422 && backendErrors) {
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
        toast.error(errorObj.response?.data?.message || 'Periksa kembali isian formulir.');
        return;
      }

      if (status === 403) {
        toast.error('Anda tidak memiliki akses untuk fitur Data Pelanggan.');
        return;
      }

      toast.error(errorObj?.response?.data?.message || 'Gagal mendaftarkan pelanggan baru.');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!values.fullName.trim() || values.phone.trim().length < 8) {
      toast.error('Nama lengkap dan nomor WhatsApp minimal 8 digit wajib diisi.');
      return;
    }
    createMutation.mutate();
  };

  const isSubmitDisabled =
    !values.fullName.trim() || values.phone.trim().length < 8 || createMutation.isPending;

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      {/* Page Header */}
      <div className="flex items-center gap-3 border-b border-stone-200 pb-6">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => navigate('/dashboard/crm/customers')}
          aria-label="Kembali ke Data Pelanggan"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
        </Button>
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Pendaftaran Pelanggan Baru
          </h1>
          <p className="text-sm text-muted-foreground">
            Registrasi profil lengkap konsumen, kontak resmi, dan klasifikasi keanggotaan showroom.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <CustomerFormFields
          values={values}
          errors={errors}
          onChange={handleFieldChange}
          idPrefix="new-cust"
          layout="cards"
        />

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate('/dashboard/crm/customers')}
          >
            Batal
          </Button>
          <Button type="submit" disabled={isSubmitDisabled}>
            {createMutation.isPending && (
              <Loader2 className="h-4 w-4 mr-1.5 animate-spin" strokeWidth={1.75} />
            )}
            {createMutation.isPending ? 'Menyimpan...' : 'Simpan Pelanggan'}
          </Button>
        </div>
      </form>
    </div>
  );
};
