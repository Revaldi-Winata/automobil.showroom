import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { PipelineSummary } from '../../types/crm';
import { Users, MessageSquare, Flame, CheckCircle2 } from 'lucide-react';

interface CrmMetricsHeaderProps {
  summary?: PipelineSummary;
  isLoading?: boolean;
}

export const CrmMetricsHeader: React.FC<CrmMetricsHeaderProps> = ({ summary, isLoading }) => {
  const { t } = useLanguage();

  const total = summary?.total || 0;
  const activeInquiries = (summary?.byStatus?.INQUIRY || 0) + (summary?.byStatus?.CONTACTED || 0);
  const hotProspects = (summary?.byStatus?.INTERESTED || 0) + (summary?.byStatus?.NEGOTIATION || 0);
  const closedWon = summary?.byStatus?.SOLD || 0;
  const closedLost = summary?.byStatus?.LOST || 0;
  const closedTotal = closedWon + closedLost;
  const winRate = closedTotal > 0 ? Math.round((closedWon / closedTotal) * 100) : 0;

  const metrics = [
    {
      title: t('crm.totalLeads'),
      value: total,
      subtext: `${summary?.byStatus?.LEAD || 0} ${t('crm.stage.LEAD')}`,
      icon: Users,
      badgeText: 'Pipeline',
      indicatorClass: 'bg-zinc-400',
    },
    {
      title: t('crm.activeInquiries'),
      value: activeInquiries,
      subtext: `${summary?.byStatus?.INQUIRY || 0} Inq / ${summary?.byStatus?.CONTACTED || 0} Contact`,
      icon: MessageSquare,
      badgeText: 'Nurturing',
      indicatorClass: 'bg-amber-400',
    },
    {
      title: t('crm.hotProspects'),
      value: hotProspects,
      subtext: `${summary?.byStatus?.NEGOTIATION || 0} ${t('crm.stage.NEGOTIATION')}`,
      icon: Flame,
      badgeText: 'High Intent',
      indicatorClass: 'bg-rose-400',
    },
    {
      title: t('crm.closedWon'),
      value: closedWon,
      subtext: `${winRate}% ${t('crm.winRate')} (${closedLost} Lost)`,
      icon: CheckCircle2,
      badgeText: 'Closing',
      indicatorClass: 'bg-emerald-400',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {metrics.map((item, index) => {
        const Icon = item.icon;
        return (
          <div
            key={index}
            className="group relative rounded-[20px] bg-card/80 backdrop-blur border border-border/60 p-5 shadow-sm hover:border-border transition-all duration-300"
          >
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${item.indicatorClass} inline-block`} />
                  {item.title}
                </span>
                <div className="flex items-baseline gap-2 pt-1">
                  <span className="text-2xl sm:text-3xl font-extrabold font-mono tracking-tight text-foreground">
                    {isLoading ? (
                      <span className="inline-block h-7 w-12 bg-muted/70 rounded animate-pulse" />
                    ) : (
                      item.value.toLocaleString()
                    )}
                  </span>
                </div>
              </div>
              <div className="h-10 w-10 rounded-[12px] bg-muted/50 border border-border/40 flex items-center justify-center text-muted-foreground group-hover:text-foreground group-hover:bg-muted transition-colors">
                <Icon className="h-5 w-5" />
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-border/40 flex items-center justify-between text-xs text-muted-foreground">
              <span className="truncate">{item.subtext}</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-[6px] bg-muted/60 border border-border/30 text-foreground/80">
                {item.badgeText}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};
