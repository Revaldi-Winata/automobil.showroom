import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { procurementApi } from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { InspectionCategory, CheckResult } from '../../../types/vehicle';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Textarea } from '../../../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import { Badge } from '../../../components/ui/badge';
import { Checkbox } from '../../../components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../../../components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../../components/ui/tabs';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Camera,
  Trash2,
  UploadCloud,
  FileText,
  Plus,
  Car,
  FileCheck2,
  Check,
  ShieldCheck,
} from 'lucide-react';

interface ChecklistItemState {
  category: InspectionCategory;
  title: string;
  result: CheckResult;
  defectNotes?: string;
}

interface UploadedFileItem {
  id: string;
  file: File;
  previewUrl: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  categoryTag?: string;
}

export const VehicleInspectionPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const procurementId = Number(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'paper' | 'angle' | 'extra'; id: string; label: string } | null>(null);

  // Fetch procurement detail
  const { data: detailData, isLoading: isDetailLoading } = useQuery({
    queryKey: ['procurement-detail', procurementId],
    queryFn: () => procurementApi.getProcurementById(procurementId),
    enabled: Boolean(procurementId),
  });

  // Fetch master checklist template
  const { data: templateData, isLoading: isTemplateLoading } = useQuery({
    queryKey: ['inspection-template'],
    queryFn: () => procurementApi.getInspectionTemplate(),
  });

  const [activeCategory, setActiveCategory] = useState<InspectionCategory>('CHASSIS_VIN_STAMP');
  const [overallGrade, setOverallGrade] = useState<'GRADE_A' | 'GRADE_B' | 'GRADE_C'>('GRADE_A');
  const [isAccidentFree, setIsAccidentFree] = useState<boolean>(true);
  const [isFloodFree, setIsFloodFree] = useState<boolean>(true);
  const [actualOdometer, setActualOdometer] = useState<number>(0);
  const [generalNotes, setGeneralNotes] = useState<string>('');
  const [hasDiscrepancy, setHasDiscrepancy] = useState<boolean>(false);
  const [arrivalDiscrepancyNotes, setArrivalDiscrepancyNotes] = useState<string>('');
  const [checklist, setChecklist] = useState<ChecklistItemState[]>([]);

  // 1. Physical Paper Checklist Documents (Lembar Kertas Checklist Fisik Showroom)
  // Can be uploaded more than 1x!
  const [paperChecklistSheets, setPaperChecklistSheets] = useState<UploadedFileItem[]>([]);
  const paperSheetInputRef = useRef<HTMLInputElement | null>(null);

  // 2. Physical Inspection Photos (8 Standard Angles)
  const [anglePhotos, setAnglePhotos] = useState<Record<string, UploadedFileItem>>({});
  const angleInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // 3. Additional Defect / Detail Photos (Can be uploaded more than 1x repeatedly)
  const [extraPhotos, setExtraPhotos] = useState<UploadedFileItem[]>([]);
  const extraPhotoInputRef = useRef<HTMLInputElement | null>(null);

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

  const categories: { key: InspectionCategory; label: string }[] = [
    { key: 'CHASSIS_VIN_STAMP', label: 'Rangka & Identitas' },
    { key: 'BODY_EXTERIOR', label: 'Bodi & Eksterior' },
    { key: 'INTERIOR_CABIN', label: 'Interior & Kabin' },
    { key: 'ENGINE_BAY', label: 'Ruang Mesin' },
    { key: 'SUSPENSION_BRAKE', label: 'Kaki-kaki & Rem' },
    { key: 'ELECTRICAL_KEYS', label: 'Kelistrikan & Kunci' },
  ];

  // Key for local storage draft
  const draftKey = `automobil_inspection_draft_${procurementId}`;
  const [draftRestored, setDraftRestored] = useState<boolean>(false);

  // Initialize checklist template or restore draft
  useEffect(() => {
    if (templateData && Array.isArray(templateData) && checklist.length === 0) {
      try {
        const savedDraft = localStorage.getItem(draftKey);
        if (savedDraft) {
          const parsed = JSON.parse(savedDraft);
          if (parsed.checklist && parsed.checklist.length > 0) {
            setChecklist(parsed.checklist);
            if (parsed.overallGrade) setOverallGrade(parsed.overallGrade);
            if (parsed.isAccidentFree !== undefined) setIsAccidentFree(parsed.isAccidentFree);
            if (parsed.isFloodFree !== undefined) setIsFloodFree(parsed.isFloodFree);
            if (parsed.actualOdometer !== undefined) setActualOdometer(parsed.actualOdometer);
            if (parsed.generalNotes !== undefined) setGeneralNotes(parsed.generalNotes);
            setDraftRestored(true);
            return;
          }
        }
      } catch (e) {
        console.warn('Gagal membaca draf inspeksi lokal', e);
      }

      setChecklist(
        templateData.map((item: any) => ({
          category: item.category,
          title: item.title,
          result: 'PASS' as CheckResult,
          defectNotes: '',
        }))
      );
    }
  }, [templateData, checklist.length, draftKey]);

  // Persist draft to localStorage on state changes
  useEffect(() => {
    if (checklist.length > 0 && procurementId) {
      try {
        localStorage.setItem(
          draftKey,
          JSON.stringify({
            checklist,
            overallGrade,
            isAccidentFree,
            isFloodFree,
            actualOdometer,
            generalNotes,
            savedAt: new Date().toISOString(),
          })
        );
      } catch (e) {
        // storage quota exceeded or private browsing
      }
    }
  }, [checklist, overallGrade, isAccidentFree, isFloodFree, actualOdometer, generalNotes, draftKey, procurementId]);

  // Initialize actual odometer from procurement
  useEffect(() => {
    if (detailData) {
      setActualOdometer(detailData.actualOdometer || detailData.expectedOdometer || 0);
    }
  }, [detailData]);

  // Handler for uploading Physical Paper Checklist Sheet (can be called multiple times)
  const handlePaperSheetUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const newItem: UploadedFileItem = {
          id: Math.random().toString(36).substring(2, 9),
          file,
          previewUrl: reader.result as string,
          fileName: file.name,
          fileSize: file.size,
          mimeType: file.type || 'image/jpeg',
          categoryTag: 'PHYSICAL_CHECKLIST_SHEET',
        };
        setPaperChecklistSheets((prev) => [...prev, newItem]);
      };
      reader.readAsDataURL(file);
    });

    // Reset input so user can re-upload the same or more files repeatedly
    if (e.target) e.target.value = '';
  };

  const removePaperSheet = (id: string) => {
    setPaperChecklistSheets((prev) => prev.filter((item) => item.id !== id));
  };

  // Handler for standard 8 angle photos
  const handleAnglePhotoSelect = (angleKey: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      setAnglePhotos((prev) => ({
        ...prev,
        [angleKey]: {
          id: angleKey,
          file,
          previewUrl: reader.result as string,
          fileName: file.name,
          fileSize: file.size,
          mimeType: file.type || 'image/jpeg',
          categoryTag: angleKey,
        },
      }));
    };
    reader.readAsDataURL(file);
    if (e.target) e.target.value = '';
  };

  const removeAnglePhoto = (angleKey: string) => {
    setAnglePhotos((prev) => {
      const copy = { ...prev };
      delete copy[angleKey];
      return copy;
    });
  };

  // Handler for extra defect / detail photos (can be called multiple times)
  const handleExtraPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const newItem: UploadedFileItem = {
          id: Math.random().toString(36).substring(2, 9),
          file,
          previewUrl: reader.result as string,
          fileName: file.name,
          fileSize: file.size,
          mimeType: file.type || 'image/jpeg',
          categoryTag: 'DEFECT_EXTRA',
        };
        setExtraPhotos((prev) => [...prev, newItem]);
      };
      reader.readAsDataURL(file);
    });
    if (e.target) e.target.value = '';
  };

  const removeExtraPhoto = (id: string) => {
    setExtraPhotos((prev) => prev.filter((item) => item.id !== id));
  };

  // Checklist updates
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

  const markAllPassInCategory = (cat: InspectionCategory) => {
    const updated = checklist.map((item) => {
      if (item.category === cat) {
        return { ...item, result: 'PASS' as CheckResult, defectNotes: '' };
      }
      return item;
    });
    setChecklist(updated);
  };

  // Submit Mutation
  const mutation = useMutation({
    mutationFn: async () => {
      if (!detailData) throw new Error('Data pengadaan belum siap');

      // 1. Submit Inspection Checklist & Header
      await procurementApi.submitInspection(procurementId, {
        overallGrade,
        isAccidentFree,
        isFloodFree,
        actualOdometer: Number(actualOdometer),
        generalNotes,
        hasDiscrepancy,
        arrivalDiscrepancyNotes: arrivalDiscrepancyNotes.trim() || undefined,
        items: checklist,
      });

      // 2. Upload Paper Checklist Documents (Lembar Kertas Fisik)
      for (let i = 0; i < paperChecklistSheets.length; i++) {
        const sheet = paperChecklistSheets[i];
        try {
          await procurementApi.addPhoto(procurementId, {
            photoUrl: sheet.previewUrl,
            fileName: sheet.fileName,
            fileSize: sheet.fileSize,
            mimeType: sheet.mimeType,
            photoAngle: `PHYSICAL_CHECKLIST_SHEET_P${i + 1}`,
            isPrimary: false,
          });
        } catch (e) {
          console.warn('Gagal mengunggah lembar checklist fisik', sheet.fileName, e);
        }
      }

      // 3. Upload 8-angle vehicle photos
      for (const [angle, photo] of Object.entries(anglePhotos)) {
        try {
          await procurementApi.addPhoto(procurementId, {
            photoUrl: photo.previewUrl,
            fileName: photo.fileName,
            fileSize: photo.fileSize,
            mimeType: photo.mimeType,
            photoAngle: angle,
            isPrimary: angle === 'FRONT_THREE_QUARTER',
          });
        } catch (e) {
          console.warn('Gagal mengunggah foto sudut', angle, e);
        }
      }

      // 4. Upload extra defect photos
      for (const extra of extraPhotos) {
        try {
          await procurementApi.addPhoto(procurementId, {
            photoUrl: extra.previewUrl,
            fileName: extra.fileName,
            fileSize: extra.fileSize,
            mimeType: extra.mimeType,
            photoAngle: 'DEFECT_EXTRA',
            isPrimary: false,
          });
        } catch (e) {
          console.warn('Gagal mengunggah foto cacat ekstra', extra.fileName, e);
        }
      }
    },
    onSuccess: () => {
      try {
        localStorage.removeItem(draftKey);
      } catch (e) {
        // ignore
      }
      queryClient.invalidateQueries({ queryKey: ['inspections-list'] });
      queryClient.invalidateQueries({ queryKey: ['procurements-list'] });
      queryClient.invalidateQueries({ queryKey: ['approvals-list'] });
      queryClient.invalidateQueries({ queryKey: ['procurement-detail', procurementId] });
      toast.success('Berita Acara Uji Fisik & verifikasi kedatangan berhasil disimpan!');
      navigate('/dashboard/inventory/inspections');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menyimpan hasil uji fisik.');
    },
  });

  if (isDetailLoading || isTemplateLoading) {
    return (
      <div className="min-h-[400px] flex items-center justify-center text-xs text-muted-foreground font-mono">
        Memuat lembar kerja Berita Acara Uji Fisik 150-Titik...
      </div>
    );
  }

  if (!detailData) {
    return (
      <div className="p-8 text-center space-y-4">
        <p className="text-xs text-muted-foreground">Berkas tiket pengadaan tidak ditemukan.</p>
        <Button variant="outline" size="sm" onClick={() => navigate('/dashboard/inventory/inspections')}>
          Kembali ke Daftar Inspeksi
        </Button>
      </div>
    );
  }

  const defectCount = checklist.filter((i) => i.result !== 'PASS').length;
  const passCount = checklist.filter((i) => i.result === 'PASS').length;

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16">
      {/* Top Navigation & Action Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-border/70">
        <div className="space-y-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/dashboard/inventory/inspections')}
            className="h-8 -ml-2 text-xs text-muted-foreground hover:text-foreground gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Kembali ke Daftar Inspeksi</span>
          </Button>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Berita Acara & Checklist Uji Fisik 150-Titik
          </h1>
          <p className="text-xs text-muted-foreground">
            Pemeriksaan fisik unit di lantai bay inspeksi, unggah berkas lembar checklist kertas manual, serta dokumentasi visual foto.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/dashboard/inventory/inspections')}
            className="h-9 rounded-[10px] text-xs"
          >
            Batal
          </Button>
          <Button
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
            className="h-9 rounded-[10px] text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm gap-1.5"
          >
            <FileCheck2 className="h-4 w-4" />
            <span>{mutation.isPending ? 'Menyimpan Berkas...' : 'Simpan Berita Acara Inspeksi'}</span>
          </Button>
        </div>
      </div>

      {/* Draft Restored Banner */}
      {draftRestored && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-primary/10 border border-primary/20 rounded-[12px] text-xs text-primary">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>Draf pengerjaan uji fisik berhasil dipulihkan otomatis dari memori lokal peramban Anda.</span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              try {
                localStorage.removeItem(draftKey);
              } catch (e) {
                // ignore
              }
              setDraftRestored(false);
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
            }}
            className="text-xs h-7 px-2 text-muted-foreground hover:text-foreground self-start sm:self-auto"
          >
            Reset ke Draf Kosong
          </Button>
        </div>
      )}

      {/* Vehicle Identity & Specification Card */}
      <div className="p-5 rounded-[16px] bg-card border border-border/70 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-[10px] bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Car className="h-5 w-5" />
            </div>
            <div>
              <div className="font-bold text-sm text-foreground">
                {detailData.brandName} {detailData.modelName} – {detailData.variantName}
              </div>
              <div className="text-[11px] text-muted-foreground font-mono">
                Tiket: {detailData.ticketNumber} • VIN: {detailData.vin}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-[10px] font-mono rounded-[6px]">
              {detailData.conditionType === 'BRAND_NEW' ? 'BARU' : 'BEKAS'}
            </Badge>
            <Badge variant="outline" className="text-[10px] font-mono rounded-[6px]">
              {detailData.transmission} • {detailData.fuelType}
            </Badge>
            <Badge className={`text-[10px] font-mono rounded-md select-text ${detailData.inspectionStatus === 'COMPLETED' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
              Inspeksi: {detailData.inspectionStatus || 'PENDING'}
            </Badge>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-border/60 text-xs">
          <div>
            <span className="text-muted-foreground block text-[11px]">Tahun / Warna</span>
            <span className="font-semibold text-foreground">{detailData.manufactureYear} • {detailData.color}</span>
          </div>
          <div>
            <span className="text-muted-foreground block text-[11px]">Nomor Mesin</span>
            <span className="font-mono font-semibold text-foreground">{detailData.engineNumber}</span>
          </div>
          <div>
            <span className="text-muted-foreground block text-[11px]">Odometer Estimasi</span>
            <span className="font-mono font-semibold text-foreground">{Number(detailData.expectedOdometer || 0).toLocaleString('id-ID')} KM</span>
          </div>
          <div>
            <span className="text-muted-foreground block text-[11px]">Vendor Pengadaan</span>
            <span className="font-medium text-foreground">{detailData.vendorName}</span>
          </div>
        </div>

        {/* Input Odometer Aktual di Bay */}
        <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 max-w-md">
          <Label htmlFor="actual-odo" className="text-xs font-semibold text-foreground whitespace-nowrap">
            Odometer Aktual Hasil Bacaan Inspektor (KM) *
          </Label>
          <Input
            id="actual-odo"
            type="number"
            value={actualOdometer}
            onChange={(e) => setActualOdometer(Number(e.target.value))}
            className="h-9 text-xs rounded-[8px] bg-background border-border/70 font-mono w-44"
            required
          />
        </div>
      </div>

      {/* SECTION 1: UPLOAD BERKAS LEMBAR KERTAS CHECKLIST FISIK SHOWROOM */}
      {/* Sesuai SOP showroom: Inspektor membawa clipboard kertas fisik, mencentang & mencatat manual */}
      {/* Bisa diunggah lebih dari 1x! */}
      <div className="p-5 rounded-[16px] bg-card border border-border/70 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-bold text-foreground">
                Upload Berkas Lembar Fisik Checklist Showroom (Kertas Inspeksi Lapangan)
              </h2>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Lampirkan hasil scan atau foto lembar kertas checklist fisik yang telah dicentang dan ditandatangani manual oleh inspektor di lantai showroom/bengkel. Bisa diunggah lebih dari satu halaman/file berkas.
            </p>
          </div>

          <div>
            {/* Hidden Input for multiple paper sheets */}
            <input
              type="file"
              ref={paperSheetInputRef}
              accept="image/*,application/pdf"
              multiple
              onChange={handlePaperSheetUpload}
              className="hidden"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => paperSheetInputRef.current?.click()}
              className="rounded-[8px] h-8 text-xs font-semibold gap-1.5 border-dashed border-primary/50 hover:border-primary hover:bg-primary/5 text-foreground"
            >
              <Plus className="h-3.5 w-3.5 text-primary" />
              <span>+ Unggah Lembar Fisik (Bisa &gt;1 File)</span>
            </Button>
          </div>
        </div>

        {/* Paper Sheets Grid */}
        {paperChecklistSheets.length === 0 ? (
          <div
            onClick={() => paperSheetInputRef.current?.click()}
            className="p-8 rounded-[12px] border-2 border-dashed border-border/80 hover:border-primary/50 bg-muted/20 hover:bg-muted/30 transition-colors flex flex-col items-center justify-center text-center cursor-pointer space-y-2"
          >
            <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
              <UploadCloud className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-foreground">
                Klik di sini untuk mengunggah lembar kertas checklist manual
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Mendukung file JPG, PNG, atau PDF (bisa pilih beberapa file sekaligus atau bertahap)
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            {paperChecklistSheets.map((sheet, index) => (
              <div
                key={sheet.id}
                className="relative p-2.5 rounded-[12px] bg-background border border-border/80 space-y-2 group shadow-2xs"
              >
                <div className="aspect-3/4 rounded-[8px] overflow-hidden bg-muted/40 border border-border/60 flex items-center justify-center relative">
                  {sheet.mimeType.includes('pdf') ? (
                    <div className="flex flex-col items-center justify-center p-3 text-center">
                      <FileText className="h-8 w-8 text-rose-500 mb-1" />
                      <span className="text-[10px] font-mono text-muted-foreground uppercase">Dokumen PDF</span>
                    </div>
                  ) : (
                    <img
                      src={sheet.previewUrl}
                      alt={sheet.fileName}
                      className="w-full h-full object-cover"
                    />
                  )}
                  <Badge className="absolute top-1.5 left-1.5 bg-zinc-900/80 text-white text-[9px] font-mono px-1.5 py-0 h-4 rounded-[4px]">
                    Lembar #{index + 1}
                  </Badge>
                </div>

                <div className="flex items-center justify-between gap-1 text-[11px]">
                  <div className="truncate flex-1 font-mono text-foreground" title={sheet.fileName}>
                    {sheet.fileName}
                  </div>
                  <span className="text-[10px] text-muted-foreground font-mono shrink-0">
                    {(sheet.fileSize / 1024).toFixed(0)} KB
                  </span>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setDeleteTarget({ type: 'paper', id: sheet.id, label: sheet.fileName })}
                  className="w-full h-7 text-[11px] text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-md gap-1"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Hapus Berkas</span>
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SECTION 2: DOKUMENTASI VISUAL FOTO UNIT 8 SUDUT & FOTO TAMBAHAN */}
      <div className="p-5 rounded-[16px] bg-card border border-border/70 shadow-xs space-y-4">
        <div>
          <div className="flex items-center gap-2">
            <Camera className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-bold text-foreground">
              Dokumentasi Visual Fisik Kendaraan (8 Sudut Wajib)
            </h2>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Unggah foto fisik kendaraan dari sudut-sudut standar showroom untuk audit visual pra-penjualan.
          </p>
        </div>

        {/* 8 Angles Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {inspectionAngles.map((angle) => {
            const uploaded = anglePhotos[angle.key];
            return (
              <div
                key={angle.key}
                className="p-2.5 rounded-[12px] bg-background border border-border/80 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between text-[11px] font-semibold text-foreground">
                  <span>{angle.label}</span>
                  {angle.required && <span className="text-rose-500 ml-0.5">*</span>}
                </div>

                <input
                  type="file"
                  accept="image/*"
                  ref={(el) => {
                    angleInputRefs.current[angle.key] = el;
                  }}
                  onChange={(e) => handleAnglePhotoSelect(angle.key, e)}
                  className="hidden"
                />

                {uploaded ? (
                  <div className="relative group rounded-[8px] overflow-hidden aspect-video bg-muted/40 border border-border/60">
                    <img
                      src={uploaded.previewUrl}
                      alt={angle.label}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ type: 'angle', id: angle.key, label: angle.label })}
                      className="absolute top-1 right-1 p-1 rounded-full bg-rose-600 text-white hover:bg-rose-700 transition-colors shadow-xs"
                      title="Hapus Foto"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => angleInputRefs.current[angle.key]?.click()}
                    className="w-full aspect-video rounded-[8px] border border-dashed border-border/80 hover:border-primary/60 hover:bg-muted/30 transition-colors flex flex-col items-center justify-center gap-1 text-muted-foreground hover:text-foreground"
                  >
                    <UploadCloud className="h-5 w-5" />
                    <span className="text-[10px]">Pilih Foto</span>
                  </button>
                )}

                <div className="text-[10px] text-muted-foreground font-mono truncate">
                  {uploaded ? uploaded.fileName : 'Belum diunggah'}
                </div>
              </div>
            );
          })}
        </div>

        {/* Extra Defect Photos (Can be uploaded more than 1x!) */}
        <div className="pt-2 border-t border-border/60 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-foreground block">Foto Temuan Cacat Tambahan (Opsional)</span>
              <span className="text-[11px] text-muted-foreground">
                Unggah bukti foto detail cacat, baret bemper, ban aus, atau pengerjaan yang perlu rekondisi bengkel.
              </span>
            </div>
            <div>
              <input
                type="file"
                ref={extraPhotoInputRef}
                accept="image/*"
                multiple
                onChange={handleExtraPhotoUpload}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => extraPhotoInputRef.current?.click()}
                className="rounded-[8px] h-8 text-xs font-semibold gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>+ Unggah Foto Cacat Tambahan</span>
              </Button>
            </div>
          </div>

          {extraPhotos.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {extraPhotos.map((extra, idx) => (
                <div
                  key={extra.id}
                  className="relative p-2 rounded-[10px] bg-background border border-border/80 space-y-1.5"
                >
                  <div className="aspect-video rounded-[6px] overflow-hidden bg-muted/40 border border-border/60">
                    <img src={extra.previewUrl} alt={extra.fileName} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-mono text-muted-foreground truncate flex-1">Temuan #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ type: 'extra', id: extra.id, label: extra.fileName })}
                      className="text-rose-500 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* SECTION 3: BUTIR CHECKLIST FISIK 150-TITIK (KATEGORI INTERAKTIF) */}
      <div className="p-5 rounded-[16px] bg-card border border-border/70 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-bold text-foreground">
                Rincian Checklist Uji Fisik 150-Titik Lapangan
              </h2>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Input digital hasil pemeriksaan fisik sesuai kertas checklist yang dipegang inspektor.
            </p>
          </div>

          <div className="flex items-center gap-2 font-mono text-xs">
            <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[10px] rounded-[4px]">
              {passCount} PASS
            </Badge>
            <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 text-[10px] rounded-[4px]">
              {defectCount} DEFECT/FAIL
            </Badge>
          </div>
        </div>

        <Tabs value={activeCategory} onValueChange={(v) => setActiveCategory(v as InspectionCategory)}>
          <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1">
            <TabsList className="bg-muted/50 p-1 rounded-[10px] h-9">
              {categories.map((cat) => (
                <TabsTrigger
                  key={cat.key}
                  value={cat.key}
                  className="text-xs px-3 py-1 rounded-[8px] data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-xs"
                >
                  {cat.label}
                </TabsTrigger>
              ))}
            </TabsList>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => markAllPassInCategory(activeCategory)}
              className="rounded-[8px] h-8 text-[11px] gap-1 shrink-0"
            >
              <Check className="h-3 w-3 text-emerald-600" />
              <span>Semua Lolos di Kategori Ini</span>
            </Button>
          </div>

          {categories.map((cat) => {
            const categoryItems = checklist
              .map((item, idx) => ({ ...item, globalIndex: idx }))
              .filter((item) => item.category === cat.key);

            return (
              <TabsContent key={cat.key} value={cat.key} className="space-y-2 pt-3">
                <div className="space-y-2">
                  {categoryItems.map((item) => (
                    <div
                      key={item.globalIndex}
                      className="p-3 rounded-[12px] bg-background border border-border/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex-1">
                        <div className="font-semibold text-foreground">{item.title}</div>
                        {item.result !== 'PASS' && (
                          <div className="mt-2">
                            <Input
                              placeholder="Catatan temuan kerusakan / baret..."
                              value={item.defectNotes || ''}
                              onChange={(e) => updateItemNotes(item.globalIndex, e.target.value)}
                              className="h-8 text-xs rounded-[6px] bg-muted/40 border-border/70"
                            />
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          type="button"
                          size="sm"
                          variant={item.result === 'PASS' ? 'default' : 'outline'}
                          onClick={() => updateItemResult(item.globalIndex, 'PASS')}
                          className={`h-7 px-2.5 text-xs rounded-[6px] ${
                            item.result === 'PASS'
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white font-semibold'
                              : 'text-muted-foreground'
                          }`}
                        >
                          <CheckCircle2 className="h-3 w-3 mr-1" />
                          PASS
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant={item.result === 'ATTENTION_DEFECT' ? 'default' : 'outline'}
                          onClick={() => updateItemResult(item.globalIndex, 'ATTENTION_DEFECT')}
                          className={`h-7 px-2.5 text-xs rounded-[6px] ${
                            item.result === 'ATTENTION_DEFECT'
                              ? 'bg-amber-600 hover:bg-amber-700 text-white font-semibold'
                              : 'text-muted-foreground'
                          }`}
                        >
                          DEFECT
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant={item.result === 'FAIL_CRITICAL' ? 'destructive' : 'outline'}
                          onClick={() => updateItemResult(item.globalIndex, 'FAIL_CRITICAL')}
                          className={`h-7 px-2.5 text-xs rounded-[6px] ${
                            item.result === 'FAIL_CRITICAL'
                              ? 'bg-rose-600 hover:bg-rose-700 text-white font-semibold'
                              : 'text-muted-foreground'
                          }`}
                        >
                          <XCircle className="h-3 w-3 mr-1" />
                          FAIL
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>
            );
          })}
        </Tabs>
      </div>

      {/* SECTION 3.5: VERIFIKASI KESESUAIAN UNIT DATANG */}
      <div className="p-4 rounded-[14px] bg-card border border-border/80 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-foreground">
              Verifikasi Kesesuaian Unit Datang
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Bandingkan unit fisik yang tiba dengan data pengiriman/pengadaan (Odometer dikirim: <span className="font-mono font-semibold text-foreground">{(detailData?.expectedOdometer ?? 0).toLocaleString('id-ID')} km</span>).
            </p>
          </div>
          {actualOdometer !== (detailData?.expectedOdometer ?? 0) && (detailData?.expectedOdometer ?? 0) > 0 && (
            <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-[11px] font-mono select-text">
              Selisih Odometer Terdeteksi
            </Badge>
          )}
        </div>

        <label className="flex items-center gap-2 text-xs cursor-pointer">
          <Checkbox
            checked={hasDiscrepancy}
            onCheckedChange={(c) => setHasDiscrepancy(Boolean(c))}
            className="rounded-[4px]"
          />
          <span className="font-medium text-foreground">
            Ada perubahan / ketidaksesuaian antara data yang dikirim dengan fisik unit yang datang
          </span>
        </label>

        <Textarea
          rows={2}
          placeholder="Catat perubahan atau selisih jika ada (misal: warna/velg berbeda, kunci cadangan tidak terbawa, atau baret baru saat pengiriman)..."
          value={arrivalDiscrepancyNotes}
          onChange={(e) => setArrivalDiscrepancyNotes(e.target.value)}
          className="text-xs rounded-lg bg-background border-border/80"
        />
      </div>

      {/* SECTION 4: KESIMPULAN HASIL UJI & PREDIKAT KELAYAKAN (GRADE) */}
      <div className="p-5 rounded-[16px] bg-card border border-border/70 shadow-xs space-y-4">
        <div>
          <h2 className="text-sm font-bold text-foreground">
            Kesimpulan & Predikat Kelayakan Showroom
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Tentukan grade akhir fisik kendaraan dan jaminan keselamatan sebelum pengesahan manajer.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <Label className="text-xs font-semibold text-foreground">Predikat Grade Kelayakan</Label>
            <Select
              value={overallGrade}
              onValueChange={(val) => setOverallGrade(val as any)}
            >
              <SelectTrigger className="h-9 text-xs rounded-[8px] bg-background border-border/70 mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-[10px]">
                <SelectItem value="GRADE_A">GRADE_A (Sempurna / Siap Jual)</SelectItem>
                <SelectItem value="GRADE_B">GRADE_B (Minor Baret / Wajar Pemakaian)</SelectItem>
                <SelectItem value="GRADE_C">GRADE_C (Perlu Rekondisi Bodi/Mesin)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="sm:col-span-2 space-y-2 pt-2">
            <Label className="text-xs font-semibold text-foreground">Jaminan Invariant Kendaraan</Label>
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="accident-free"
                  checked={isAccidentFree}
                  onCheckedChange={(c) => setIsAccidentFree(Boolean(c))}
                  className="rounded-[4px]"
                />
                <label htmlFor="accident-free" className="text-xs font-medium text-foreground cursor-pointer">
                  Bebas Benturan / Tabrakan Signifikan (Accident-Free)
                </label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="flood-free"
                  checked={isFloodFree}
                  onCheckedChange={(c) => setIsFloodFree(Boolean(c))}
                  className="rounded-[4px]"
                />
                <label htmlFor="flood-free" className="text-xs font-medium text-foreground cursor-pointer">
                  Bebas Rendaman Banjir (Flood-Free)
                </label>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-1.5 pt-1">
          <Label className="text-xs font-semibold text-foreground">Catatan Rekomendasi Teknisi Lapangan</Label>
          <Textarea
            rows={3}
            placeholder="Tuliskan catatan umum mengenai kondisi kendaraan, rekomendasi perbaikan sebelum diterbitkan ke showroom, atau instruksi detailing..."
            value={generalNotes}
            onChange={(e) => setGeneralNotes(e.target.value)}
            className="text-xs rounded-[8px] bg-background border-border/70"
          />
        </div>
      </div>

      {/* Floating / Sticky Bottom Bar */}
      <div className="p-4 rounded-[16px] bg-card border border-border/80 shadow-lg flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sticky bottom-4">
        <div className="flex items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            <FileText className="h-4 w-4 text-primary" />
            <span className="font-semibold text-foreground">
              {paperChecklistSheets.length} Lembar Kertas Fisik Terunggah
            </span>
          </div>
          <span className="text-border">•</span>
          <div className="flex items-center gap-1.5">
            <Camera className="h-4 w-4 text-primary" />
            <span className="font-semibold text-foreground">
              {Object.keys(anglePhotos).length + extraPhotos.length} Foto Dokumentasi
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate('/dashboard/inventory/inspections')}
            className="h-9 rounded-[10px] text-xs"
          >
            Batal
          </Button>
          <Button
            type="button"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
            className="h-9 rounded-[10px] text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm gap-1.5"
          >
            <FileCheck2 className="h-4 w-4" />
            <span>{mutation.isPending ? 'Menyimpan...' : 'Kirim & Simpan Berita Acara Uji Fisik'}</span>
          </Button>
        </div>
      </div>

      {/* Confirm Delete Inspection File Dialog */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent className="max-w-sm bg-white border border-border/80 rounded-[14px] p-5 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-zinc-900">Hapus Lampiran Foto?</DialogTitle>
            <p className="text-xs text-muted-foreground pt-1">
              Lampiran <strong>{deleteTarget?.label}</strong> akan dihapus dari daftar dokumentasi inspeksi ini.
            </p>
          </DialogHeader>
          <DialogFooter className="gap-2 pt-3">
            <Button type="button" variant="outline" size="sm" onClick={() => setDeleteTarget(null)} className="rounded-lg h-8 text-xs">
              Batal
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                if (!deleteTarget) return;
                if (deleteTarget.type === 'paper') removePaperSheet(deleteTarget.id);
                if (deleteTarget.type === 'angle') removeAnglePhoto(deleteTarget.id);
                if (deleteTarget.type === 'extra') removeExtraPhoto(deleteTarget.id);
                setDeleteTarget(null);
              }}
              className="rounded-lg h-8 text-xs bg-rose-600 hover:bg-rose-700 text-white"
            >
              Ya, Hapus
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default VehicleInspectionPage;
