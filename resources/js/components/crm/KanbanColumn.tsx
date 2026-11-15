import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { Lead, LeadStatus } from '../../types/crm';
import { ProspectCard } from './ProspectCard';
import { Badge } from '../ui/badge';
import { Inbox } from 'lucide-react';

interface KanbanColumnProps {
  stage?: LeadStatus;
  status?: LeadStatus;
  leads: Lead[];
  onSelectLead: (lead: Lead) => void;
  onMoveStage: (leadId: number, targetStatus: LeadStatus) => void;
  onRoundRobinAssign?: (leadId: number) => void;
  draggingLeadId?: number | null;
  setDraggingLeadId?: (id: number | null) => void;
}

const STAGE_DOT_COLORS: Record<LeadStatus, string> = {
  LEAD: 'bg-zinc-400',
  INQUIRY: 'bg-sky-400',
  CONTACTED: 'bg-indigo-400',
  INTERESTED: 'bg-amber-400',
  NEGOTIATION: 'bg-purple-400',
  BOOKING: 'bg-teal-400',
  SOLD: 'bg-emerald-400',
  LOST: 'bg-rose-400',
};

export const KanbanColumn: React.FC<KanbanColumnProps> = ({
  stage: propStage,
  status: propStatus,
  leads,
  onSelectLead,
  onMoveStage,
  onRoundRobinAssign,
  draggingLeadId,
  setDraggingLeadId,
}) => {
  const stage = (propStage || propStatus || 'LEAD') as LeadStatus;
  const { t } = useLanguage();
  const [isDragOver, setIsDragOver] = useState<boolean>(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    // Only unset if leaving the column element itself
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const leadIdStr = e.dataTransfer.getData('text/plain');
    if (leadIdStr) {
      const leadId = Number(leadIdStr);
      if (!isNaN(leadId)) {
        onMoveStage(leadId, stage);
      }
    }
    if (setDraggingLeadId) setDraggingLeadId(null);
  };

  const dotColor = STAGE_DOT_COLORS[stage] || 'bg-zinc-400';

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`min-w-[290px] w-[300px] sm:w-[320px] shrink-0 flex flex-col rounded-[20px] bg-muted/20 border transition-all duration-200 ${
        isDragOver
          ? 'border-primary/80 bg-muted/40 ring-2 ring-primary/20 shadow-md'
          : 'border-border/60'
      }`}
    >
      {/* Column Header */}
      <div className="p-3.5 border-b border-border/40 flex items-center justify-between bg-card/40 rounded-t-[20px]">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`h-2.5 w-2.5 rounded-full ${dotColor} shrink-0`} />
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground truncate">
            {t(`crm.stage.${stage}`)}
          </h3>
        </div>

        <Badge
          variant="secondary"
          className="font-mono text-[11px] px-2 py-0.5 rounded-[8px] border border-border/50 font-bold"
        >
          {leads.length}
        </Badge>
      </div>

      {/* Cards List Body with custom scrollbar */}
      <div className="flex-1 p-2.5 space-y-2.5 overflow-y-auto max-h-[calc(100vh-320px)] min-h-[300px]">
        {leads.length === 0 ? (
          <div
            className={`h-40 rounded-[14px] border border-dashed flex flex-col items-center justify-center p-4 text-center transition-colors ${
              isDragOver
                ? 'border-primary bg-primary/5 text-primary'
                : 'border-border/40 text-muted-foreground/60'
            }`}
          >
            <Inbox className="h-6 w-6 mb-1 opacity-50" />
            <p className="text-xs font-medium">
              {isDragOver ? t('crm.dropHere') : t('crm.emptyStage')}
            </p>
          </div>
        ) : (
          leads.map((lead) => (
            <ProspectCard
              key={lead.id}
              lead={lead}
              onSelect={onSelectLead}
              onMoveStage={onMoveStage}
              onRoundRobinAssign={onRoundRobinAssign}
              isDragging={draggingLeadId === lead.id}
              onDragStart={(_e, l) => setDraggingLeadId(l.id)}
            />
          ))
        )}
      </div>
    </div>
  );
};
