import React from 'react';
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
} from 'lucide-react';

interface ProspectCardProps {
  lead: Lead;
  onSelect: (lead: Lead) => void;
  onMoveStage: (leadId: number, targetStatus: LeadStatus) => void;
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
  isDragging,
  onDragStart,
}) => {
  const { t, language } = useLanguage();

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
        return <UserPlus className="h-3 w-3" />;
      case 'WEBSITE_CATALOG':
        return <Globe className="h-3 w-3" />;
      case 'AI_ASSISTANT':
        return <Bot className="h-3 w-3" />;
      case 'PHONE_INQUIRY':
        return <Phone className="h-3 w-3" />;
      case 'SOCIAL_MEDIA':
        return <Share2 className="h-3 w-3" />;
      case 'REFERRAL':
        return <UserCheck className="h-3 w-3" />;
      default:
        return <UserPlus className="h-3 w-3" />;
    }
  };

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('text/plain', String(lead.id));
    e.dataTransfer.effectAllowed = 'move';
    if (onDragStart) {
      onDragStart(e, lead);
    }
  };

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      onClick={() => onSelect(lead)}
      className={`group relative rounded-[16px] bg-card/95 border border-border/70 p-4 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer select-none space-y-3 hover:border-border active:scale-[0.99] ${
        isDragging ? 'opacity-40 border-dashed border-primary' : ''
      }`}
    >
      {/* Header: Customer Name & Actions dropdown */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h4 className="text-sm font-bold text-foreground truncate group-hover:text-primary transition-colors">
            {lead.customer?.fullName || 'Tamu Anonim'}
          </h4>
          <p className="text-[11px] text-muted-foreground font-mono flex items-center gap-1 mt-0.5">
            <Phone className="h-3 w-3 shrink-0 text-muted-foreground/70" />
            <span className="truncate">{lead.customer?.phone || '-'}</span>
          </p>
        </div>

        {/* Quick Stage Move Dropdown (Accessible on keyboard & mobile) */}
        <div onClick={(e) => e.stopPropagation()}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 w-7 p-0 rounded-[8px] text-muted-foreground hover:text-foreground opacity-60 group-hover:opacity-100 transition-opacity"
                aria-label={t('crm.card.moveStage')}
              >
                <MoreVertical className="h-3.5 w-3.5" />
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

      {/* Budget & Acquisition Source row */}
      <div className="flex items-center justify-between text-xs gap-2 pt-0.5">
        <div className="flex items-center gap-1.5 text-foreground/90 font-mono text-xs font-semibold">
          <DollarSign className="h-3.5 w-3.5 text-muted-foreground" />
          <span>{formatCurrency(lead.budgetRange)}</span>
        </div>

        <Badge
          variant="outline"
          className="text-[10px] font-medium px-2 py-0.5 rounded-[8px] border-border/60 bg-muted/30 flex items-center gap-1 text-muted-foreground"
        >
          {getSourceIcon(lead.source)}
          <span className="truncate max-w-[100px]">{t(`crm.source.${lead.source}`)}</span>
        </Badge>
      </div>

      {/* Preferences / Notes excerpt */}
      {lead.notes && (
        <p className="text-[11px] text-muted-foreground/90 line-clamp-2 bg-muted/20 rounded-[8px] p-2 border border-border/30">
          {lead.notes}
        </p>
      )}

      {/* Footer: Sales Rep + Activity Badges + Date */}
      <div className="pt-2 border-t border-border/40 flex items-center justify-between text-[11px] text-muted-foreground">
        {/* Assigned Sales Rep */}
        <div className="flex items-center gap-1.5 truncate max-w-[140px]">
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
            <span className="text-[10px] font-mono text-muted-foreground/60 italic">
              {t('crm.card.unassigned')}
            </span>
          )}
        </div>

        {/* Counter Indicators: Inquiries, Follow-ups, Quotations */}
        <div className="flex items-center gap-2 font-mono text-[10px]">
          {lead._count && lead._count.followUps > 0 && (
            <span
              className="flex items-center gap-0.5 text-muted-foreground"
              title={`${lead._count.followUps} Follow-ups`}
            >
              <Clock className="h-3 w-3" />
              <span>{lead._count.followUps}</span>
            </span>
          )}

          {lead._count && lead._count.quotations > 0 && (
            <span
              className="flex items-center gap-0.5 text-muted-foreground"
              title={`${lead._count.quotations} Quotations`}
            >
              <FileText className="h-3 w-3" />
              <span>{lead._count.quotations}</span>
            </span>
          )}

          <span className="text-muted-foreground/60 text-[10px] pl-1">
            {formatDate(lead.createdAt)}
          </span>
        </div>
      </div>
    </div>
  );
};
