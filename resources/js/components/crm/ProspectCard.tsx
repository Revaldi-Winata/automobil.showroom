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
import { WhatsAppShareModal } from './WhatsAppShareModal';
import { InstantLoanCalculatorModal } from './InstantLoanCalculatorModal';
import { WindowSpecSheetModal } from './WindowSpecSheetModal';
import { crmApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import {
  Phone,
  DollarSign,
  FileText,
  Clock,
  MoreVertical,
  UserCheck,
  Globe,
  Bot,
  UserPlus,
  Share2,
  Car,
  Calculator,
  Printer,
  Eye,
  RefreshCw,
  Flame,
} from 'lucide-react';

interface ProspectCardProps {
  lead: Lead;
  onSelect: (lead: Lead) => void;
  onMoveStage: (leadId: number, targetStatus: LeadStatus) => void;
  onRoundRobinAssign?: (leadId: number) => void;
  isDragging?: boolean;
  onDragStart?: (e: React.DragEvent, lead: Lead) => void;
}

const ALL_STAGES: LeadStatus[] = [
  'LEAD',
  'INQUIRY',
  'CONTACTED',
  'INTERESTED',
  'NEGOTIATION',
  'BOOKING',
  'SOLD',
  'LOST',
];

export const ProspectCard: React.FC<ProspectCardProps> = ({
  lead,
  onSelect,
  onMoveStage,
  onRoundRobinAssign,
  isDragging,
  onDragStart,
}) => {
  const { t, language } = useLanguage();
  const { toast } = useToast();

  // Modals state
  const [waModalOpen, setWaModalOpen] = useState(false);
  const [loanModalOpen, setLoanModalOpen] = useState(false);
  const [specModalOpen, setSpecModalOpen] = useState(false);

  // Phone unmasking state
  const [displayedPhone, setDisplayedPhone] = useState(lead.customer?.phone || '-');
  const [isRevealingPhone, setIsRevealingPhone] = useState(false);
  const [isRevealed, setIsRevealed] = useState(false);

  useEffect(() => {
    setDisplayedPhone(lead.customer?.phone || '-');
    setIsRevealed(false);
  }, [lead.customer?.phone]);

  const isMasked = !isRevealed && Boolean(
    lead.is_masked ?? (lead as any).isMasked ?? lead.customer?.isMasked ?? (lead.customer as any)?.is_masked ?? displayedPhone.includes('****')
  );

  const formatCurrency = (val?: number | string | null) => {
    if (!val) return '-';
    const num = Number(val);
    if (isNaN(num) || num === 0) return '-';
    if (language === 'id') {
      return `Rp ${(num / 1_000_000).toLocaleString('id-ID')} Jt`;
    }
    return `$${(num / 1_000).toLocaleString('en-US')}k`;
  };

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(language === 'id' ? 'id-ID' : 'en-US', {
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const getSourceIcon = (source: LeadSource) => {
    switch (source) {
      case 'WALK_IN':
        return <UserPlus className="h-3 w-3 text-emerald-600" />;
      case 'WEBSITE_CATALOG':
        return <Globe className="h-3 w-3 text-blue-500" />;
      case 'AI_ASSISTANT':
        return <Bot className="h-3 w-3 text-purple-500" />;
      case 'WHATSAPP_INQUIRY':
        return <Share2 className="h-3 w-3 text-emerald-500" />;
      case 'PHONE_INQUIRY':
        return <Phone className="h-3 w-3 text-amber-500" />;
      case 'REFERRAL':
        return <UserCheck className="h-3 w-3 text-indigo-500" />;
      default:
        return <UserPlus className="h-3 w-3" />;
    }
  };

  const handleRevealContact = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsRevealingPhone(true);
    try {
      const res = await crmApi.revealContact(lead.id);
      if (res.data?.phone) {
        setDisplayedPhone(res.data.phone);
        setIsRevealed(true);
        toast.success(t('crm.card.revealContactSuccess'));
      }
    } catch {
      toast.error(t('crm.card.revealContactError'));
    } finally {
      setIsRevealingPhone(false);
    }
  };

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('text/plain', String(lead.id));
    e.dataTransfer.effectAllowed = 'move';
    if (onDragStart) {
      onDragStart(e, lead);
    }
  };

  const vehicle = lead.interestedVehicle;
  const isOnline =
    lead.source === 'WEBSITE_CATALOG' ||
    lead.source === 'AI_ASSISTANT' ||
    lead.source === 'WHATSAPP_INQUIRY' ||
    lead.source === 'SOCIAL_MEDIA';

  return (
    <>
      <div
        draggable
        onDragStart={handleDragStart}
        onClick={() => onSelect(lead)}
        className={`group relative rounded-[16px] bg-card/95 border border-border/70 p-3.5 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer select-none space-y-2.5 hover:border-primary/50 active:scale-[0.99] ${
          isDragging ? 'opacity-40 border-dashed border-primary' : ''
        }`}
      >
        {/* Top Badges Row: Lead Code, Source Channel, Priority Score */}
        <div className="flex items-center justify-between gap-1 text-[10px]">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="font-mono text-[10px] font-bold text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded-[6px] border border-border/40">
              {lead.leadCode || `#LEAD-${lead.id}`}
            </span>

            <Badge
              variant="outline"
              className={`text-[9px] px-1.5 py-0.2 rounded-[6px] border flex items-center gap-1 font-medium ${
                isOnline
                  ? 'border-blue-500/30 bg-blue-500/5 text-blue-600'
                  : 'border-emerald-500/30 bg-emerald-500/5 text-emerald-600'
              }`}
            >
              {getSourceIcon(lead.source)}
              <span className="truncate max-w-[80px]">{t(`crm.source.${lead.source}`)}</span>
            </Badge>
          </div>

          <div className="flex items-center gap-1">
            {lead.priorityScore && lead.priorityScore >= 3 && (
              <Badge className="bg-rose-500/10 text-rose-600 hover:bg-rose-500/15 border-rose-500/20 text-[9px] px-1.5 py-0 rounded-[6px] font-mono flex items-center gap-0.5">
                <Flame className="h-2.5 w-2.5 fill-rose-500" /> Hot Deal
              </Badge>
            )}

            {/* Quick Stage Move Dropdown */}
            <div onClick={(e) => e.stopPropagation()}>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0 rounded-[6px] text-muted-foreground hover:text-foreground opacity-60 group-hover:opacity-100 transition-opacity"
                    aria-label={t('crm.card.moveStage')}
                  >
                    <MoreVertical className="h-3 w-3" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52 rounded-[14px] p-1.5 shadow-lg">
                  <DropdownMenuLabel className="text-[10px] font-mono uppercase text-muted-foreground px-2 py-1">
                    {t('crm.card.moveStage')}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="my-1" />
                  {ALL_STAGES.map((st) => (
                    <DropdownMenuItem
                      key={st}
                      disabled={st === lead.status}
                      onClick={() => onMoveStage(lead.id, st)}
                      className={`text-xs rounded-[8px] py-1.5 cursor-pointer flex items-center justify-between ${
                        st === lead.status ? 'bg-muted/60 font-semibold' : ''
                      }`}
                    >
                      <span>{t(`crm.stage.${st}`)}</span>
                      {st === lead.status && (
                        <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                      )}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>

        {/* Customer Identity Row */}
        <div>
          <h4 className="text-sm font-bold text-foreground truncate group-hover:text-primary transition-colors leading-tight">
            {lead.customer?.fullName || 'Tamu Showroom'}
          </h4>
          <div className="flex items-center justify-between text-[11px] text-muted-foreground mt-0.5">
            <span className="font-mono flex items-center gap-1 truncate max-w-[170px]">
              <Phone className="h-3 w-3 shrink-0 text-muted-foreground/70" />
              {displayedPhone}
            </span>
            {isMasked && (
              <button
                type="button"
                onClick={handleRevealContact}
                disabled={isRevealingPhone}
                className="text-[10px] text-primary hover:underline flex items-center gap-0.5 ml-1 font-medium"
                title={t('crm.card.revealContact')}
              >
                <Eye className="h-2.5 w-2.5" /> {t('crm.card.revealContact')}
              </button>
            )}
          </div>
        </div>

        {/* Interested Vehicle Card (From Modul 01) */}
        {vehicle ? (
          <div className="rounded-[10px] bg-muted/30 border border-border/50 p-2 flex items-center gap-2.5">
            {vehicle.photos && vehicle.photos.length > 0 ? (
              <img
                src={vehicle.photos[0].photoUrl}
                alt="Car"
                className="h-10 w-14 object-cover rounded-[6px] shrink-0 border border-border/40"
              />
            ) : (
              <div className="h-10 w-14 bg-muted/60 rounded-[6px] flex items-center justify-center shrink-0 border border-border/40">
                <Car className="h-4 w-4 text-muted-foreground" />
              </div>
            )}
            <div className="text-[11px] min-w-0 flex-1">
              <p className="font-semibold text-foreground truncate leading-tight">
                {vehicle.variant?.model?.brand?.name} {vehicle.variant?.model?.name} {vehicle.variant?.name}
              </p>
              <div className="flex items-center justify-between text-muted-foreground mt-0.5 font-mono text-[10px]">
                <span>{vehicle.manufactureYear}</span>
                <span className="font-bold text-foreground">
                  Rp {(Number(vehicle.price) / 1_000_000).toLocaleString('id-ID')} Jt
                </span>
              </div>
            </div>
          </div>
        ) : (
          lead.budgetRange && (
            <div className="flex items-center gap-1.5 text-foreground/90 font-mono text-xs font-semibold py-0.5">
              <DollarSign className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Budget: {formatCurrency(lead.budgetRange)}</span>
            </div>
          )
        )}

        {/* Sales Enablement Action Pills (1-Click WA, Loan Calc, Spec Sheet) */}
        <div className="flex items-center gap-1 pt-1" onClick={(e) => e.stopPropagation()}>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setWaModalOpen(true)}
            className="h-7 px-2 rounded-[8px] text-[10px] border-emerald-500/30 text-emerald-700 bg-emerald-500/5 hover:bg-emerald-500/10 flex items-center gap-1 flex-1 justify-center"
            title="Bagikan rincian unit via WhatsApp"
          >
            <Share2 className="h-3 w-3" />
            <span>WA Share</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setLoanModalOpen(true)}
            className="h-7 px-2 rounded-[8px] text-[10px] border-primary/30 text-primary bg-primary/5 hover:bg-primary/10 flex items-center gap-1 flex-1 justify-center"
            title="Hitung simulasi cicilan kredit"
          >
            <Calculator className="h-3 w-3" />
            <span>Kredit</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setSpecModalOpen(true)}
            className="h-7 px-2 rounded-[8px] text-[10px] border-border/80 text-foreground/80 hover:bg-muted/50 flex items-center gap-1 flex-1 justify-center"
            title="Cetak lembar spek kaca mobil"
          >
            <Printer className="h-3 w-3" />
            <span>Kaca</span>
          </Button>
        </div>

        {/* Footer: Sales Rep + Round-robin + Counters */}
        <div className="pt-2 border-t border-border/40 flex items-center justify-between text-[11px] text-muted-foreground">
          {/* Assigned Sales Rep */}
          <div className="flex items-center gap-1.5 truncate max-w-[130px]">
            {lead.assignedSales ? (
              <>
                <Avatar className="h-5 w-5 rounded-[6px] shrink-0 border border-border/50">
                  <AvatarFallback className="text-[9px] font-bold bg-muted text-foreground">
                    {lead.assignedSales.fullName.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <span className="truncate text-[11px] font-medium text-foreground/80">
                  {lead.assignedSales.fullName}
                </span>
              </>
            ) : (
              <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                <span className="text-[10px] font-mono text-amber-600 bg-amber-500/10 px-1 py-0.2 rounded italic">
                  Belum Ada Sales
                </span>
                {onRoundRobinAssign && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onRoundRobinAssign(lead.id)}
                    className="h-5 px-1 text-[9px] text-primary hover:bg-primary/10 rounded-[4px]"
                    title="Auto-Assign Round-Robin"
                  >
                    <RefreshCw className="h-2.5 w-2.5" />
                  </Button>
                )}
              </div>
            )}
          </div>

          {/* Activity Badges */}
          <div className="flex items-center gap-2 font-mono text-[10px]">
            {lead._count && lead._count.followUps > 0 && (
              <span className="flex items-center gap-0.5 text-muted-foreground" title="Follow-ups">
                <Clock className="h-3 w-3" />
                <span>{lead._count.followUps}</span>
              </span>
            )}
            {lead._count && lead._count.quotations > 0 && (
              <span className="flex items-center gap-0.5 text-muted-foreground" title="Quotations">
                <FileText className="h-3 w-3" />
                <span>{lead._count.quotations}</span>
              </span>
            )}
            <span className="text-muted-foreground/60 text-[10px]">
              {formatDate(lead.createdAt)}
            </span>
          </div>
        </div>
      </div>

      {/* Sales Enablement Modals */}
      <WhatsAppShareModal
        lead={lead}
        isOpen={waModalOpen}
        onClose={() => setWaModalOpen(false)}
      />
      <InstantLoanCalculatorModal
        lead={lead}
        isOpen={loanModalOpen}
        onClose={() => setLoanModalOpen(false)}
      />
      <WindowSpecSheetModal
        lead={lead}
        isOpen={specModalOpen}
        onClose={() => setSpecModalOpen(false)}
      />
    </>
  );
};
