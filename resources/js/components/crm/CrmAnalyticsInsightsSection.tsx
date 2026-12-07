import React from 'react';
import { Flame, ShieldAlert } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import type {
  CrmAnalyticsInsights,
  CrmSummaryCardType,
} from '../../types/crm';

interface CrmAnalyticsInsightsSectionProps {
  insights: CrmAnalyticsInsights;
  onSelectLead: (leadId: number) => void;
}

const SUMMARY_BADGE_MAP: Record<
  CrmSummaryCardType,
  { variant: 'success' | 'warning' | 'info'; label: string }
> = {
  POSITIVE: { variant: 'success', label: 'Positif' },
  WARNING: { variant: 'warning', label: 'Perlu Perhatian' },
  INFO: { variant: 'info', label: 'Info' },
};

export const CrmAnalyticsInsightsSection: React.FC<
  CrmAnalyticsInsightsSectionProps
> = ({ insights, onSelectLead }) => {
  return (
    <div className="space-y-4">
      {insights.summaryCards.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {insights.summaryCards.map((card, idx) => {
            const badgeConfig = SUMMARY_BADGE_MAP[card.type];
            return (
              <Card key={`${card.type}-${idx}`} className="bg-card border-border">
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={badgeConfig.variant}>
                      {badgeConfig.label}
                    </Badge>
                    <span className="text-xs font-medium text-muted-foreground">
                      {card.actionText}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-foreground leading-snug">
                    {card.title}
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {card.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-3 border-b border-stone-200 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
              <Flame className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
              <span>Peluang Prioritas (Negosiasi &amp; Booking)</span>
            </CardTitle>
            <Badge variant="success" className="tabular-nums">
              {insights.priorityOpportunitiesCount} Prospek
            </Badge>
          </CardHeader>
          <CardContent className="pt-3 divide-y divide-stone-200">
            {insights.priorityOpportunities.length === 0 ? (
              <p className="text-xs text-muted-foreground py-6 text-center">
                Tidak ada prospek pada tahap Negosiasi atau Booking.
              </p>
            ) : (
              insights.priorityOpportunities.map((lead) => (
                <div
                  key={lead.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm text-foreground truncate">
                        {lead.customerName}
                      </span>
                      {lead.leadCode && (
                        <span className="font-mono text-xs text-muted-foreground">
                          {lead.leadCode}
                        </span>
                      )}
                      <Badge variant="outline">{lead.stageLabel}</Badge>
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                      Minat:{' '}
                      <span className="font-medium text-foreground">
                        {lead.vehicleName}
                      </span>{' '}
                      • Sales: {lead.assignedSalesName}
                    </div>
                    <div className="text-xs text-muted-foreground tabular-nums">
                      {lead.completedInteractions} interaksi • {lead.daysInactive}{' '}
                      hari lalu
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onSelectLead(lead.id)}
                  >
                    Lihat Prospek
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3 border-b border-stone-200 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-rose-600" strokeWidth={1.75} />
              <span>Risiko Tidak Aktif (&gt;= 4 Hari)</span>
            </CardTitle>
            <Badge variant="danger" className="tabular-nums">
              {insights.atRiskCount} Prospek
            </Badge>
          </CardHeader>
          <CardContent className="pt-3 divide-y divide-stone-200">
            {insights.atRiskLeads.length === 0 ? (
              <p className="text-xs text-muted-foreground py-6 text-center">
                Tidak ada prospek yang tidak aktif &gt;= 4 hari.
              </p>
            ) : (
              insights.atRiskLeads.map((lead) => (
                <div
                  key={lead.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm text-foreground truncate">
                        {lead.customerName}
                      </span>
                      {lead.leadCode && (
                        <span className="font-mono text-xs text-muted-foreground">
                          {lead.leadCode}
                        </span>
                      )}
                      <Badge variant="outline">{lead.stageLabel}</Badge>
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                      Minat:{' '}
                      <span className="font-medium text-foreground">
                        {lead.vehicleName}
                      </span>{' '}
                      • Sales: {lead.assignedSalesName}
                    </div>
                    <div className="text-xs font-medium text-rose-600 tabular-nums">
                      {lead.daysInactive} hari tidak aktif
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onSelectLead(lead.id)}
                  >
                    Lihat Prospek
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
