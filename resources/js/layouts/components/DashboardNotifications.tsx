import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, ChevronRight } from 'lucide-react';
import { useNotifications } from '../../context/NotificationContext';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
} from '../../components/ui/dropdown-menu';

export const DashboardNotifications: React.FC = () => {
  const { notifications, unreadCount, markAllAsRead, markAsRead } = useNotifications();
  const navigate = useNavigate();

  const latestNotifications = useMemo(() => notifications.slice(0, 5), [notifications]);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Notifikasi dan Pesan"
          className="relative h-9 w-9 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-100 flex items-center justify-center text-foreground transition-colors duration-150 ease-out cursor-pointer"
        >
          <Bell className="h-4 w-4" strokeWidth={1.75} />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-flush-orange-600 text-[10px] font-bold text-white flex items-center justify-center border border-white tabular-nums">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-80 sm:w-96 rounded-2xl p-0 border border-border bg-card shadow-xl overflow-hidden"
      >
        {/* Header Dropdown */}
        <div className="p-3.5 px-4 border-b border-border flex items-center justify-between bg-muted/40">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-foreground">Notifikasi Pesan</span>
            {unreadCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-destructive/10 text-destructive border border-destructive/20">
                {unreadCount} baru
              </span>
            )}
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllAsRead}
              className="text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              Tandai semua dibaca
            </button>
          )}
        </div>

        {/* 5 Notifikasi Terbaru */}
        <div className="divide-y divide-border max-h-80 overflow-y-auto">
          {latestNotifications.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              Tidak ada pesan notifikasi saat ini
            </div>
          ) : (
            latestNotifications.map((n) => (
              <div
                key={n.id}
                onClick={() => {
                  markAsRead(n.id);
                  if (n.actionUrl) {
                    navigate(n.actionUrl);
                  } else {
                    navigate(`/dashboard/messages/${n.id}`);
                  }
                }}
                className={`p-3 px-4 hover:bg-muted/50 transition-colors cursor-pointer flex items-start gap-3 text-xs ${
                  !n.read ? 'bg-primary/5' : ''
                }`}
              >
                <div
                  className="h-2 w-2 rounded-full mt-1.5 shrink-0 bg-primary transition-opacity"
                  style={{ opacity: n.read ? 0 : 1 }}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`truncate text-xs ${
                        !n.read ? 'font-bold text-foreground' : 'font-medium text-muted-foreground'
                      }`}
                    >
                      {n.title}
                    </span>
                    <span className="text-[10px] text-muted-foreground shrink-0 ml-1">
                      {n.timestamp}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5 leading-snug">
                    {n.message}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Dropdown */}
        <div className="p-2.5 px-4 border-t border-border bg-muted/40 flex items-center justify-center">
          <button
            type="button"
            onClick={() => navigate('/dashboard/messages')}
            className="text-xs font-semibold text-foreground hover:text-primary transition-colors flex items-center gap-1 cursor-pointer py-1"
          >
            <span>Lihat Semua Pesan</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
