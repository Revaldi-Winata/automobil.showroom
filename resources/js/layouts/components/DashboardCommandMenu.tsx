import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, CornerDownRight } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog';
import { NavGroup } from './nav-config';

interface DashboardCommandMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groups: NavGroup[];
}

export const DashboardCommandMenu: React.FC<DashboardCommandMenuProps> = ({
  open,
  onOpenChange,
  groups,
}) => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredGroups = useMemo(() => {
    if (!searchQuery.trim()) return groups;
    const query = searchQuery.toLowerCase().trim();
    const results: NavGroup[] = [];

    for (const g of groups) {
      const matchingItems = [];
      for (const item of g.items) {
        const itemMatch = item.title.toLowerCase().includes(query);
        const matchingChildren = item.children?.filter((c) =>
          c.title.toLowerCase().includes(query)
        );

        if (itemMatch || (matchingChildren && matchingChildren.length > 0)) {
          matchingItems.push({
            ...item,
            children: matchingChildren && matchingChildren.length > 0 ? matchingChildren : item.children,
          });
        }
      }
      if (matchingItems.length > 0) {
        results.push({ ...g, items: matchingItems });
      }
    }
    return results;
  }, [groups, searchQuery]);

  const handleSelectRoute = (href: string) => {
    navigate(href);
    onOpenChange(false);
    setSearchQuery('');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl rounded-2xl p-0 overflow-hidden border border-border bg-card shadow-2xl">
        <DialogHeader className="p-0 border-b border-border">
          <DialogTitle className="sr-only">Navigasi Cepat & Modul</DialogTitle>
          <div className="flex items-center gap-3 px-4 py-3 bg-card">
            <Search className="h-4 w-4 text-muted-foreground shrink-0" />
            <input
              type="text"
              placeholder="Ketik nama menu, submenu, atau aksi..."
              className="flex-1 bg-transparent border-0 outline-none ring-0 shadow-none text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-0"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoFocus
            />
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="px-1.5 py-0.5 rounded bg-secondary hover:bg-secondary/80 text-[10px] text-muted-foreground font-mono cursor-pointer border border-border transition-colors"
              title="Tutup (ESC)"
            >
              ESC
            </button>
          </div>
        </DialogHeader>

        <div className="max-h-96 overflow-y-auto p-2 space-y-3">
          {filteredGroups.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground">
              Tidak ada menu yang sesuai dengan &ldquo;{searchQuery}&rdquo;.
            </div>
          ) : (
            filteredGroups.map((g) => (
              <div key={g.groupId} className="space-y-0.5">
                <p className="px-3 py-1 text-[11px] font-semibold tracking-wider uppercase text-muted-foreground">
                  {g.groupTitle}
                </p>
                {g.items.map((it) => (
                  <div key={it.id} className="space-y-0.5">
                    <button
                      type="button"
                      onClick={() => handleSelectRoute(it.href)}
                      className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-foreground hover:bg-secondary flex items-center justify-between group transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <it.icon className="h-4 w-4 text-muted-foreground group-hover:text-foreground" />
                        <span>{it.title}</span>
                      </div>
                      <span className="text-[11px] text-muted-foreground font-normal">Menu Utama</span>
                    </button>
                    {it.children?.map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => handleSelectRoute(sub.href)}
                        className="w-full text-left pl-8 pr-3 py-1.5 rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-secondary/60 flex items-center justify-between group transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <CornerDownRight className="h-3 w-3 text-muted-foreground group-hover:text-foreground" />
                          <span>{sub.title}</span>
                        </div>
                        <span className="text-[11px] text-muted-foreground">{it.title}</span>
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            ))
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-border bg-muted/30 flex items-center justify-between text-xs text-muted-foreground">
          <span>Pencarian Cepat AutoMobil</span>
          <span>Tekan ESC untuk menutup</span>
        </div>
      </DialogContent>
    </Dialog>
  );
};
