import React, { useState } from 'react';
import { format as formatDate } from 'date-fns';
import { Download, FileSpreadsheet, Table2, SlidersHorizontal } from 'lucide-react';
import { api } from '../../services/api';
import { Button } from '../ui/button';
import { Checkbox } from '../ui/checkbox';
import { Input } from '../ui/input';
import { DatePicker } from '../ui/date-picker';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { Alert, AlertDescription } from '../ui/alert';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../ui/dialog';

export interface ExportSectionOption {
  key: string;
  label: string;
  description?: string;
}

export interface ExportFilterField {
  key: string;
  label: string;
  type: 'select' | 'text';
  placeholder?: string;
  options?: Array<{ value: string; label: string }>;
}

interface AdvancedExportDialogProps {
  title: string;
  endpoint: string;
  sections: ExportSectionOption[];
  filterFields?: ExportFilterField[];
  allowedRoles: string[];
  userRole?: string;
  buttonClassName?: string;
}

export const AdvancedExportDialog: React.FC<AdvancedExportDialogProps> = ({
  title,
  endpoint,
  sections,
  filterFields = [],
  allowedRoles,
  userRole,
  buttonClassName = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [format, setFormat] = useState<'csv' | 'xlsx'>('csv');
  const [dateMode, setDateMode] = useState<'all' | 'single' | 'range'>('all');
  const [singleDate, setSingleDate] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [customFilters, setCustomFilters] = useState<Record<string, string>>({});
  const [selectedSections, setSelectedSections] = useState<string[]>(sections.map((s) => s.key));
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!userRole || !allowedRoles.includes(userRole)) {
    return null;
  }

  const toggleSection = (key: string) => {
    setSelectedSections((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const handleSelectAll = () => {
    if (selectedSections.length === sections.length) {
      setSelectedSections([]);
    } else {
      setSelectedSections(sections.map((s) => s.key));
    }
  };

  const handleCustomFilterChange = (key: string, value: string) => {
    setCustomFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleExport = async () => {
    if (selectedSections.length === 0) {
      setError('Pilih minimal 1 bagian data untuk diekspor.');
      return;
    }

    if (dateMode === 'single' && !singleDate) {
      setError('Pilih tanggal untuk mode Satu Tanggal.');
      return;
    }

    if (dateMode === 'range') {
      if (!dateFrom || !dateTo) {
        setError('Lengkapi tanggal awal dan tanggal akhir.');
        return;
      }
      if (dateTo <= dateFrom) {
        setError('Tanggal akhir harus lebih besar dari tanggal awal (tidak boleh kurang atau di hari yang sama).');
        return;
      }
    }

    setIsExporting(true);
    setError(null);

    try {
      const params: Record<string, unknown> = {
        format,
        date_mode: dateMode,
        sections: selectedSections,
      };

      if (dateMode === 'single' && singleDate) {
        params.date = singleDate;
      } else if (dateMode === 'range') {
        params.date_from = dateFrom;
        params.date_to = dateTo;
      }

      Object.entries(customFilters).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '' && v !== 'ALL') {
          params[k] = v;
        }
      });

      const response = await api.get(endpoint, {
        params,
        responseType: 'blob',
      });

      const contentDisposition = response.headers['content-disposition'] as string | undefined;
      let filename = `analytics_export.${format}`;
      if (contentDisposition) {
        const match = contentDisposition.match(/filename="?([^"]+)"?/);
        if (match?.[1]) {
          filename = match[1];
        }
      }

      const blob = new Blob([response.data], {
        type:
          format === 'xlsx'
            ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            : 'text/csv;charset=utf-8;',
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setIsOpen(false);
    } catch {
      setError('Gagal mengekspor data. Pastikan parameter dan izin akses Anda valid.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="default" className={buttonClassName}>
          <Download className="h-4 w-4 mr-2" strokeWidth={1.75} />
          Export
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-semibold tracking-tight">
            <SlidersHorizontal className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
            <span>{title}</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Konfigurasi export independen: pilih format, cakupan waktu, target filter, dan bagian data.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Format Selection */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground">Format Output</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFormat('csv')}
                className={`flex items-center gap-3 rounded-lg border p-3 text-left transition-colors ${
                  format === 'csv'
                    ? 'border-flush-orange-600 bg-flush-orange-50/70 text-foreground'
                    : 'border-border bg-card hover:bg-stone-50'
                }`}
              >
                <FileSpreadsheet className="h-5 w-5 shrink-0 text-emerald-600" strokeWidth={1.75} />
                <div>
                  <div className="text-sm font-medium text-foreground">CSV (Excel-Ready)</div>
                  <div className="text-xs text-muted-foreground">UTF-8 BOM + Multi-section</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setFormat('xlsx')}
                className={`flex items-center gap-3 rounded-lg border p-3 text-left transition-colors ${
                  format === 'xlsx'
                    ? 'border-flush-orange-600 bg-flush-orange-50/70 text-foreground'
                    : 'border-border bg-card hover:bg-stone-50'
                }`}
              >
                <Table2 className="h-5 w-5 shrink-0 text-flush-orange-600" strokeWidth={1.75} />
                <div>
                  <div className="text-sm font-medium text-foreground">Excel (.xlsx)</div>
                  <div className="text-xs text-muted-foreground">Multi-sheet + Metadata</div>
                </div>
              </button>
            </div>
          </div>

          {/* Independent Date Scope */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground">Cakupan Waktu Export</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { key: 'all', label: 'Semua Data' },
                { key: 'single', label: 'Satu Tanggal' },
                { key: 'range', label: 'Rentang Tanggal' },
              ].map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setDateMode(m.key as 'all' | 'single' | 'range')}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                    dateMode === m.key
                      ? 'border-flush-orange-600 bg-flush-orange-50 text-flush-orange-800'
                      : 'border-border bg-card text-foreground hover:bg-stone-50'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {dateMode === 'single' && (
              <div className="pt-1">
                <DatePicker
                  value={singleDate || undefined}
                  onChange={(d) => setSingleDate(formatDate(d, 'yyyy-MM-dd'))}
                  placeholder="Pilih tanggal..."
                />
              </div>
            )}

            {dateMode === 'range' && (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="space-y-1">
                  <span className="text-xs text-muted-foreground">Dari Tanggal</span>
                  <DatePicker
                    value={dateFrom || undefined}
                    onChange={(d) => setDateFrom(formatDate(d, 'yyyy-MM-dd'))}
                    placeholder="Tanggal awal..."
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-xs text-muted-foreground">Sampai Tanggal</span>
                  <DatePicker
                    value={dateTo || undefined}
                    onChange={(d) => setDateTo(formatDate(d, 'yyyy-MM-dd'))}
                    minDate={
                      dateFrom
                        ? new Date(new Date(dateFrom).getTime() + 86400000)
                        : undefined
                    }
                    placeholder="Tanggal akhir..."
                  />
                </div>
              </div>
            )}
          </div>

          {/* Domain-Specific Independent Filters */}
          {filterFields.length > 0 && (
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">Filter Target Spesifik</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filterFields.map((field) => (
                  <div key={field.key} className="space-y-1">
                    <span className="text-xs text-muted-foreground">{field.label}</span>
                    {field.type === 'select' ? (
                      <Select
                        value={customFilters[field.key] ?? 'ALL'}
                        onValueChange={(val) => handleCustomFilterChange(field.key, val)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Semua" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ALL">Semua</SelectItem>
                          {field.options?.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Input
                        type="text"
                        placeholder={field.placeholder ?? ''}
                        value={customFilters[field.key] ?? ''}
                        onChange={(e) => handleCustomFilterChange(field.key, e.target.value)}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section Selection */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-muted-foreground">
                Pilih Bagian Data (<span className="font-mono tabular-nums">{selectedSections.length}/{sections.length}</span>)
              </label>
              <button
                type="button"
                onClick={handleSelectAll}
                className="text-xs font-medium text-flush-orange-600 hover:text-flush-orange-700"
              >
                {selectedSections.length === sections.length ? 'Hapus Semua' : 'Pilih Semua'}
              </button>
            </div>
            <div className="max-h-44 space-y-1.5 overflow-y-auto rounded-lg border border-border bg-card p-2">
              {sections.map((sec) => {
                const checked = selectedSections.includes(sec.key);
                return (
                  <label
                    key={sec.key}
                    className="flex cursor-pointer items-start gap-2.5 rounded-md p-2 transition-colors hover:bg-stone-50"
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={() => toggleSection(sec.key)}
                      className="mt-0.5"
                    />
                    <div>
                      <div className="text-sm font-medium text-foreground">{sec.label}</div>
                      {sec.description && (
                        <div className="text-xs text-muted-foreground">{sec.description}</div>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertDescription className="text-xs">{error}</AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={() => setIsOpen(false)}>
            Batal
          </Button>
          <Button
            type="button"
            variant="default"
            onClick={handleExport}
            disabled={isExporting || selectedSections.length === 0}
          >
            <Download className="h-4 w-4 mr-2" strokeWidth={1.75} />
            {isExporting ? 'Mengekspor...' : `Download ${format.toUpperCase()}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
