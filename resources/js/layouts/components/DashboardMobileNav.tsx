import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Car, X, Search, ChevronDown, LogOut } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Avatar, AvatarFallback } from '../../components/ui/avatar';
import { useAuth } from '../../context/AuthContext';
import { NavGroup, NavItem, NavSubItem } from './nav-config';
import { NavBadgeItem } from './NavBadgeItem';

interface DashboardMobileNavProps {
  open: boolean;
  onClose: () => void;
  groups: NavGroup[];
  brandSubtitle?: string;
}

export const DashboardMobileNav: React.FC<DashboardMobileNavProps> = ({
  open,
  onClose,
  groups,
  brandSubtitle = 'Management System',
}) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

  if (!open) return null;

  const toggleExpand = (itemId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setExpandedItems((prev) => {
      const next = new Set(prev);
      if (next.has(itemId)) {
        next.delete(itemId);
      } else {
        next.add(itemId);
      }
      return next;
    });
  };

  const isItemActive = (item: NavItem) => {
    if (item.href === '/dashboard') return location.pathname === '/dashboard';
    return location.pathname.startsWith(item.href);
  };

  const isSubItemActive = (sub: NavSubItem) => {
    const current = location.pathname + location.search;
    if (current === sub.href || location.pathname === sub.href) return true;
    return location.pathname.startsWith(sub.href);
  };

  const filteredGroups = groups
    .map((g) => {
      if (!searchQuery.trim()) return g;
      const query = searchQuery.toLowerCase().trim();
      const matchingItems = g.items.filter(
        (it) =>
          it.title.toLowerCase().includes(query) ||
          it.children?.some((c) => c.title.toLowerCase().includes(query))
      );
      if (matchingItems.length === 0) return null;
      return { ...g, items: matchingItems };
    })
    .filter((g): g is NavGroup => g !== null);

  const userInitials = (user?.fullName?.slice(0, 2) || 'ST').toUpperCase();

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm md:hidden animate-in fade-in-0 duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer */}
      <div
        className="fixed inset-y-0 left-0 z-50 w-80 bg-flush-orange-600 text-white border-r border-flush-orange-700 shadow-lg flex flex-col justify-between transition-transform duration-200 ease-out md:hidden print:hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Mobile Navigation Drawer"
      >
        <div className="flex-1 flex flex-col min-h-0">
          {/* Header */}
          <div className="h-16 px-4 flex items-center justify-between border-b border-flush-orange-700 shrink-0">
            <Link
              to="/dashboard"
              className="flex items-center gap-3 min-w-0 group"
              onClick={onClose}
            >
              <div className="h-9 w-9 rounded-lg bg-white flex items-center justify-center text-flush-orange-700 font-bold shrink-0">
                <Car className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0 flex flex-col justify-center">
                <h2 className="text-sm font-bold tracking-tight text-white leading-tight truncate">
                  AutoMobil
                </h2>
                <span className="text-[10px] font-medium tracking-wide uppercase text-flush-orange-100 leading-tight">
                  {brandSubtitle}
                </span>
              </div>
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-11 w-11 p-0 rounded-lg text-flush-orange-100 hover:text-white hover:bg-flush-orange-700/60 flex items-center justify-center shrink-0 cursor-pointer"
              aria-label="Tutup navigasi"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>

          {/* Quick Search */}
          <div className="p-3 border-b border-flush-orange-700 shrink-0">
            <div className="relative flex items-center">
              <Search className="h-3.5 w-3.5 absolute left-3 text-flush-orange-100" />
              <input
                type="text"
                placeholder="Cari menu & submenu..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-7 py-2 bg-flush-orange-700/50 border border-flush-orange-500/50 rounded-lg text-xs font-medium text-white placeholder:text-flush-orange-100/80 focus:outline-hidden focus:ring-1 focus:ring-white"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          {/* Nav List */}
          <nav className="flex-1 p-3 space-y-4 overflow-y-auto">
            {filteredGroups.map((group) => (
              <div key={group.groupId} className="space-y-1">
                <div className="px-2.5 pt-2 pb-1 text-[10px] font-bold tracking-wider text-flush-orange-100/80 uppercase select-none">
                  {group.groupTitle}
                </div>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isItemActive(item);
                  const hasChildren = item.children && item.children.length > 0;
                  const isExpanded = expandedItems.has(item.id);

                  return (
                    <div key={item.id} className="space-y-0.5">
                      <div
                        className={`group flex items-center justify-between py-2 px-2.5 min-h-[44px] rounded-lg text-xs transition-colors duration-150 ease-out cursor-pointer ${
                          active
                            ? !hasChildren
                              ? 'bg-white text-flush-orange-700 font-semibold'
                              : 'bg-flush-orange-700/70 text-white font-bold'
                            : 'text-flush-orange-50 hover:text-white hover:bg-flush-orange-700/60 font-medium'
                        }`}
                      >
                        <Link
                          to={item.href}
                          onClick={onClose}
                          className="flex items-center gap-2.5 flex-1 min-w-0"
                        >
                          <Icon
                            className={`h-4 w-4 shrink-0 transition-colors ${
                              active && !hasChildren
                                ? 'text-flush-orange-700'
                                : active
                                ? 'text-white'
                                : 'text-flush-orange-100 group-hover:text-white'
                            }`}
                          />
                          <span className="truncate">{item.title}</span>
                          {item.badgeType && (
                            <NavBadgeItem type={item.badgeType} active={active && !hasChildren} />
                          )}
                        </Link>
                        {hasChildren && (
                          <button
                            type="button"
                            onClick={(e) => toggleExpand(item.id, e)}
                            className="p-1 rounded-md shrink-0 ml-1 transition-colors cursor-pointer hover:bg-muted text-muted-foreground hover:text-foreground"
                            aria-label="Toggle submenu"
                          >
                            <ChevronDown
                              className={`h-4 w-4 transition-transform duration-200 ${
                                isExpanded ? 'rotate-180' : 'rotate-0'
                              }`}
                            />
                          </button>
                        )}
                      </div>

                      {/* Submenu Children */}
                      {hasChildren && isExpanded && (
                        <div className="relative border-l border-border ml-5 pl-2.5 my-1 space-y-1">
                          {item.children?.map((sub) => {
                            const subActive = isSubItemActive(sub);
                            return (
                              <Link
                                key={sub.id}
                                to={sub.href}
                                onClick={onClose}
                                className={`group flex items-center py-1.5 px-2.5 min-h-[36px] rounded-md text-xs transition-all ${
                                  subActive
                                    ? 'bg-secondary text-foreground font-semibold shadow-2xs'
                                    : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60 font-medium'
                                }`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full shrink-0 mr-2.5 transition-all ${
                                    subActive
                                      ? 'bg-foreground ring-2 ring-foreground/20 scale-110'
                                      : 'bg-muted-foreground/40 group-hover:bg-muted-foreground'
                                  }`}
                                />
                                <span className="truncate">{sub.title}</span>
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-border shrink-0 space-y-2">
          {user && (
            <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-secondary/50 border border-border">
              <Avatar className="h-8 w-8 rounded-lg shrink-0">
                <AvatarFallback className="text-xs font-semibold bg-primary text-primary-foreground">
                  {userInitials}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1 truncate">
                <p className="text-xs font-semibold text-foreground truncate">{user.fullName}</p>
                <p className="text-[11px] text-muted-foreground truncate">{user.role}</p>
              </div>
            </div>
          )}
          <Button
            variant="ghost"
            onClick={() => {
              onClose();
              logout();
            }}
            className="w-full text-xs font-semibold text-destructive hover:bg-destructive/10 rounded-lg h-9 flex items-center gap-2 justify-start px-3 cursor-pointer"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Keluar (Sign Out)</span>
          </Button>
        </div>
      </div>
    </>
  );
};
