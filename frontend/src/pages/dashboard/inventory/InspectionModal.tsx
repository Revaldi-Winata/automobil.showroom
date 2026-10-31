import React, { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { procurementApi } from '../../../services/api';
import { VehicleProcurementItem, InspectionCategory, CheckResult } from '../../../types/vehicle';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../../../components/ui/dialog';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Textarea } from '../../../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import { Badge } from '../../../components/ui/badge';
import { Checkbox } from '../../../components/ui/checkbox';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../../components/ui/tabs';
import {
  Wrench,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Camera,
  Trash2,
  UploadCloud,
} from 'lucide-react';

interface InspectionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  procurement: VehicleProcurementItem | null;
}

interface ChecklistItemState {
  category: InspectionCategory;
  title: string;
  result: CheckResult;
  defectNotes?: string;
}

interface UploadedPhoto {
  file: File;
  previewUrl: string;
}

export const InspectionModal: React.FC<InspectionModalProps> = ({
  open,
  onOpenChange,
  procurement,
}) => {
  const queryClient = useQueryClient();

  const [activeCategory, setActiveCategory] = useState<InspectionCategory>('CHASSIS_VIN_STAMP');
  const [overallGrade, setOverallGrade] = useState<'GRADE_A' | 'GRADE_B' | 'GRADE_C'>('GRADE_A');
  const [isAccidentFree, setIsAccidentFree] = useState<boolean>(true);
  const [isFloodFree, setIsFloodFree] = useState<boolean>(true);
  const [actualOdometer, setActualOdometer] = useState<number>(procurement?.expectedOdometer || 0);
  const [generalNotes, setGeneralNotes] = useState<string>('');
  const [checklist, setChecklist] = useState<ChecklistItemState[]>([]);

  // Inspection photos state
  const [photos, setPhotos] = useState<Record<string, UploadedPhoto>>({});
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const inspectionAngles = [
    { key: 'FRONT_THREE_QUARTER', label: 'Tampak Depan (3/4)', required: true },
    { key: 'REAR_THREE_QUARTER', label: 'Tampak Belakang (3/4)', required: true },
    { key: 'VIN_STAMP', label: 'Ketokan Nomor Rangka', required: true },
    { key: 'ENGINE_STAMP', label: 'Ketokan Nomor Mesin', required: true },
    { key: 'ODOMETER_PROOF', label: 'Odometer Spidometer', required: true },
    { key: 'ENGINE_BAY', label: 'Ruang Mesin', required: true },
    { key: 'INTERIOR_CABIN', label: 'Interior & Kabin', required: true },
    { key: 'DEFECT_PHOTO', label: 'Temuan Cacat / Baret', required: false },
  ];

  const handlePhotoSelect = (angleKey: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      setPhotos((prev) => ({
        ...prev,
        [angleKey]: {
          file,
          previewUrl: reader.result as string,
        },
      }));
    };
    reader.readAsDataURL(file);
  };

  const removePhoto = (angleKey: string) => {
    setPhotos((prev) => {
      const next = { ...prev };
      delete next[angleKey];
      return next;
    });
  };

  // Fetch master checklist template
  const { data: templateData } = useQuery({
    queryKey: ['inspection-template'],
    queryFn: () => procurementApi.getInspectionTemplate(),
    enabled: open,
  });

  useEffect(() => {
    if (templateData && Array.isArray(templateData)) {
      setChecklist(
        templateData.map((item: any) => ({
          category: item.category,
          title: item.title,
          result: 'PASS' as CheckResult,
          defectNotes: '',
        }))
      );
    }
  }, [templateData]);

  useEffect(() => {
    if (procurement) {
      setActualOdometer(procurement.actualOdometer || procurement.expectedOdometer || 0);
    }
  }, [procurement]);

  const updateItemResult = (index: number, result: CheckResult) => {
    const updated = [...checklist];
    updated[index].result = result;
    setChecklist(updated);
  };

  const updateItemNotes = (index: number, notes: string) => {
    const updated = [...checklist];
    updated[index].defectNotes = notes;
    setChecklist(updated);
  };

  const mutation = useMutation({
    mutationFn: async () => {
      if (!procurement) throw new Error('No procurement selected');
      // 1. Submit checklist & order
      await procurementApi.submitInspection(procurement.id, {
        overallGrade,
        isAccidentFree,
        isFloodFree,
        actualOdometer: Number(actualOdometer),
        generalNotes,
        items: checklist,
      });

      // 2. Upload inspection photos if any
      const photoEntries = Object.entries(photos);
      for (const [angle, p] of photoEntries) {
        try {
          await procurementApi.addPhoto(procurement.id, {
            photoUrl: p.previewUrl,
            fileName: p.file.name,
            fileSize: p.file.size,
            mimeType: p.file.type || 'image/jpeg',
            photoAngle: angle,
            isPrimary: angle === 'FRONT_THREE_QUARTER',
          });
        } catch (e) {
          console.warn('Failed to upload photo for', angle, e);
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['procurements-list'] });
      queryClient.invalidateQueries({ queryKey: ['procurement-detail', procurement?.id] });
      onOpenChange(false);
      alert('Berita Acara Uji Fisik 150-Titik & foto bukti berhasil diserahkan ke sistem!');
    },
    onError: (err: any) => {
      alert(err.response?.data?.message || 'Gagal menyimpan hasil inspeksi fisik.');
    },
  });

  if (!procurement) return null;

  const categories: { key: InspectionCategory; label: string }[] = [
    { key: 'CHASSIS_VIN_STAMP', label: 'Rangka & Identitas' },
    { key: 'BODY_EXTERIOR', label: 'Bodi & Eksterior' },
    { key: 'INTERIOR_CABIN', label: 'Interior & Kabin' },
    { key: 'ENGINE_BAY', label: 'Ruang Mesin' },
    { key: 'SUSPENSION_BRAKE', label: 'Kaki-kaki & Rem' },
    { key: 'ELECTRICAL_KEYS', label: 'Kelistrikan & Kunci' },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto bg-[#FAFAFA] dark:bg-[#141517] border-zinc-200 dark:border-zinc-800 rounded-[20px] p-6 shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
            <Wrench className="h-5 w-5 text-zinc-700 dark:text-zinc-300" />
            Berita Acara Uji Kelayakan Fisik 150-Titik (#{procurement.ticketNumber})
          </DialogTitle>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Unit: {procurement.brandName} {procurement.modelName} - {procurement.variantName} ({procurement.color}, {procurement.manufactureYear}) | VIN: {procurement.vin}
          </p>
        </DialogHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate();
          }}
          className="space-y-6 pt-2"
        >
          {/* Header Summary Form */}
          <div className="bg-white dark:bg-[#18181B] p-4 rounded-[14px] border border-zinc-200/80 dark:border-zinc-800 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <Label className="text-xs">Predikat Kelayakan Fisik</Label>
                <Select
                  value={overallGrade}
                  onValueChange={(val) => setOverallGrade(val as any)}
                >
                  <SelectTrigger className="h-9 text-xs rounded-[8px] mt-1 bg-zinc-50 dark:bg-zinc-900 font-semibold">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="GRADE_A">Grade A (Istimewa / Siap Pajang)</SelectItem>
                    <SelectItem value="GRADE_B">Grade B (Bagus, Rekondisi Ringan)</SelectItem>
                    <SelectItem value="GRADE_C">Grade C (Perlu Perbaikan Menengah)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs">Odometer Aktual Saat Tiba (KM)</Label>
                <Input
                  type="number"
                  min="0"
                  value={actualOdometer}
                  onChange={(e) => setActualOdometer(Number(e.target.value))}
                  className="h-9 text-xs rounded-[8px] mt-1 bg-zinc-50 dark:bg-zinc-900 font-mono"
                  required
                />
              </div>

              <div className="flex flex-col justify-end space-y-2">
                <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <Checkbox
                    checked={isAccidentFree}
                    onCheckedChange={(checked) => setIsAccidentFree(Boolean(checked))}
                  />
                  Bebas Tabrakan Besar (Sasis Utuh)
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <Checkbox
                    checked={isFloodFree}
                    onCheckedChange={(checked) => setIsFloodFree(Boolean(checked))}
                  />
                  Bebas Rendaman Banjir
                </label>
              </div>
            </div>

            <div>
              <Label className="text-xs">Catatan Kesimpulan Inspektor Lapangan</Label>
              <Textarea
                rows={2}
                placeholder="Rangkuman kondisi bodi, mesin, sasis, ban, dan kelayakan jual showroom..."
                value={generalNotes}
                onChange={(e) => setGeneralNotes(e.target.value)}
                className="text-xs rounded-[8px] mt-1 bg-zinc-50 dark:bg-zinc-900"
              />
            </div>
          </div>

          {/* Interactive 150-Point Category Tabs */}
          <div className="bg-white dark:bg-[#18181B] p-4 rounded-[14px] border border-zinc-200/80 dark:border-zinc-800 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-200">
                Checklist Item Uji Fisik
              </span>
              <span className="text-[11px] text-zinc-500 font-mono">
                {checklist.filter((i) => i.result === 'PASS').length} / {checklist.length} Lulus (Pass)
              </span>
            </div>

            <Tabs value={activeCategory} onValueChange={(val) => setActiveCategory(val as InspectionCategory)}>
              <TabsList className="grid grid-cols-3 sm:grid-cols-6 h-auto p-1 bg-zinc-100 dark:bg-zinc-900 rounded-[10px]">
                {categories.map((c) => (
                  <TabsTrigger
                    key={c.key}
                    value={c.key}
                    className="text-[11px] py-1.5 px-2 rounded-[6px] data-[state=active]:bg-white dark:data-[state=active]:bg-zinc-800 data-[state=active]:shadow-xs"
                  >
                    {c.label}
                  </TabsTrigger>
                ))}
              </TabsList>

              {categories.map((c) => (
                <TabsContent key={c.key} value={c.key} className="space-y-3 mt-4">
                  {checklist
                    .map((item, idx) => ({ ...item, originalIdx: idx }))
                    .filter((item) => item.category === c.key)
                    .map((item) => (
                      <div
                        key={item.originalIdx}
                        className="p-3 rounded-[10px] border border-zinc-200/70 dark:border-zinc-800/80 bg-zinc-50/50 dark:bg-zinc-900/50 space-y-2"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200">
                            {item.title}
                          </span>

                          <div className="flex items-center gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant={item.result === 'PASS' ? 'default' : 'outline'}
                              onClick={() => updateItemResult(item.originalIdx, 'PASS')}
                              className={`h-7 px-2.5 text-[11px] rounded-[6px] gap-1 ${
                                item.result === 'PASS'
                                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                  : 'text-zinc-600 dark:text-zinc-400'
                              }`}
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              Lulus
                            </Button>

                            <Button
                              type="button"
                              size="sm"
                              variant={item.result === 'ATTENTION_DEFECT' ? 'default' : 'outline'}
                              onClick={() => updateItemResult(item.originalIdx, 'ATTENTION_DEFECT')}
                              className={`h-7 px-2.5 text-[11px] rounded-[6px] gap-1 ${
                                item.result === 'ATTENTION_DEFECT'
                                  ? 'bg-amber-600 hover:bg-amber-700 text-white'
                                  : 'text-zinc-600 dark:text-zinc-400'
                              }`}
                            >
                              <AlertTriangle className="h-3 w-3" />
                              Cacat Ringan
                            </Button>

                            <Button
                              type="button"
                              size="sm"
                              variant={item.result === 'FAIL_CRITICAL' ? 'default' : 'outline'}
                              onClick={() => updateItemResult(item.originalIdx, 'FAIL_CRITICAL')}
                              className={`h-7 px-2.5 text-[11px] rounded-[6px] gap-1 ${
                                item.result === 'FAIL_CRITICAL'
                                  ? 'bg-rose-600 hover:bg-rose-700 text-white'
                                  : 'text-zinc-600 dark:text-zinc-400'
                              }`}
                            >
                              <XCircle className="h-3 w-3" />
                              Kritis (Gagal)
                            </Button>
                          </div>
                        </div>

                        {item.result !== 'PASS' && (
                          <Input
                            placeholder="Catatan temuan cacat fisik / lokasi goresan / rekomendasi perbaikan..."
                            value={item.defectNotes || ''}
                            onChange={(e) => updateItemNotes(item.originalIdx, e.target.value)}
                            className="h-8 text-xs bg-white dark:bg-zinc-800 rounded-[8px]"
                          />
                        )}
                      </div>
                    ))}
                </TabsContent>
              ))}
            </Tabs>
          </div>

          {/* Section: Upload Foto Bukti Inspeksi Fisik */}
          <div className="bg-white dark:bg-[#18181B] p-4 rounded-[14px] border border-zinc-200/80 dark:border-zinc-800 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-200 flex items-center gap-1.5">
                  <Camera className="h-4 w-4 text-primary" />
                  Foto Bukti Uji Fisik Lapangan (Wajib & Otentik)
                </span>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Lampirkan foto fisik dari 8 sudut inspeksi untuk pertanggungjawaban verifikasi manajerial.
                </p>
              </div>
              <Badge variant="outline" className="text-[10px] font-mono rounded-[4px]">
                {Object.keys(photos).length} / {inspectionAngles.length} Terunggah
              </Badge>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              {inspectionAngles.map((angle) => {
                const uploaded = photos[angle.key];
                return (
                  <div
                    key={angle.key}
                    className="p-2.5 rounded-[10px] border border-dashed border-border/80 bg-zinc-50/50 dark:bg-zinc-900/50 flex flex-col justify-between space-y-2 text-center"
                  >
                    <div className="text-[11px] font-medium text-foreground truncate" title={angle.label}>
                      {angle.label}
                      {angle.required && <span className="text-rose-500 ml-0.5">*</span>}
                    </div>

                    <input
                      type="file"
                      accept="image/*"
                      ref={(el) => {
                        fileInputRefs.current[angle.key] = el;
                      }}
                      onChange={(e) => handlePhotoSelect(angle.key, e)}
                      className="hidden"
                    />

                    {uploaded ? (
                      <div className="relative group rounded-[8px] overflow-hidden aspect-video bg-black/5 dark:bg-white/5 border border-border/60">
                        <img
                          src={uploaded.previewUrl}
                          alt={angle.label}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removePhoto(angle.key)}
                          className="absolute top-1 right-1 h-6 w-6 rounded-full bg-rose-600 text-white flex items-center justify-center opacity-90 hover:opacity-100 shadow-sm"
                          title="Hapus foto"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => fileInputRefs.current[angle.key]?.click()}
                        className="flex flex-col items-center justify-center py-3 px-2 rounded-[8px] bg-background hover:bg-muted border border-border/60 text-muted-foreground hover:text-foreground transition-all cursor-pointer aspect-video"
                      >
                        <UploadCloud className="h-5 w-5 mb-1 text-muted-foreground" />
                        <span className="text-[10px] font-medium">Unggah Foto</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="rounded-[8px] h-9 text-xs"
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={mutation.isPending}
              className="rounded-[8px] h-9 text-xs font-semibold bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800"
            >
              {mutation.isPending ? 'Menyerahkan...' : 'Serahkan Berita Acara Inspeksi'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
