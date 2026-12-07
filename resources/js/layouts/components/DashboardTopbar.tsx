import React, { useMemo } from 'react';
import { Menu, Search, Calendar } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { DashboardNotifications } from './DashboardNotifications';

interface DashboardTopbarProps {
  onOpenMobileNav: () => void;
  onOpenCommandMenu: () => void;
}

export const DashboardTopbar: React.FC<DashboardTopbarProps> = ({
  onOpenMobileNav,
  onOpenCommandMenu,
}) => {
  const currentDateFormatted = useMemo(
    () =>
      new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(new Date()),
    []
  );

  return (
    <header className="sticky top-0 z-20 h-16 border-b border-border bg-white text-foreground px-4 sm:px-6 flex items-center justify-between print:hidden">
      <div className="flex items-center gap-3">
        {/* Mobile Hamburger Drawer Trigger (< 768px / md:hidden) */}
        <Button
          variant="ghost"
          size="sm"
          onClick={onOpenMobileNav}
          className="md:hidden h-11 w-11 p-0 rounded-lg text-foreground hover:bg-stone-100 flex items-center justify-center shrink-0"
          aria-label="Buka menu navigasi"
        >
          <Menu className="h-5 w-5" />
        </Button>

        {/* Quick Command Finder Button */}
        <Button
          variant="outline"
          size="sm"
          onClick={onOpenCommandMenu}
          className="h-9 w-56 sm:w-64 md:w-80 px-3 rounded-lg text-xs font-normal text-muted-foreground hover:text-foreground border-stone-200 bg-stone-50 hover:bg-stone-100 flex items-center justify-between transition-colors duration-150 ease-out shadow-none"
        >
          <div className="flex items-center gap-2 truncate">
            <Search className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            <span className="truncate">Cari fitur / modul...</span>
          </div>
          <kbd className="px-1.5 py-0.5 rounded bg-white border border-stone-200 text-[10px] text-muted-foreground font-mono shrink-0">
            ⌘K
          </kbd>
        </Button>
      </div>

      {/* Right Header Controls: Notification Bell + Operational Date */}
      <div className="flex items-center gap-2.5">
        <DashboardNotifications />

        {/* Operational Date */}
        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-50 border border-stone-200 text-xs text-stone-700 font-medium">
          <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
          <span>{currentDateFormatted}</span>
        </div>
      </div>
    </header>
  );
};
