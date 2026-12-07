import React, { useState } from 'react';
import { Lead, LeadStatus } from '../../types/crm';
import { ProspectCard } from './ProspectCard';
import { Badge } from '../ui/badge';
import { useToast } from '../../context/ToastContext';

export interface VisualStageConfig {
  id: string;
  title: string;
  targetStatus: LeadStatus;
  statuses: LeadStatus[];
  dotColor: string;
}

interface KanbanColumnProps {
  stageConfig: VisualStageConfig;
  leads: Lead[];
  allLeads?: Lead[];
  onSelectLead: (lead: Lead) => void;
  onMoveStage: (leadId: number, targetStatus: LeadStatus) => void;
  onRoundRobinAssign?: (leadId: number) => void;
  onOpenTestDrive?: (lead: Lead) => void;
  onOpenQuotation?: (lead: Lead) => void;
  onOpenBooking?: (lead: Lead) => void;
  onOpenSalesOrder?: (lead: Lead) => void;
  draggingLeadId?: number | null;
  setDraggingLeadId?: (id: number | null) => void;
}

const ALLOWED_TRANSITIONS: Record<LeadStatus, LeadStatus[]> = {
  LEAD: ['CONTACTED', 'INTERESTED', 'LOST'],
  INQUIRY: ['CONTACTED', 'INTERESTED', 'LOST'],
  CONTACTED: ['INTERESTED', 'NEGOTIATION', 'LOST'],
  INTERESTED: ['NEGOTIATION', 'BOOKING', 'LOST'],
  NEGOTIATION: ['BOOKING', 'LOST'],
  BOOKING: ['SOLD', 'LOST'],
  SOLD: [],
  LOST: ['CONTACTED', 'INTERESTED', 'LEAD'],
};

export const KanbanColumn: React.FC<KanbanColumnProps> = ({
  stageConfig,
  leads,
  allLeads = [],
  onSelectLead,
  onMoveStage,
  onRoundRobinAssign,
  onOpenTestDrive,
  onOpenQuotation,
  onOpenBooking,
  onOpenSalesOrder,
  draggingLeadId,
  setDraggingLeadId,
}) => {
  const { toast } = useToast();
  const [isDragOver, setIsDragOver] = useState<boolean>(false);

  // Total estimated value in column
  const totalEstimatedValue = leads.reduce((sum, lead) => {
    const val = lead.interestedVehicle?.price || lead.budgetRange || 0;
    return sum + Number(val);
  }, 0);

  const formatTotalValue = (total: number) => {
    if (total === 0) return 'Rp 0';
    if (total >= 1_000_000_000) {
      return `Rp ${(total / 1_000_000_000).toFixed(1)} M`;
    }
    return `Rp ${(total / 1_000_000).toFixed(0)} Jt`;
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    const leadIdStr = e.dataTransfer.getData('text/plain');
    if (!leadIdStr) return;

    const leadId = Number(leadIdStr);
    if (isNaN(leadId)) return;

    // Temukan lead asal untuk validasi transisi
    const sourceLead = allLeads.find((l) => l.id === leadId) || leads.find((l) => l.id === leadId);
    if (!sourceLead) return;

    const currentStatus = sourceLead.status;
    const targetStatus = stageConfig.targetStatus;

    // Jika status tidak berubah, tidak perlu mutasi
    if (stageConfig.statuses.includes(currentStatus)) {
      if (setDraggingLeadId) setDraggingLeadId(null);
      return;
    }

    // Validasi aturan transisi (PRD Section 7 & AC-08)
    const allowed = ALLOWED_TRANSITIONS[currentStatus] || [];
    if (!allowed.includes(targetStatus)) {
      toast.error('Perpindahan tahapan tidak diizinkan. Silakan ikuti tahapan pipeline yang berlaku.');
      if (setDraggingLeadId) setDraggingLeadId(null);
      return;
    }

    onMoveStage(leadId, targetStatus);
    if (setDraggingLeadId) setDraggingLeadId(null);
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`min-w-[280px] w-[290px] lg:w-[310px] shrink-0 flex flex-col rounded-xl bg-stone-100/70 border transition-all duration-150 ${
        isDragOver
          ? 'border-primary ring-2 ring-primary/20 bg-flush-orange-50/40'
          : 'border-border'
      }`}
    >
      {/* Column Header */}
      <div className="p-3 border-b border-border flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`h-2.5 w-2.5 rounded-full ${stageConfig.dotColor} shrink-0`} />
          <h3 className="text-sm font-semibold tracking-tight text-foreground truncate">
            {stageConfig.title}
          </h3>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-xs text-muted-foreground font-mono tabular-nums">
            {formatTotalValue(totalEstimatedValue)}
          </span>
          <Badge variant="secondary" className="tabular-nums">
            {leads.length}
          </Badge>
        </div>
      </div>

      {/* Cards List */}
      <div className="flex-1 p-2.5 space-y-2.5 overflow-y-auto max-h-[calc(100vh-320px)] min-h-[350px]">
        {leads.length === 0 ? (
          <div className="h-32 flex flex-col items-center justify-center text-muted-foreground text-xs border border-dashed border-border rounded-lg m-1">
            <span>Tidak ada prospek</span>
          </div>
        ) : (
          leads.map((lead) => (
            <ProspectCard
              key={lead.id}
              lead={lead}
              onSelect={onSelectLead}
              onMoveStage={onMoveStage}
              onRoundRobinAssign={onRoundRobinAssign}
              onOpenTestDrive={onOpenTestDrive}
              onOpenQuotation={onOpenQuotation}
              onOpenBooking={onOpenBooking}
              onOpenSalesOrder={onOpenSalesOrder}
              isDragging={draggingLeadId === lead.id}
              onDragStart={() => setDraggingLeadId && setDraggingLeadId(lead.id)}
            />
          ))
        )}
      </div>
    </div>
  );
};
