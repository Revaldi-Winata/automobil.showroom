import React from 'react';
import { CustomerClassification } from '../../types/crm';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { NumericInput } from '../ui/numeric-input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { Textarea } from '../ui/textarea';
import { Briefcase, Mail, MapPin, Phone, User } from 'lucide-react';

export interface CustomerFormValues {
  fullName: string;
  phone: string;
  email: string;
  classification: CustomerClassification;
  address: string;
  city: string;
  occupation: string;
}

export type CustomerFormErrors = Partial<Record<keyof CustomerFormValues, string>>;

interface CustomerFormFieldsProps {
  values: CustomerFormValues;
  errors?: CustomerFormErrors;
  onChange: <K extends keyof CustomerFormValues>(field: K, value: CustomerFormValues[K]) => void;
  idPrefix?: string;
  layout?: 'cards' | 'dialog';
}

export const CustomerFormFields: React.FC<CustomerFormFieldsProps> = ({
  values,
  errors = {},
  onChange,
  idPrefix = 'cust',
  layout = 'cards',
}) => {
  const identityFields = (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-name`}>
          Nama Lengkap <span className="text-destructive">*</span>
        </Label>
        <div className="relative">
          <User
            className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none"
            strokeWidth={1.75}
          />
          <Input
            id={`${idPrefix}-name`}
            required
            placeholder="Contoh: Hendra Pratama"
            value={values.fullName}
            onChange={(e) => onChange('fullName', e.target.value)}
            className="pl-9"
          />
        </div>
        {errors.fullName && <p className="text-xs text-destructive">{errors.fullName}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-phone`}>
          Nomor WhatsApp / Telepon <span className="text-destructive">*</span>
        </Label>
        <div className="relative">
          <Phone
            className="absolute left-3 top-3 h-4 w-4 text-muted-foreground pointer-events-none"
            strokeWidth={1.75}
          />
          <NumericInput
            id={`${idPrefix}-phone`}
            required
            placeholder="Contoh: 081234567890"
            value={values.phone}
            onValueChange={(val) => onChange('phone', val)}
            className="pl-9"
          />
        </div>
        {errors.phone && <p className="text-xs text-destructive">{errors.phone}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-email`}>Alamat Email (Opsional)</Label>
        <div className="relative">
          <Mail
            className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none"
            strokeWidth={1.75}
          />
          <Input
            id={`${idPrefix}-email`}
            type="email"
            placeholder="hendra@example.com"
            value={values.email}
            onChange={(e) => onChange('email', e.target.value)}
            className="pl-9 font-mono"
          />
        </div>
        {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-class`}>Klasifikasi Pelanggan</Label>
        <Select
          value={values.classification}
          onValueChange={(val) => onChange('classification', val as CustomerClassification)}
        >
          <SelectTrigger id={`${idPrefix}-class`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="INDIVIDUAL_REGULAR">Pelanggan Reguler</SelectItem>
            <SelectItem value="INDIVIDUAL_VIP">Pelanggan VIP</SelectItem>
            <SelectItem value="CORPORATE">Entitas Korporasi</SelectItem>
          </SelectContent>
        </Select>
        {errors.classification && (
          <p className="text-xs text-destructive">{errors.classification}</p>
        )}
      </div>
    </div>
  );

  const addressFields = (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="space-y-2 md:col-span-2">
        <Label htmlFor={`${idPrefix}-address`}>Alamat Lengkap Domisili</Label>
        <Textarea
          id={`${idPrefix}-address`}
          rows={2}
          placeholder="Jl. Boulevard Raya Blok A4 No. 12"
          value={values.address}
          onChange={(e) => onChange('address', e.target.value)}
        />
        {errors.address && <p className="text-xs text-destructive">{errors.address}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-city`}>Kota / Kabupaten</Label>
        <Input
          id={`${idPrefix}-city`}
          placeholder="Jakarta Selatan"
          value={values.city}
          onChange={(e) => onChange('city', e.target.value)}
        />
        {errors.city && <p className="text-xs text-destructive">{errors.city}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-job`}>Profesi / Pekerjaan</Label>
        <div className="relative">
          <Briefcase
            className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none"
            strokeWidth={1.75}
          />
          <Input
            id={`${idPrefix}-job`}
            placeholder="Wiraswasta / Manajer Keuangan"
            value={values.occupation}
            onChange={(e) => onChange('occupation', e.target.value)}
            className="pl-9"
          />
        </div>
        {errors.occupation && <p className="text-xs text-destructive">{errors.occupation}</p>}
      </div>
    </div>
  );

  if (layout === 'dialog') {
    return (
      <div className="space-y-4">
        {identityFields}
        {addressFields}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="border-b border-stone-200">
          <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
            <User className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
            <span>Identitas Pokok &amp; Klasifikasi</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6 space-y-4">{identityFields}</CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b border-stone-200">
          <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
            <MapPin className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
            <span>Domisili &amp; Pekerjaan</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6 space-y-4">{addressFields}</CardContent>
      </Card>
    </div>
  );
};
