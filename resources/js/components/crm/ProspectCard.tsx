import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { Lead, LeadStatus, LeadSource } from '../../types/crm';
import { Badge } from '../ui/badge';
import { Avatar, AvatarFallback } from '../ui/avatar';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '../ui/dropdown-menu';
import { Button } from '../ui/button';
import { crmApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { generateShowroomGuestWaLink } from '../../utils/whatsapp';
import {
  Phone,
  Car,
  MoreHorizontal,
  Flame,
  Eye,
  EyeOff,
  Calendar,
  FileText,
  BookmarkCheck,
  ClipboardList,
  Ban,
  MessageCircle,
} from 'lucide-react';

interface ProspectCardProps {
  lead: Lead;
  onSelect: (lead: Lead) => void;
  onMoveStage: (leadId: number, targetStatus: LeadStatus) => void;
  onRoundRobinAssign?: (leadId: number) => void;
  onOpenTestDrive?: (lead: Lead) => void;
  onOpenQuotation?: (lead: Lead) => void;
  onOpenBooking?: (lead: Lead) => void;
  onOpenSalesOrder?: (lead: Lead) => void;
  isDragging?: boolean;
  onDragStart?: (e: React.DragEvent, lead: Lead) => void;
}

export const ProspectCard: React.FC<ProspectCardProps> = ({
  lead,
  onSelect,
  onMoveStage,
  onRoundRobinAssign,
  onOpenTestDrive,
  onOpenQuotation,
  onOpenBooking,
  onOpenSalesOrder,
  isDragging,
  onDragStart,
}) => {
  const { t, language } = useLanguage();
  const { toast } = useToast();

  const [unmaskedPhone, setUnmaskedPhone] = useState<string | null>(null);
  const [isRevealed, setIsRevealed] = useState(false);
  const [isRevealingPhone, setIsRevealingPhone] = useState(false);

  const rawPhone = lead.customer?.phone || '-';
  const maskedPhone =
    rawPhone === '-'
      ? '-'
      : rawPhone.includes('****')
      ? rawPhone
      : rawPhone.length >= 8
      ? rawPhone.slice(0, 4) + '****' + rawPhone.slice(-4)
      : rawPhone.length >= 5
      ? rawPhone.slice(0, 2) + '****' + rawPhone.slice(-2)
      : '****';

  const displayedPhone = isRevealed && unmaskedPhone ? unmaskedPhone : maskedPhone;

  const formatPrice = (price?: number | string | null) => {
    if (!price) return '-';
    const num = Number(price);
    if (isNaN(num) || num === 0) return '-';
    if (num >= 1_000_000_000) {
      return `Rp ${(num / 1_000_000_000).toFixed(1)} M`;
    }
    return `Rp ${(num / 1_000_000).toLocaleString('id-ID')} Jt`;
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('id-ID', {
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  // Toggle buka / tutup kontak (UU PDP compliance)
  const handleToggleContact = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isRevealed) {
      setIsRevealed(false);
      return;
    }
    if (unmaskedPhone) {
      setIsRevealed(true);
      return;
    }
    setIsRevealingPhone(true);
    try {
      const res = await crmApi.revealContact(lead.id);
      const unmasked = res.data?.unmaskedPhone || res.data?.phone;
      if (unmasked) {
        setUnmaskedPhone(unmasked);
        setIsRevealed(true);
        toast.success('Nomor kontak konsumen berhasil dibuka.');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Anda tidak memiliki otorisasi untuk membuka sensor kontak.');
    } finally {
      setIsRevealingPhone(false);
    }
  };

  // WhatsApp 1-click bridge with auto-unmasking
  const handleWhatsAppClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    let phoneToUse = unmaskedPhone || rawPhone;

    if (!isRevealed || !unmaskedPhone) {
      setIsRevealingPhone(true);
      try {
        const res = await crmApi.revealContact(lead.id);
        const unmasked = res.data?.unmaskedPhone || res.data?.phone;
        if (unmasked) {
          phoneToUse = unmasked;
          setUnmaskedPhone(unmasked);
          setIsRevealed(true);
          toast.success('Nomor kontak konsumen berhasil dibuka.');
        } else {
          toast.error('Gagal mendapatkan nomor kontak.');
          return;
        }
      } catch (err: any) {
        toast.error(err.response?.data?.message || 'Anda tidak memiliki otorisasi untuk membuka sensor kontak.');
        return;
      } finally {
        setIsRevealingPhone(false);
      }
    }

    if (!phoneToUse || phoneToUse.includes('****') || phoneToUse === '-') {
      toast.error('Nomor telepon tidak valid.');
      return;
    }

    const guestName = lead.customer?.fullName || 'Bapak/Ibu';
    const salesName = lead.assignedSales?.fullName || 'Sales AutoDealer';
    const vehicleTitle = lead.interestedVehicle
      ? `${lead.interestedVehicle.variant?.model?.brand?.name || ''} ${lead.interestedVehicle.variant?.model?.name || ''} ${lead.interestedVehicle.manufactureYear || ''}`.trim()
      : undefined;

    const waUrl = generateShowroomGuestWaLink(phoneToUse, guestName, salesName, vehicleTitle);
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('text/plain', String(lead.id));
    e.dataTransfer.effectAllowed = 'move';
    if (onDragStart) {
      onDragStart(e, lead);
    }
  };

  const vehicle = lead.interestedVehicle;
  const vehicleTitle = vehicle
    ? `${vehicle.variant?.model?.brand?.name || ''} ${vehicle.variant?.model?.name || ''} ${vehicle.variant?.name || ''}`.trim()
    : null;

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      onClick={() => onSelect(lead)}
      className={`group relative rounded-xl border border-border bg-card p-3 space-y-2.5 cursor-pointer transition-all duration-150 hover:shadow-md hover:border-primary/50 ${
        isDragging ? 'opacity-40 border-dashed border-primary' : ''
      }`}
    >
      {/* Baris Atas: Nama Customer, Badge Sumber, Penanda Prioritas */}
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="font-semibold text-xs text-foreground truncate group-hover:text-primary transition-colors">
            {lead.customer?.fullName || 'Tamu Showroom'}
          </span>
          <Badge
            variant={lead.source === 'WALK_IN' ? 'outline' : 'info'}
            className="shrink-0"
          >
            {lead.source === 'WALK_IN' ? 'Walk-in' : 'Online'}
          </Badge>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {lead.priorityScore === 3 ? (
            <Badge variant="danger" className="flex items-center gap-1">
              <Flame className="h-3 w-3" strokeWidth={1.75} /> Panas
            </Badge>
          ) : lead.priorityScore === 2 ? (
            <Badge variant="warning">Hangat</Badge>
          ) : (
            <Badge variant="secondary">Dingin</Badge>
          )}

          {/* Action Dropdown Menu */}
          <div onClick={(e) => e.stopPropagation()}>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Menu aksi">
                  <MoreHorizontal className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
                  Aksi Penjualan
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => (onOpenTestDrive ? onOpenTestDrive(lead) : onSelect(lead))}
                  className="flex items-center justify-between gap-4 cursor-pointer"
                >
                  <span>Jadwal Test Drive</span>
                  <Calendar className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => (onOpenQuotation ? onOpenQuotation(lead) : onSelect(lead))}
                  className="flex items-center justify-between gap-4 cursor-pointer"
                >
                  <span>Buat Penawaran</span>
                  <FileText className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => (onOpenBooking ? onOpenBooking(lead) : onSelect(lead))}
                  className="flex items-center justify-between gap-4 cursor-pointer"
                >
                  <span className="font-medium text-emerald-700">Buat Booking Fee</span>
                  <BookmarkCheck className="h-3.5 w-3.5 text-emerald-600" strokeWidth={1.75} />
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => (onOpenSalesOrder ? onOpenSalesOrder(lead) : onSelect(lead))}
                  className="flex items-center justify-between gap-4 cursor-pointer"
                >
                  <span>Terbitkan SPK</span>
                  <ClipboardList className="h-3.5 w-3.5 text-blue-600" strokeWidth={1.75} />
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => onMoveStage(lead.id, 'LOST')}
                  className="flex items-center justify-between gap-4 text-destructive cursor-pointer"
                >
                  <span>Tandai Batal</span>
                  <Ban className="h-3.5 w-3.5" strokeWidth={1.75} />
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* Baris Tengah: Informasi Mobil yang Diminati */}
      {vehicle ? (
        <div className="flex items-center gap-2 bg-stone-50 rounded-lg p-2 border border-border">
          {vehicle.photos && vehicle.photos.length > 0 ? (
            <img
              src={vehicle.photos[0].photoUrl}
              alt="Car Thumbnail"
              className="h-9 w-12 object-cover rounded-lg shrink-0 border border-border"
            />
          ) : (
            <div className="h-9 w-12 bg-stone-100 rounded-lg flex items-center justify-center shrink-0 border border-border">
              <Car className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
            </div>
          )}
          <div className="text-xs min-w-0 flex-1">
            <p className="font-medium text-foreground truncate leading-tight">
              {vehicleTitle || 'Unit Pilihan'}
            </p>
            <div className="flex items-center justify-between text-muted-foreground mt-0.5 tabular-nums">
              <span>{vehicle.manufactureYear || '-'}</span>
              <span className="font-semibold text-foreground">
                {formatPrice(vehicle.price)}
              </span>
            </div>
          </div>
        </div>
      ) : lead.budgetRange ? (
        <div className="text-xs bg-stone-50 rounded-lg p-2 border border-border flex items-center justify-between">
          <span className="text-muted-foreground">Anggaran:</span>
          <span className="font-semibold tabular-nums text-foreground">{formatPrice(lead.budgetRange)}</span>
        </div>
      ) : null}

      {/* Kontak & Unmasking */}
      <div className="flex items-center justify-between text-xs text-muted-foreground pt-0.5">
        <span className="font-mono tabular-nums flex items-center gap-1.5 truncate">
          <Phone className="h-3.5 w-3.5 text-muted-foreground shrink-0" strokeWidth={1.75} />
          {displayedPhone}
        </span>
        {rawPhone !== '-' && (
          <button
            type="button"
            onClick={handleToggleContact}
            disabled={isRevealingPhone}
            className="text-xs text-primary hover:underline flex items-center gap-1 font-medium ml-1 shrink-0"
            title={isRevealed ? 'Tutup Sensor Kontak' : 'Buka Sensor Kontak'}
          >
            {isRevealed ? (
              <>
                <EyeOff className="h-3 w-3" strokeWidth={1.75} /> Tutup
              </>
            ) : (
              <>
                <Eye className="h-3 w-3" strokeWidth={1.75} /> Buka Kontak
              </>
            )}
          </button>
        )}
      </div>

      {/* Baris Bawah: Sales Penangan, Waktu Kunjungan, Tombol WhatsApp */}
      <div className="flex items-center justify-between pt-2 border-t border-border gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          {lead.assignedSales ? (
            <>
              <Avatar className="h-5 w-5 rounded-lg shrink-0">
                <AvatarFallback className="text-xs font-medium bg-stone-100 text-foreground">
                  {lead.assignedSales.fullName.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className="truncate text-xs text-muted-foreground">
                {lead.assignedSales.fullName}
              </span>
            </>
          ) : (
            <span className="text-xs italic text-muted-foreground">Belum ditugaskan</span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-xs text-muted-foreground tabular-nums">
            {formatDate(lead.createdAt)}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleWhatsAppClick}
            disabled={isRevealingPhone}
            className="text-emerald-700 hover:text-emerald-800 border-emerald-200 bg-emerald-50/50"
            title="Kirim pesan WhatsApp"
          >
            <MessageCircle className="h-3.5 w-3.5 text-emerald-600 mr-1" strokeWidth={1.75} />
            <span>WA</span>
          </Button>
        </div>
      </div>
    </div>
  );
};
