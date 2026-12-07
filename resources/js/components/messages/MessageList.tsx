import React from 'react';
import { DealershipNotification } from '../../context/NotificationContext';
import { Card, CardContent } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Inbox, Clock, User, ArrowRight } from 'lucide-react';
import { CATEGORY_CONFIG } from './messageConstants';

interface MessageListProps {
  items: DealershipNotification[];
  hasActiveFilter: boolean;
  onOpenMessage: (item: DealershipNotification) => void;
  onResetFilter: () => void;
}

export const MessageList: React.FC<MessageListProps> = ({
  items,
  hasActiveFilter,
  onOpenMessage,
  onResetFilter,
}) => {
  if (items.length === 0) {
    return (
      <Card className="rounded-xl border-border bg-card">
        <CardContent className="p-12 flex flex-col items-center justify-center text-center gap-3">
          <div className="h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 text-flush-orange-600 flex items-center justify-center">
            <Inbox className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-foreground">Tidak ada pesan ditemukan</p>
            <p className="text-xs text-muted-foreground">
              {hasActiveFilter ? 'Coba ubah kata kunci pencarian atau kategori pesan.' : 'Kotak masuk pesan Anda saat ini kosong.'}
            </p>
          </div>
          {hasActiveFilter && (
            <Button type="button" variant="outline" size="sm" onClick={onResetFilter}>
              Reset Filter
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const cfg = CATEGORY_CONFIG[item.category] || CATEGORY_CONFIG.SYSTEM;
        const Icon = cfg.icon;

        return (
          <Card
            key={item.id}
            onClick={() => onOpenMessage(item)}
            className={`rounded-xl border transition-colors cursor-pointer hover:border-flush-orange-300 ${
              item.read ? 'border-border bg-card' : 'border-flush-orange-200 bg-flush-orange-50/30'
            }`}
          >
            <CardContent className="p-4 flex items-start justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <div className="h-9 w-9 rounded-lg bg-flush-orange-50 border border-flush-orange-200 text-flush-orange-600 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="h-4 w-4" strokeWidth={1.75} />
                </div>
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    {!item.read && <span className="h-2 w-2 rounded-full bg-flush-orange-600 shrink-0" />}
                    <p className="text-sm font-semibold text-foreground truncate">{item.title}</p>
                    <Badge variant={cfg.variant}>{cfg.label}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2">{item.message}</p>
                  <div className="flex items-center gap-4 pt-1 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <User className="h-3.5 w-3.5" strokeWidth={1.75} />
                      {item.sender.accountName}
                    </span>
                    <span className="flex items-center gap-1 tabular-nums">
                      <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />
                      {new Date(item.createdAt).toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0 mt-1" strokeWidth={1.75} />
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
};
