import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Inbox } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { DashboardListItem } from '../../services/api';

interface DashboardActionListProps {
  title: string;
  items: DashboardListItem[];
  emptyDescription?: string;
}

export const DashboardActionList: React.FC<DashboardActionListProps> = ({
  title,
  items,
  emptyDescription = 'Semua tugas dan antrean pada bagian ini sudah tertangani.',
}) => {
  return (
    <Card className="rounded-xl border border-border bg-card">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold tracking-tight text-foreground">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        {items.length === 0 ? (
          <div className="py-8 text-center space-y-3">
            <div className="h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 text-flush-orange-600 flex items-center justify-center mx-auto">
              <Inbox className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">
                Belum ada antrean aktif
              </p>
              <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                {emptyDescription}
              </p>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {items.map((item) => (
              <Link
                key={item.id}
                to={item.href}
                className="min-h-12 py-3 flex items-center justify-between gap-3 hover:bg-stone-50 -mx-2 px-2 rounded-lg transition-colors"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-foreground truncate">
                      {item.title}
                    </span>
                    <Badge variant={item.badgeVariant}>{item.badge}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {item.subtitle}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-xs tabular-nums text-muted-foreground">
                    {item.meta}
                  </span>
                  <ChevronRight
                    className="h-4 w-4 text-muted-foreground"
                    strokeWidth={1.75}
                  />
                </div>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
