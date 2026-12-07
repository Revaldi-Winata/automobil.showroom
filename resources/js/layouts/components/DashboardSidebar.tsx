import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Car,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  User,
  LogOut,
  ExternalLink,
} from 'lucide-react';
import { Button } from '../../components/ui/button';
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from '../../components/ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '../../components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '../../components/ui/avatar';
import { Badge } from '../../components/ui/badge';
import { useAuth } from '../../context/AuthContext';
import { NavGroup, NavItem, NavSubItem } from './nav-config';
import { NavBadgeItem } from './NavBadgeItem';

interface DashboardSidebarProps {
  collapsed: boolean;
  onToggleCollapse: (collapsed: boolean) => void;
  groups: NavGroup[];
  expandedItems: Set<string>;
  onToggleExpand: (itemId: string, e?: React.MouseEvent) => void;
  brandSubtitle?: string;
}

export const DashboardSidebar: React.FC<DashboardSidebarProps> = ({
  collapsed,
  onToggleCollapse,
  groups,
  expandedItems,
  onToggleExpand,
  brandSubtitle = 'Management System',
}) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const isItemActive = (item: NavItem) => {
    if (item.href === '/dashboard') return location.pathname === '/dashboard';
    return location.pathname.startsWith(item.href);
  };

  const isSubItemActive = (sub: NavSubItem) => {
    const current = location.pathname + location.search;
    if (current === sub.href || location.pathname === sub.href) return true;
    return location.pathname.startsWith(sub.href);
  };

  const userInitials = (user?.fullName?.slice(0, 2) || 'ST').toUpperCase();

  return (
    <TooltipProvider delayDuration={150}>
      <aside
        className={`sticky top-0 h-screen border-r border-border bg-white text-foreground hidden md:flex print:hidden flex-col justify-between transition-[width] duration-200 ease-out overflow-hidden z-30 shrink-0 ${
          collapsed ? 'w-[70px]' : 'w-64'
        }`}
      >
        <div className="flex-1 flex flex-col min-h-0">
          {/* Header Brand & Toggle */}
          <div
            className={`h-16 flex items-center border-b border-border shrink-0 ${
              collapsed ? 'justify-center px-2' : 'justify-between px-4'
            }`}
          >
            {!collapsed ? (
              <>
                <Link to="/dashboard" className="flex items-center gap-2.5 min-w-0 group">
                  <div className="h-8 w-8 rounded-lg bg-flush-orange-600 flex items-center justify-center text-white font-bold transition-transform duration-150 ease-out group-hover:scale-105 shrink-0">
                    <Car className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex flex-col justify-center">
                    <h2 className="text-sm font-bold tracking-tight text-foreground leading-tight truncate">
                      AutoMobil
                    </h2>
                    <span className="text-[10px] font-medium tracking-wide uppercase text-muted-foreground leading-tight">
                      {brandSubtitle}
                    </span>
                  </div>
                </Link>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onToggleCollapse(true)}
                  className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-stone-100 shrink-0 cursor-pointer"
                  aria-label="Tutup sidebar"
                  title="Tutup sidebar"
                >
                  <PanelLeftClose className="h-4 w-4" />
                </Button>
              </>
            ) : (
              <Tooltip delayDuration={100}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => onToggleCollapse(false)}
                    className="group relative h-8 w-8 rounded-lg bg-flush-orange-600 flex items-center justify-center text-white transition-all hover:bg-flush-orange-700 cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label="Buka Sidebar"
                  >
                    <Car className="h-4 w-4 transition-transform duration-150 group-hover:scale-0 group-hover:opacity-0" />
                    <PanelLeftOpen className="h-4 w-4 absolute transition-transform duration-150 scale-0 opacity-0 group-hover:scale-100 group-hover:opacity-100" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right" sideOffset={12} className="text-xs font-medium">
                  Buka Sidebar
                </TooltipContent>
              </Tooltip>
            )}
          </div>

          {/* Navigation Body */}
          {collapsed ? (
            /* COLLAPSED RAIL MODE (Icon-only, strictly centered with Tooltip) */
            <nav className="flex-1 p-2 space-y-1.5 overflow-y-auto overflow-x-hidden">
              {groups
                .flatMap((g) => g.items)
                .map((item) => {
                  const Icon = item.icon;
                  const active = isItemActive(item);
                  return (
                    <Tooltip key={item.id} delayDuration={100}>
                      <TooltipTrigger asChild>
                        <Link
                          to={item.href}
                          className={`relative h-9 w-9 mx-auto flex items-center justify-center rounded-lg text-xs font-semibold transition-colors duration-150 ease-out ${
                            active
                              ? 'bg-flush-orange-50 text-flush-orange-700'
                              : 'text-stone-600 hover:text-foreground hover:bg-stone-100'
                          }`}
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                          {item.badgeType && (
                            <NavBadgeItem type={item.badgeType} collapsed active={active} />
                          )}
                          <span className="sr-only">{item.title}</span>
                        </Link>
                      </TooltipTrigger>
                      <TooltipContent side="right" sideOffset={12} className="text-xs font-medium z-50">
                        {item.title}
                      </TooltipContent>
                    </Tooltip>
                  );
                })}
            </nav>
          ) : (
            /* EXPANDED TREE MODE (Structured accordion hierarchy) */
            <nav className="flex-1 p-3 space-y-4 overflow-y-auto">
              {groups.map((group) => (
                <div key={group.groupId} className="space-y-1">
                  <div className="px-2.5 pt-2.5 pb-1 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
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
                          className={`group flex items-center justify-between py-1.5 px-2.5 min-h-[36px] rounded-lg text-xs transition-colors duration-150 ease-out cursor-pointer ${
                            active
                              ? !hasChildren
                                ? 'bg-flush-orange-50 text-flush-orange-700 font-semibold'
                                : 'bg-stone-100 text-foreground font-semibold'
                              : 'text-stone-600 hover:text-foreground hover:bg-stone-100 font-medium'
                          }`}
                          onClick={() => {
                            if (hasChildren) {
                              onToggleExpand(item.id);
                            }
                          }}
                        >
                          <Link
                            to={item.href}
                            className="flex items-center gap-2.5 flex-1 min-w-0"
                          >
                            <Icon
                              className={`h-4 w-4 shrink-0 transition-colors ${
                                active && !hasChildren
                                  ? 'text-flush-orange-600'
                                  : active
                                  ? 'text-foreground'
                                  : 'text-stone-500 group-hover:text-foreground'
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
                              onClick={(e) => onToggleExpand(item.id, e)}
                              className="p-1 rounded-md shrink-0 ml-1 transition-colors cursor-pointer hover:bg-muted text-muted-foreground hover:text-foreground"
                              aria-label="Toggle submenu"
                            >
                              <ChevronDown
                                className={`h-3.5 w-3.5 transition-transform duration-200 ${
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
                                  className={`group flex items-center py-1.5 px-2.5 rounded-md text-xs transition-all ${
                                    subActive
                                      ? 'font-semibold text-foreground bg-secondary shadow-2xs'
                                      : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50 font-medium'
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
          )}
        </div>

        {/* User Profile in Sidebar Bottom */}
        <div className="p-2 border-t border-border shrink-0">
          {(() => {
            const roleLabels: Record<string, string> = {
              ADMIN: 'Administrator',
              OWNER: 'Owner / Principal',
              MANAGEMENT: 'Operational Manager',
              SALES_MANAGER: 'Sales Manager',
              SALES: 'Sales Consultant',
              INVENTORY_STAFF: 'Inventory Staff',
              SPARE_PART_STAFF: 'Sparepart Admin',
              PARTS_ADMIN: 'Sparepart Admin',
              FINANCE_STAFF: 'Finance & Cashier',
              FINANCE_ADMIN: 'Finance & Cashier',
              WORKSHOP_STAFF: 'Service Advisor',
              SERVICE_ADVISOR: 'Service Advisor',
              CUSTOMER: 'Pelanggan',
            };
            const roleLabel = (user?.role && roleLabels[user.role]) || 'Pengguna';

            return (
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  {collapsed ? (
                    <Tooltip delayDuration={100}>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          className="h-9 w-9 mx-auto rounded-lg flex items-center justify-center hover:bg-stone-100 transition-colors duration-150 ease-out cursor-pointer"
                          aria-label="Menu Pengguna"
                        >
                          <Avatar className="h-7 w-7 rounded-lg">
                            <AvatarFallback className="text-xs font-semibold bg-flush-orange-600 text-white">
                              {userInitials}
                            </AvatarFallback>
                          </Avatar>
                        </button>
                      </TooltipTrigger>
                      <TooltipContent side="right" sideOffset={12} className="text-xs font-medium z-50">
                        {user?.fullName || 'Profil Pengguna'}
                      </TooltipContent>
                    </Tooltip>
                  ) : (
                    <button
                      type="button"
                      className="w-full flex items-center justify-between p-2 rounded-xl hover:bg-stone-100 transition-colors duration-150 ease-out cursor-pointer text-left group border border-transparent hover:border-border"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar className="h-8 w-8 rounded-lg shrink-0">
                          <AvatarFallback className="text-xs font-semibold bg-flush-orange-600 text-white">
                            {userInitials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 truncate">
                          <p className="text-[13px] font-medium tracking-tight text-foreground truncate leading-tight">
                            {user?.fullName || 'Pengguna'}
                          </p>
                          <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                            {roleLabel}
                          </p>
                        </div>
                      </div>
                      <ChevronDown className="h-3.5 w-3.5 text-muted-foreground group-hover:text-foreground shrink-0 transition-colors" strokeWidth={1.75} />
                    </button>
                  )}
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align={collapsed ? 'start' : 'end'}
                  side={collapsed ? 'right' : 'top'}
                  sideOffset={10}
                  className="w-60 rounded-2xl p-1.5 shadow-lg border border-border bg-card"
                >
                  <DropdownMenuLabel className="p-2.5 space-y-1">
                    <div>
                      <p className="text-[13px] font-semibold tracking-tight text-foreground truncate">
                        {user?.fullName || 'Pengguna'}
                      </p>
                      <p className="text-[11px] text-muted-foreground truncate font-normal">
                        {user?.email}
                      </p>
                    </div>
                    <Badge variant="outline">{roleLabel}</Badge>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="my-1" />
                  <DropdownMenuItem
                    onClick={() => navigate('/dashboard/profile')}
                    className="cursor-pointer text-xs rounded-lg py-2"
                  >
                    <User className="h-4 w-4 mr-2 text-muted-foreground" strokeWidth={1.75} />
                    <span>Profil & Pengaturan Akun</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => navigate('/vehicles')}
                    className="cursor-pointer text-xs rounded-lg py-2"
                  >
                    <ExternalLink className="h-4 w-4 mr-2 text-muted-foreground" strokeWidth={1.75} />
                    <span>Katalog Showroom</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="my-1" />
                  <DropdownMenuItem
                    onClick={logout}
                    className="cursor-pointer text-xs rounded-lg py-2 text-destructive focus:text-destructive focus:bg-destructive/10"
                  >
                    <LogOut className="h-4 w-4 mr-2" strokeWidth={1.75} />
                    <span>Keluar dari Sesi</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            );
          })()}
        </div>
      </aside>
    </TooltipProvider>
  );
};
