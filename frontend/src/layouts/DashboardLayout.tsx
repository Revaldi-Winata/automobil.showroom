import React, { useState, useEffect, useMemo } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Switch } from '../components/ui/switch';
import {
  Car,
  LayoutDashboard,
  Boxes,
  Users,
  Compass,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ShieldCheck,
  ExternalLink,
  TrendingUp,
  Calendar,
  Receipt,
  Settings,
  Menu,
  X,
  Sun,
  Moon,
  Banknote,
  Wrench,
  BarChart3,
  Search,
  Command,
  CornerDownRight,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '../components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import { Avatar, AvatarFallback } from '../components/ui/avatar';
import { UserRole } from '../types/auth';

export interface NavSubItem {
  id: string;
  title: string;
  href: string;
  badge?: string;
  allowedRoles?: UserRole[];
}

export interface NavItem {
  id: string;
  title: string;
  href: string;
  icon: React.ElementType;
  badge?: string;
  badgeVariant?: 'default' | 'outline' | 'secondary' | 'emerald';
  allowedRoles?: UserRole[];
  children?: NavSubItem[];
}

export interface NavGroup {
  groupId: string;
  groupTitle: string;
  allowedRoles?: UserRole[];
  items: NavItem[];
}

export const DashboardLayout: React.FC = () => {
  const { user, role, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState<boolean>(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isCommandOpen, setIsCommandOpen] = useState<boolean>(false);
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

  // Auto-close mobile navigation drawer on route change
  useEffect(() => {
    setMobileDrawerOpen(false);
  }, [location.pathname, location.search]);

  // Master Hierarchical Navigation Structure (7 Kategori Berakar)
  const navGroups: NavGroup[] = useMemo(
    () => [
      {
        groupId: 'overview-intelligence',
        groupTitle: 'Overview & Telemetri',
        items: [
          {
            id: 'dashboard-overview',
            title: 'Dashboard Overview',
            href: '/dashboard',
            icon: LayoutDashboard,
          },
          {
            id: 'executive-reports',
            title: 'Pusat Laporan & KPI',
            href: '/dashboard/reports',
            icon: BarChart3,
            badge: '15 Rute',
            allowedRoles: ['ADMIN', 'MANAGEMENT', 'SALES_MANAGER', 'FINANCE_STAFF'],
            children: [
              {
                id: 'reports-15',
                title: '15 Laporan Operasional',
                href: '/dashboard/reports?tab=reports',
              },
              {
                id: 'reports-kpi',
                title: 'Telemetri Eksekutif & KPI',
                href: '/dashboard/reports?tab=kpi',
              },
              {
                id: 'reports-export',
                title: 'Pusat Ekspor CSV & JSON',
                href: '/dashboard/reports?tab=export',
              },
            ],
          },
        ],
      },
      {
        groupId: 'commercial-sales',
        groupTitle: 'Komersial & Penjualan',
        allowedRoles: ['ADMIN', 'SALES', 'SALES_MANAGER', 'FINANCE_STAFF', 'MANAGEMENT'],
        items: [
          {
            id: 'crm-pipeline',
            title: 'CRM Leads & Pipeline',
            href: '/dashboard/crm',
            icon: TrendingUp,
            badge: 'Prospek',
            allowedRoles: ['ADMIN', 'SALES', 'SALES_MANAGER', 'MANAGEMENT'],
            children: [
              {
                id: 'crm-funnel',
                title: 'Funnel Kanban Pipeline',
                href: '/dashboard/crm',
              },
              {
                id: 'crm-activity',
                title: 'Aktivitas & Log Follow-Up',
                href: '/dashboard/crm?view=activity',
              },
            ],
          },
          {
            id: 'test-drives',
            title: 'Jadwal Test Drive',
            href: '/dashboard/test-drives',
            icon: Calendar,
            allowedRoles: ['ADMIN', 'SALES', 'SALES_MANAGER', 'MANAGEMENT'],
            children: [
              {
                id: 'td-all',
                title: 'Daftar Antrian Uji Kendara',
                href: '/dashboard/test-drives',
              },
              {
                id: 'td-confirmed',
                title: 'Verifikasi SIM A & Selesai',
                href: '/dashboard/test-drives?status=CONFIRMED',
              },
            ],
          },
          {
            id: 'sales-bookings',
            title: 'Penjualan & SPK Showroom',
            href: '/dashboard/sales',
            icon: Receipt,
            badge: 'ACID',
            allowedRoles: ['ADMIN', 'SALES', 'SALES_MANAGER', 'FINANCE_STAFF', 'MANAGEMENT'],
            children: [
              {
                id: 'sales-quotations',
                title: 'Penawaran Harga (Quotations)',
                href: '/dashboard/sales?tab=quotations',
              },
              {
                id: 'sales-bookings-sub',
                title: 'Booking Unit (Reservasi)',
                href: '/dashboard/sales?tab=bookings',
              },
              {
                id: 'sales-orders-sub',
                title: 'Surat Pesanan Kendaraan (SPK)',
                href: '/dashboard/sales?tab=orders',
              },
            ],
          },
        ],
      },
      {
        groupId: 'inventory-fleet',
        groupTitle: 'Inventaris & Showroom',
        items: [
          {
            id: 'inventory-units',
            title: 'Inventaris Showroom',
            href: '/dashboard/inventory',
            icon: Boxes,
            allowedRoles: ['ADMIN', 'INVENTORY_STAFF', 'SALES', 'SALES_MANAGER', 'MANAGEMENT'],
            children: [
              {
                id: 'inv-fleet',
                title: 'Daftar Armada Showroom',
                href: '/dashboard/inventory',
              },
              {
                id: 'inv-add',
                title: 'Tambah Unit Mobil Baru',
                href: '/dashboard/inventory?action=add',
                allowedRoles: ['ADMIN', 'INVENTORY_STAFF'],
              },
            ],
          },
          {
            id: 'public-catalog',
            title: 'Katalog Showroom Publik',
            href: '/vehicles',
            icon: Compass,
            badge: 'Web',
          },
        ],
      },
      {
        groupId: 'finance-settlement',
        groupTitle: 'Keuangan & Kasir Dealer',
        allowedRoles: ['ADMIN', 'FINANCE_STAFF', 'SALES_MANAGER', 'MANAGEMENT'],
        items: [
          {
            id: 'finance-mgmt',
            title: 'Manajemen Finansial',
            href: '/dashboard/finance',
            icon: Banknote,
            badge: 'Kasir',
            allowedRoles: ['ADMIN', 'FINANCE_STAFF', 'SALES_MANAGER', 'MANAGEMENT'],
            children: [
              {
                id: 'fin-payments',
                title: 'Verifikasi Pembayaran & Invoice',
                href: '/dashboard/finance?tab=payments',
              },
              {
                id: 'fin-leasing',
                title: 'Pembiayaan Kredit & Leasing',
                href: '/dashboard/finance?tab=financing',
              },
              {
                id: 'fin-trade-in',
                title: 'Valuasi Tukar Tambah (Trade-In)',
                href: '/dashboard/finance?tab=tradeIn',
              },
            ],
          },
        ],
      },
      {
        groupId: 'service-workshop',
        groupTitle: 'Bengkel & Suku Cadang',
        allowedRoles: ['ADMIN', 'WORKSHOP_STAFF', 'MANAGEMENT'],
        items: [
          {
            id: 'workshop-mgmt',
            title: 'Bengkel & Servis (Workshop)',
            href: '/dashboard/workshop',
            icon: Wrench,
            badge: 'SPK',
            allowedRoles: ['ADMIN', 'WORKSHOP_STAFF', 'MANAGEMENT'],
            children: [
              {
                id: 'ws-orders',
                title: 'Surat Perintah Kerja (SPK Servis)',
                href: '/dashboard/workshop?tab=workOrders',
              },
              {
                id: 'ws-parts',
                title: 'Inventaris Suku Cadang',
                href: '/dashboard/workshop?tab=spareParts',
              },
              {
                id: 'ws-alerts',
                title: 'Peringatan Stok Kritis (Safety Stock)',
                href: '/dashboard/workshop?tab=spareParts&filter=low_stock',
              },
            ],
          },
        ],
      },
      {
        groupId: 'after-sales',
        groupTitle: 'Purna Jual & Penyerahan',
        allowedRoles: ['ADMIN', 'SALES', 'SALES_MANAGER', 'INVENTORY_STAFF', 'MANAGEMENT'],
        items: [
          {
            id: 'after-sales-mgmt',
            title: 'Purna Jual & BASTK',
            href: '/dashboard/after-sales',
            icon: ShieldCheck,
            badge: '10-Titik',
            allowedRoles: ['ADMIN', 'SALES', 'SALES_MANAGER', 'INVENTORY_STAFF', 'MANAGEMENT'],
            children: [
              {
                id: 'as-handovers',
                title: 'Serah Terima BASTK 10-Titik',
                href: '/dashboard/after-sales?tab=handovers',
              },
              {
                id: 'as-warranties',
                title: 'Sertifikat Garansi 3 Tahun',
                href: '/dashboard/after-sales?tab=warranties',
              },
              {
                id: 'as-reminders',
                title: 'Jadwal Pengingat Servis',
                href: '/dashboard/after-sales?tab=reminders',
              },
            ],
          },
        ],
      },
      {
        groupId: 'administration',
        groupTitle: 'Sistem & Pengaturan',
        items: [
          {
            id: 'users-management',
            title: 'Manajemen Staf & Akses',
            href: '/dashboard/users',
            icon: Users,
            allowedRoles: ['ADMIN'],
          },
          {
            id: 'settings',
            title: 'Pengaturan & Preferensi',
            href: '/dashboard/settings',
            icon: Settings,
          },
        ],
      },
    ],
    []
  );

  // Filter groups dan item berdasarkan role pengguna saat ini
  const visibleGroups = useMemo(() => {
    return navGroups
      .map((group) => {
        if (group.allowedRoles && role && !group.allowedRoles.includes(role)) {
          return null;
        }

        const visibleItems = group.items.filter((item) => {
          if (!item.allowedRoles) return true;
          return role ? item.allowedRoles.includes(role) : false;
        });

        if (visibleItems.length === 0) return null;

        return {
          ...group,
          items: visibleItems,
        };
      })
      .filter((g): g is NavGroup => g !== null);
  }, [navGroups, role]);

  // Expand parent item otomatis jika route saat ini cocok dengan child
  useEffect(() => {
    const currentFullUrl = location.pathname + location.search;
    visibleGroups.forEach((g) => {
      g.items.forEach((item) => {
        if (item.children) {
          const matchChild = item.children.some(
            (c) => c.href === currentFullUrl || (c.href.includes('?') && location.pathname === c.href.split('?')[0])
          );
          if (matchChild || location.pathname === item.href) {
            setExpandedItems((prev) => new Set([...prev, item.id]));
          }
        }
      });
    });
  }, [location.pathname, location.search, visibleGroups]);

  // Global Keyboard Shortcut: Ctrl+K / Cmd+K to open Quick Command Navigator
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const toggleExpand = (itemId: string, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
    }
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

  // Helper untuk mengecek apakah suatu item atau child aktif
  const isItemActive = (item: NavItem) => {
    if (item.href === '/dashboard' && location.pathname === '/dashboard') return true;
    if (item.href !== '/dashboard' && location.pathname.startsWith(item.href)) return true;
    return false;
  };

  const isSubItemActive = (sub: NavSubItem) => {
    const current = location.pathname + location.search;
    return current === sub.href;
  };

  // Filter items berdasarkan pencarian
  const filteredGroups: NavGroup[] = useMemo(() => {
    if (!searchQuery.trim()) return visibleGroups;
    const query = searchQuery.toLowerCase().trim();
    const results: NavGroup[] = [];

    for (const g of visibleGroups) {
      const matchingItems: NavItem[] = [];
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
        results.push({
          ...g,
          items: matchingItems,
        });
      }
    }
    return results;
  }, [visibleGroups, searchQuery]);

  // Auto-expand all when user is searching
  useEffect(() => {
    if (searchQuery.trim()) {
      const allIds = new Set<string>();
      filteredGroups.forEach((g) => g.items.forEach((it) => allIds.add(it.id)));
      setExpandedItems(allIds);
    }
  }, [searchQuery, filteredGroups]);

  // Resolusi Breadcrumb Hierarkis Lengkap
  const breadcrumbInfo = useMemo(() => {
    const currentFull = location.pathname + location.search;
    for (const group of navGroups) {
      for (const item of group.items) {
        if (item.children) {
          for (const sub of item.children) {
            if (sub.href === currentFull) {
              return {
                group: group.groupTitle,
                parent: item.title,
                sub: sub.title,
              };
            }
          }
        }
        if (location.pathname === item.href) {
          return {
            group: group.groupTitle,
            parent: item.title,
            sub: null,
          };
        }
      }
    }
    return {
      group: 'Utama',
      parent: 'Dashboard Overview',
      sub: null,
    };
  }, [location.pathname, location.search, navGroups]);

  return (
    <div className="min-h-screen bg-background text-foreground flex transition-colors selection:bg-zinc-800 selection:text-[#FAFAFA]">
      {/* Mobile Drawer Overlay Backdrop (<768px) */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm md:hidden animate-in fade-in-0 duration-200"
          onClick={() => setMobileDrawerOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile Off-Canvas Navigation Drawer (<768px) */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-80 bg-card border-r shadow-2xl flex flex-col justify-between transition-transform duration-300 ease-in-out md:hidden ${
          mobileDrawerOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Mobile Navigation Drawer"
      >
        <div className="flex-1 flex flex-col min-h-0">
          {/* Mobile Drawer Header */}
          <div className="h-16 px-4 flex items-center justify-between border-b shrink-0">
            <Link
              to="/dashboard"
              className="flex items-center gap-3"
              onClick={() => setMobileDrawerOpen(false)}
            >
              <div className="h-9 w-9 rounded-[12px] bg-primary flex items-center justify-center text-primary-foreground font-bold shadow">
                <Car className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold tracking-tight">AutoMobil IMS</h2>
                <p className="text-[10px] text-muted-foreground font-mono">Dealership OS &bull; SCBD</p>
              </div>
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setMobileDrawerOpen(false)}
              className="h-10 w-10 min-h-[44px] min-w-[44px] p-0 rounded-[10px] text-muted-foreground hover:text-foreground flex items-center justify-center"
              aria-label="Close navigation drawer"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>

          {/* In-Drawer Quick Search */}
          <div className="p-3 border-b border-border/60 shrink-0">
            <div className="relative flex items-center">
              <Search className="h-3.5 w-3.5 absolute left-3 text-muted-foreground" />
              <input
                type="text"
                placeholder="Cari menu & submenu..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-7 py-2 bg-muted/40 border border-border/80 rounded-[10px] text-xs font-medium placeholder:text-muted-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          {/* Mobile Navigation Tree with Root/Branch Submenus */}
          <nav className="flex-1 p-3 space-y-4 overflow-y-auto">
            {filteredGroups.map((group) => (
              <div key={group.groupId} className="space-y-1">
                <div className="px-2 py-1 text-[10px] font-mono font-bold tracking-wider text-muted-foreground/80 uppercase">
                  {group.groupTitle}
                </div>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isItemActive(item);
                  const hasChildren = item.children && item.children.length > 0;
                  const isExpanded = expandedItems.has(item.id);

                  return (
                    <div key={item.id} className="space-y-1">
                      <div
                        className={`group flex items-center justify-between py-2.5 px-3 min-h-[44px] rounded-[12px] text-xs font-semibold transition-all ${
                          active
                            ? 'bg-zinc-800 text-zinc-100 dark:bg-zinc-800 dark:text-zinc-100 border border-zinc-700/60 shadow-xs'
                            : 'text-muted-foreground hover:text-foreground hover:bg-muted/70'
                        }`}
                      >
                        <Link
                          to={item.href}
                          onClick={() => setMobileDrawerOpen(false)}
                          className="flex items-center gap-3 flex-1 min-w-0"
                        >
                          <Icon className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-foreground" />
                          <span className="truncate">{item.title}</span>
                          {item.badge && (
                            <span className="px-1.5 py-0.2 rounded-[6px] text-[9px] font-mono font-bold bg-muted text-muted-foreground border border-border">
                              {item.badge}
                            </span>
                          )}
                        </Link>
                        {hasChildren && (
                          <button
                            type="button"
                            onClick={(e) => toggleExpand(item.id, e)}
                            className="p-1 rounded-[6px] hover:bg-muted text-muted-foreground hover:text-foreground shrink-0 ml-1"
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

                      {/* Nested Branch Submenu Tree */}
                      {hasChildren && isExpanded && (
                        <div className="border-l-2 border-border/60 ml-5 pl-2.5 my-1 space-y-1">
                          {item.children?.map((sub) => {
                            const subActive = isSubItemActive(sub);
                            return (
                              <Link
                                key={sub.id}
                                to={sub.href}
                                onClick={() => setMobileDrawerOpen(false)}
                                className={`flex items-center gap-2 py-2 px-2.5 min-h-[38px] rounded-[10px] text-[11px] font-medium transition-all ${
                                  subActive
                                    ? 'bg-primary text-primary-foreground font-bold shadow-xs'
                                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                                }`}
                              >
                                <CornerDownRight className="h-3 w-3 shrink-0 opacity-60" />
                                <span className="truncate">{sub.title}</span>
                                {sub.badge && (
                                  <span className="ml-auto text-[9px] font-mono px-1 rounded bg-muted">
                                    {sub.badge}
                                  </span>
                                )}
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

        {/* Mobile Drawer Footer */}
        <div className="p-3 border-t shrink-0 space-y-2">
          <div className="px-3 py-2 items-center justify-between text-[11px] text-muted-foreground font-mono flex bg-muted/30 rounded-[10px] border border-border/40">
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
              Sistem Operasional
            </span>
            <span className="text-[10px] text-emerald-500 font-bold">ONLINE</span>
          </div>
          <Button
            variant="ghost"
            onClick={() => {
              setMobileDrawerOpen(false);
              logout();
            }}
            className="w-full text-xs font-semibold text-destructive hover:bg-destructive/10 rounded-[10px] min-h-[44px] flex items-center gap-2 justify-start px-3"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Keluar (Sign Out)</span>
          </Button>
        </div>
      </div>

      {/* Desktop & Tablet Hierarchical Sidebar Cockpit (>= 768px) */}
      <aside
        className={`sticky top-0 h-screen border-r bg-card/70 backdrop-blur-md hidden md:flex flex-col justify-between transition-all duration-300 z-30 shrink-0 ${
          collapsed ? 'w-[76px]' : 'w-72'
        }`}
      >
        <div className="flex-1 flex flex-col min-h-0">
          {/* Sidebar Header Brand */}
          <div className="h-16 px-4 flex items-center justify-between border-b shrink-0">
            {!collapsed ? (
              <Link to="/dashboard" className="flex items-center gap-3 group">
                <div className="h-9 w-9 rounded-[12px] bg-primary flex items-center justify-center text-primary-foreground font-bold shadow transition-transform group-hover:scale-105">
                  <Car className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold tracking-tight">AutoMobil IMS</h2>
                  <p className="text-[10px] text-muted-foreground font-mono">Dealership OS v2.0</p>
                </div>
              </Link>
            ) : (
              <div className="mx-auto">
                <div className="h-9 w-9 rounded-[12px] bg-primary flex items-center justify-center text-primary-foreground font-bold shadow">
                  <Car className="h-5 w-5" />
                </div>
              </div>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCollapsed(!collapsed)}
              className="h-8 w-8 min-h-[32px] p-0 rounded-[8px] text-muted-foreground hover:text-foreground hidden md:flex items-center justify-center"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </Button>
          </div>

          {/* Quick Filter Search Bar (Hanya tampil saat expanded) */}
          {!collapsed && (
            <div className="p-3 border-b border-border/60 shrink-0">
              <div className="relative flex items-center">
                <Search className="h-3.5 w-3.5 absolute left-3 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Cari menu & submenu... (Ctrl+K)"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-7 py-2 bg-muted/40 border border-border/80 rounded-[12px] text-xs font-medium placeholder:text-muted-foreground/70 focus:outline-hidden focus:ring-1 focus:ring-primary"
                />
                {searchQuery ? (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-3 w-3" />
                  </button>
                ) : (
                  <kbd className="absolute right-2 px-1.5 py-0.5 rounded-[4px] bg-muted border border-border text-[9px] font-mono text-muted-foreground hidden lg:inline">
                    ⌘K
                  </kbd>
                )}
              </div>
            </div>
          )}

          {/* Categorized Multi-Level Navigation Scrollable Container */}
          <nav className="flex-1 p-3 space-y-4 overflow-y-auto">
            {filteredGroups.length === 0 ? (
              <div className="p-4 text-center text-xs text-muted-foreground">
                Tidak ada menu yang sesuai &ldquo;{searchQuery}&rdquo;.
              </div>
            ) : (
              filteredGroups.map((group) => (
                <div key={group.groupId} className="space-y-1">
                  {!collapsed && (
                    <div className="px-2 py-1 text-[10px] font-mono font-bold tracking-wider text-muted-foreground/80 uppercase">
                      {group.groupTitle}
                    </div>
                  )}

                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = isItemActive(item);
                    const hasChildren = item.children && item.children.length > 0;
                    const isExpanded = expandedItems.has(item.id);

                    // COLLAPSED RAIL MODE (Dropdown / Popover flyout on hover/click)
                    if (collapsed) {
                      if (hasChildren) {
                        return (
                          <DropdownMenu key={item.id}>
                            <DropdownMenuTrigger asChild>
                              <button
                                className={`w-full flex items-center justify-center py-2.5 min-h-[44px] rounded-[12px] text-xs font-semibold transition-all ${
                                  active
                                    ? 'bg-zinc-800 text-zinc-100 dark:bg-zinc-800 dark:text-zinc-100 border border-zinc-700/60 shadow-xs'
                                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/70'
                                }`}
                                title={item.title}
                              >
                                <Icon className="h-4 w-4 shrink-0" />
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent side="right" align="start" className="w-56 rounded-[14px] p-2">
                              <DropdownMenuLabel className="px-2 py-1 text-xs font-bold text-foreground flex items-center justify-between">
                                <span>{item.title}</span>
                                {item.badge && (
                                  <Badge variant="outline" className="text-[9px] font-mono px-1.5 py-0">
                                    {item.badge}
                                  </Badge>
                                )}
                              </DropdownMenuLabel>
                              <DropdownMenuSeparator className="my-1" />
                              {item.children?.map((sub) => (
                                <DropdownMenuItem
                                  key={sub.id}
                                  onClick={() => navigate(sub.href)}
                                  className={`rounded-[8px] text-xs cursor-pointer py-2 ${
                                    isSubItemActive(sub) ? 'bg-primary/10 text-primary font-bold' : ''
                                  }`}
                                >
                                  <CornerDownRight className="h-3 w-3 mr-2 text-muted-foreground" />
                                  <span>{sub.title}</span>
                                </DropdownMenuItem>
                              ))}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        );
                      }

                      return (
                        <Link
                          key={item.id}
                          to={item.href}
                          className={`flex items-center justify-center py-2.5 min-h-[44px] rounded-[12px] text-xs font-semibold transition-all ${
                            active
                              ? 'bg-zinc-800 text-zinc-100 dark:bg-zinc-800 dark:text-zinc-100 border border-zinc-700/60 shadow-xs'
                              : 'text-muted-foreground hover:text-foreground hover:bg-muted/70'
                          }`}
                          title={item.title}
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                        </Link>
                      );
                    }

                    // EXPANDED TREE MODE (Multi-Level Accordion Submenus)
                    return (
                      <div key={item.id} className="space-y-0.5">
                        <div
                          className={`group flex items-center justify-between py-2 px-2.5 min-h-[42px] rounded-[12px] text-xs font-semibold transition-all cursor-pointer ${
                            active
                              ? 'bg-zinc-800 text-zinc-100 dark:bg-zinc-800 dark:text-zinc-100 border border-zinc-700/60 shadow-xs'
                              : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                          }`}
                          onClick={() => {
                            if (hasChildren) {
                              toggleExpand(item.id);
                            }
                          }}
                        >
                          <Link
                            to={item.href}
                            onClick={() => {
                              if (hasChildren) {
                                // Biarkan navigasi jalan sekaligus expand
                                setExpandedItems((prev) => new Set([...prev, item.id]));
                              }
                            }}
                            className="flex items-center gap-2.5 flex-1 min-w-0"
                          >
                            <Icon className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-foreground" />
                            <span className="truncate">{item.title}</span>
                            {item.badge && (
                              <span className="px-1.5 py-0.2 rounded-[6px] text-[9px] font-mono font-bold bg-muted text-muted-foreground border border-border">
                                {item.badge}
                              </span>
                            )}
                          </Link>

                          {hasChildren && (
                            <button
                              type="button"
                              onClick={(e) => toggleExpand(item.id, e)}
                              className="p-1 rounded-[6px] hover:bg-muted text-muted-foreground hover:text-foreground shrink-0 ml-1"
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

                        {/* Root & Branch Submenu Hierarchy */}
                        {hasChildren && isExpanded && (
                          <div className="border-l-2 border-border/70 ml-5 pl-2.5 my-1 space-y-1">
                            {item.children?.map((sub) => {
                              const subActive = isSubItemActive(sub);
                              return (
                                <Link
                                  key={sub.id}
                                  to={sub.href}
                                  className={`flex items-center gap-2 py-1.5 px-2.5 min-h-[36px] rounded-[8px] text-[11px] font-medium transition-all ${
                                    subActive
                                      ? 'bg-primary text-primary-foreground font-bold shadow-xs'
                                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                                  }`}
                                >
                                  <CornerDownRight className="h-3 w-3 shrink-0 opacity-60" />
                                  <span className="truncate">{sub.title}</span>
                                  {sub.badge && (
                                    <span className="ml-auto text-[9px] font-mono px-1 rounded bg-muted">
                                      {sub.badge}
                                    </span>
                                  )}
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))
            )}
          </nav>
        </div>

        {/* Sidebar Footer Controls */}
        <div className="p-3 border-t shrink-0 space-y-2">
          {!collapsed && (
            <div className="px-3 py-2 items-center justify-between text-[11px] text-muted-foreground font-mono flex bg-muted/30 rounded-[12px] border border-border/40">
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
                SCBD Showroom OS
              </span>
              <span className="text-[10px] text-emerald-500 font-bold">ONLINE</span>
            </div>
          )}
          <Button
            variant="ghost"
            onClick={logout}
            className={`w-full text-xs font-semibold text-destructive hover:bg-destructive/10 rounded-[12px] min-h-[44px] flex items-center gap-2 ${
              collapsed ? 'justify-center px-0' : 'justify-start px-3'
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Keluar (Sign Out)</span>}
          </Button>
        </div>
      </aside>

      {/* Main App Content View */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar Header */}
        <header className="sticky top-0 z-20 h-16 border-b bg-background/85 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            {/* Mobile Hamburger Drawer Trigger (<768px) */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setMobileDrawerOpen(true)}
              className="md:hidden h-10 w-10 min-h-[44px] min-w-[44px] p-0 rounded-[10px] text-muted-foreground hover:text-foreground flex items-center justify-center shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </Button>

            {/* Hierarchical Contextual Breadcrumbs */}
            <div className="flex flex-col min-w-0">
              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
                <Link to="/dashboard" className="hover:text-foreground transition-colors truncate">
                  Dashboard
                </Link>
                {breadcrumbInfo.group && breadcrumbInfo.group !== 'Overview & Telemetri' && (
                  <>
                    <ChevronRight className="h-3 w-3 text-muted-foreground/50 shrink-0" />
                    <span className="text-muted-foreground/80 truncate hidden sm:inline">
                      {breadcrumbInfo.group}
                    </span>
                  </>
                )}
                {breadcrumbInfo.parent && location.pathname !== '/dashboard' && (
                  <>
                    <ChevronRight className="h-3 w-3 text-muted-foreground/50 shrink-0" />
                    <span
                      className={`truncate ${
                        breadcrumbInfo.sub ? 'text-muted-foreground' : 'text-foreground font-semibold'
                      }`}
                    >
                      {breadcrumbInfo.parent}
                    </span>
                  </>
                )}
                {breadcrumbInfo.sub && (
                  <>
                    <ChevronRight className="h-3 w-3 text-muted-foreground/50 shrink-0" />
                    <span className="text-foreground font-bold truncate">
                      {breadcrumbInfo.sub}
                    </span>
                  </>
                )}
              </nav>

              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-extrabold tracking-tight truncate hidden sm:block">
                  {breadcrumbInfo.sub || breadcrumbInfo.parent}
                </h1>
                {role && (
                  <Badge variant="secondary" className="font-mono text-[10px] px-2 py-0.5 hidden md:inline-flex shrink-0">
                    <ShieldCheck className="h-3 w-3 mr-1 text-emerald-500 inline" />
                    {role}
                  </Badge>
                )}
              </div>
            </div>
          </div>

          {/* Right Header Controls: Quick Navigator, Showroom Beacon, Profile */}
          <div className="flex items-center gap-2.5 shrink-0">
            {/* Quick Command Finder Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsCommandOpen(true)}
              className="h-9 px-3 rounded-[12px] text-xs font-medium text-muted-foreground hover:text-foreground hidden sm:flex items-center gap-2 border-border/80"
            >
              <Command className="h-3.5 w-3.5" />
              <span>Cari fitur / modul</span>
              <kbd className="px-1.5 py-0.5 rounded-[4px] bg-muted border text-[9px] font-mono">⌘K</kbd>
            </Button>

            {/* Quick link to Showroom */}
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="h-9 px-2.5 rounded-[12px] text-xs font-semibold text-muted-foreground hover:text-foreground hidden lg:flex items-center gap-1.5"
            >
              <Link to="/vehicles">
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Web Showroom</span>
              </Link>
            </Button>

            {/* User Profile Dropdown with Embedded Theme Switcher */}
            {user && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="h-10 min-h-[44px] px-2.5 sm:px-3 rounded-[12px] flex items-center gap-2 border border-border/40 hover:bg-muted/60 transition-colors"
                  >
                    <Avatar className="h-7 w-7 rounded-[8px]">
                      <AvatarFallback className="text-[10px] font-bold bg-primary/10 text-primary">
                        {user.fullName.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-xs font-semibold hidden md:inline truncate max-w-[130px]">
                      {user.fullName}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 text-muted-foreground hidden md:inline" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64 rounded-[16px] p-2">
                  <DropdownMenuLabel className="p-2">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9 rounded-[10px]">
                        <AvatarFallback className="text-xs font-bold bg-primary/15 text-primary">
                          {user.fullName.slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="overflow-hidden">
                        <p className="font-bold text-xs truncate">{user.fullName}</p>
                        <p className="text-[10px] text-muted-foreground font-mono truncate">{user.email}</p>
                        <Badge variant="outline" className="mt-1 font-mono text-[9px] px-1.5 py-0">
                          {user.role}
                        </Badge>
                      </div>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="my-1.5" />

                  {/* Embedded Theme Switcher inside User Profile Menu */}
                  <div className="px-3 py-2 flex items-center justify-between min-h-[40px] rounded-[10px] bg-muted/40 border border-border/40 my-1">
                    <span className="text-xs font-semibold flex items-center gap-2">
                      {theme === 'dark' ? (
                        <>
                          <Moon className="h-4 w-4 text-zinc-300" />
                          <span>Dark Mode</span>
                        </>
                      ) : (
                        <>
                          <Sun className="h-4 w-4 text-amber-500" />
                          <span>Light Mode</span>
                        </>
                      )}
                    </span>
                    <Switch
                      checked={theme === 'dark'}
                      onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')}
                      aria-label="Toggle Dark and Light Mode"
                    />
                  </div>

                  <DropdownMenuSeparator className="my-1.5" />
                  <DropdownMenuItem
                    onClick={() => navigate('/dashboard/settings')}
                    className="rounded-[8px] text-xs cursor-pointer py-2.5 min-h-[40px]"
                  >
                    <Settings className="h-4 w-4 mr-2 text-muted-foreground" />
                    <span>Settings & Preferences</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => navigate('/vehicles')}
                    className="rounded-[8px] text-xs cursor-pointer py-2.5 min-h-[40px]"
                  >
                    <ExternalLink className="h-4 w-4 mr-2 text-muted-foreground" />
                    <span>Lihat Web Publik (Showroom)</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="my-1.5" />
                  <DropdownMenuItem
                    onClick={logout}
                    className="rounded-[8px] text-xs cursor-pointer py-2.5 min-h-[40px] text-destructive focus:text-destructive focus:bg-destructive/10"
                  >
                    <LogOut className="h-4 w-4 mr-2" />
                    <span>Keluar (Sign Out)</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </header>

        {/* Dashboard Main Workspace */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Global Command Palette Dialog (Cmd + K / Ctrl + K) */}
      <Dialog open={isCommandOpen} onOpenChange={setIsCommandOpen}>
        <DialogContent className="max-w-xl rounded-[24px] p-0 overflow-hidden border border-border bg-card shadow-2xl">
          <DialogHeader className="p-4 border-b border-border/80">
            <DialogTitle className="sr-only">Navigasi Cepat & Modul</DialogTitle>
            <div className="flex items-center gap-3">
              <Search className="h-5 w-5 text-muted-foreground" />
              <input
                type="text"
                placeholder="Ketik nama menu, submenu, atau aksi..."
                className="w-full bg-transparent text-sm font-medium focus:outline-hidden text-foreground placeholder:text-muted-foreground"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoFocus
              />
              <kbd className="px-2 py-0.5 rounded bg-muted border text-[10px] font-mono text-muted-foreground">
                ESC
              </kbd>
            </div>
          </DialogHeader>

          <div className="max-h-96 overflow-y-auto p-3 space-y-4">
            {filteredGroups.map((g) => (
              <div key={g.groupId} className="space-y-1">
                <p className="px-3 text-[10px] font-mono font-bold tracking-wider uppercase text-muted-foreground">
                  {g.groupTitle}
                </p>
                {g.items.map((it) => (
                  <div key={it.id} className="space-y-1">
                    <button
                      onClick={() => {
                        navigate(it.href);
                        setIsCommandOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 rounded-[10px] text-xs font-semibold hover:bg-muted flex items-center justify-between group transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <it.icon className="h-4 w-4 text-muted-foreground group-hover:text-foreground" />
                        <span>{it.title}</span>
                      </div>
                      {it.badge && (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted border">
                          {it.badge}
                        </span>
                      )}
                    </button>
                    {it.children?.map((sub) => (
                      <button
                        key={sub.id}
                        onClick={() => {
                          navigate(sub.href);
                          setIsCommandOpen(false);
                        }}
                        className="w-full text-left pl-8 pr-3 py-1.5 rounded-[8px] text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-2">
                          <CornerDownRight className="h-3 w-3 opacity-60" />
                          <span>{sub.title}</span>
                        </div>
                        <span className="text-[10px] font-mono text-muted-foreground/60">{sub.href}</span>
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            ))}
          </div>

          <div className="p-3 border-t bg-muted/20 flex items-center justify-between text-[11px] text-muted-foreground font-mono">
            <span>Navigasi cepat AutoMobil IMS Dealership OS</span>
            <span>Gunakan panah & ENTER untuk memilih</span>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DashboardLayout;
