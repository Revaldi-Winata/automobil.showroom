import React, { useState, useEffect, useMemo } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { Button } from '../components/ui/button';
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from '../components/ui/tooltip';
import {
  Car,
  LayoutDashboard,
  Boxes,
  Users,
  LogOut,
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
  Banknote,
  Wrench,
  BarChart3,
  Search,
  CornerDownRight,
  PanelLeftClose,
  PanelLeftOpen,
  Bell,
  MessageSquare,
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
  badgeVariant?: 'default' | 'outline' | 'secondary' | 'emerald' | 'destructive';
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
  const { notifications, unreadCount, markAllAsRead, markAsRead } = useNotifications();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState<boolean>(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isCommandOpen, setIsCommandOpen] = useState<boolean>(false);
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

  // 5 Notifikasi terbaru untuk dropdown topbar
  const latestNotifications = useMemo(() => notifications.slice(0, 5), [notifications]);

  // Formatter tanggal lokal operasional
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

  // Auto-close mobile navigation drawer on route change
  useEffect(() => {
    setMobileDrawerOpen(false);
  }, [location.pathname, location.search]);

  // Pastikan dashboard selalu dalam mode terang (Clean Studio Slate v5.0 Light)
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark');
    return () => {
      const savedTheme = localStorage.getItem('automobil-theme');
      if (savedTheme === 'dark') {
        root.classList.add('dark');
      }
    };
  }, []);

  // Master Hierarchical Navigation Structure (7 Kategori Berakar)
  const navGroups: NavGroup[] = useMemo(
    () => [
      {
        groupId: 'overview-intelligence',
        groupTitle: 'Overview & Telemetri',
        items: [
          {
            id: 'dashboard',
            title: 'Dashboard',
            href: '/dashboard',
            icon: LayoutDashboard,
          },
          {
            id: 'messages',
            title: 'Pesan',
            href: '/dashboard/messages',
            icon: MessageSquare,
            badge: unreadCount > 0 ? String(unreadCount) : undefined,
            badgeVariant: 'destructive',
          },
          {
            id: 'executive-reports',
            title: 'Pusat Laporan & KPI',
            href: '/dashboard/reports',
            icon: BarChart3,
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
            title: 'Prospek & CRM',
            href: '/dashboard/crm',
            icon: TrendingUp,
            allowedRoles: ['ADMIN', 'SALES', 'SALES_MANAGER', 'MANAGEMENT'],
            children: [
              {
                id: 'crm-funnel',
                title: '1. Pipeline Prospek',
                href: '/dashboard/crm?tab=pipeline',
              },
              {
                id: 'crm-inquiries',
                title: '2. Pesan Masuk Digital',
                href: '/dashboard/crm?tab=inquiries',
              },
              {
                id: 'crm-customers',
                title: '3. Data Pelanggan 360°',
                href: '/dashboard/crm?tab=customers',
              },
              {
                id: 'crm-activities',
                title: '4. Jadwal Kontak',
                href: '/dashboard/crm?tab=activities',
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
            href: '/dashboard/inventory/stock',
            icon: Boxes,
            allowedRoles: ['ADMIN', 'INVENTORY_STAFF', 'SALES', 'SALES_MANAGER', 'MANAGEMENT'],
            children: [
              {
                id: 'inv-stock',
                title: 'Stok Mobil',
                href: '/dashboard/inventory/stock',
              },
              {
                id: 'inv-procurement',
                title: 'Pengadaan Unit',
                href: '/dashboard/inventory/procurement',
                allowedRoles: ['ADMIN', 'INVENTORY_STAFF', 'WORKSHOP_STAFF', 'MANAGEMENT'],
              },
              {
                id: 'inv-inspections',
                title: 'Inspeksi Fisik',
                href: '/dashboard/inventory/inspections',
                allowedRoles: ['ADMIN', 'INVENTORY_STAFF', 'WORKSHOP_STAFF', 'MANAGEMENT'],
              },
              {
                id: 'inv-approvals',
                title: 'Persetujuan Masuk',
                href: '/dashboard/inventory/approvals',
                allowedRoles: ['ADMIN', 'MANAGEMENT'],
              },
              {
                id: 'inv-master',
                title: 'Master Mobil',
                href: '/dashboard/inventory/master-data',
                allowedRoles: ['ADMIN', 'INVENTORY_STAFF', 'MANAGEMENT'],
              },
            ],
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
    [unreadCount]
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
      parent: 'Dashboard',
      sub: null,
    };
  }, [location.pathname, location.search, navGroups]);

  return (
    <div className="min-h-screen bg-background text-foreground flex transition-colors">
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
                <h2 className="text-sm font-bold tracking-tight">AutoMobil</h2>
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
                        className={`group flex items-center justify-between py-2.5 px-3 min-h-[44px] rounded-[12px] text-xs transition-all ${
                          active
                            ? !hasChildren
                              ? 'bg-zinc-900 text-white font-semibold shadow-xs'
                              : 'bg-zinc-100 text-zinc-950 font-bold border-l-3 border-zinc-900 shadow-2xs'
                            : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100/70 font-medium'
                        }`}
                      >
                        <Link
                          to={item.href}
                          onClick={() => setMobileDrawerOpen(false)}
                          className="flex items-center gap-3 flex-1 min-w-0"
                        >
                          <Icon className={`h-4 w-4 shrink-0 transition-colors ${active && !hasChildren ? 'text-white' : active ? 'text-zinc-900' : 'text-zinc-400 group-hover:text-zinc-700'}`} />
                          <span className="truncate">{item.title}</span>
                          {item.badge && (
                            <span className={`px-1.5 py-0.2 rounded-[6px] text-[9px] font-mono font-bold ${active && !hasChildren ? 'bg-white/20 text-white' : 'bg-rose-600 text-white'}`}>
                              {item.badge}
                            </span>
                          )}
                        </Link>
                        {hasChildren && (
                          <button
                            type="button"
                            onClick={(e) => toggleExpand(item.id, e)}
                            className={`p-1 rounded-[6px] shrink-0 ml-1 transition-colors ${active ? 'hover:bg-zinc-200 text-zinc-800' : 'hover:bg-zinc-200 text-zinc-400 hover:text-zinc-800'}`}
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
                        <div className="relative border-l border-border/70 ml-5 pl-2.5 my-1 space-y-1">
                          {item.children?.map((sub) => {
                            const subActive = isSubItemActive(sub);
                            return (
                              <Link
                                key={sub.id}
                                to={sub.href}
                                onClick={() => setMobileDrawerOpen(false)}
                                className={`group flex items-center gap-2 py-2 px-2.5 min-h-[36px] rounded-[8px] text-xs transition-all ${
                                  subActive
                                    ? 'bg-muted text-foreground font-semibold shadow-xs'
                                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50 font-medium'
                                }`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full shrink-0 transition-all ${
                                    subActive
                                      ? 'bg-primary ring-2 ring-primary/20 scale-110'
                                      : 'bg-muted-foreground/40 group-hover:bg-muted-foreground/70'
                                  }`}
                                />
                                <span className="truncate">{sub.title}</span>
                                {sub.badge && (
                                  <span className="ml-auto text-[9px] font-mono px-1 rounded bg-muted-foreground/10 text-muted-foreground">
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
          {user && (
            <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg bg-zinc-50 border border-zinc-200/60">
              <Avatar className="h-8 w-8 rounded-lg shrink-0">
                <AvatarFallback className="text-xs font-semibold bg-zinc-900 text-white">
                  {user.fullName?.slice(0, 2).toUpperCase() || 'ST'}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1 truncate">
                <p className="text-xs font-semibold text-zinc-900 truncate">{user.fullName}</p>
                <p className="text-[11px] text-zinc-400 truncate">{user.role}</p>
              </div>
            </div>
          )}
          <Button
            variant="ghost"
            onClick={() => {
              setMobileDrawerOpen(false);
              logout();
            }}
            className="w-full text-xs font-semibold text-destructive hover:bg-destructive/10 rounded-lg h-9 flex items-center gap-2 justify-start px-3 cursor-pointer"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Keluar (Sign Out)</span>
          </Button>
        </div>
      </div>

      {/* Desktop & Tablet Hierarchical Sidebar Cockpit (>= 768px) */}
      <TooltipProvider delayDuration={150}>
        <aside
          className={`sticky top-0 h-screen border-r bg-white border-zinc-200/80 hidden md:flex flex-col justify-between transition-all duration-300 z-30 shrink-0 ${
            collapsed ? 'w-16' : 'w-[260px]'
          }`}
        >
          <div className="flex-1 flex flex-col min-h-0">
            {/* Sidebar Header Brand & Collapse Toggle */}
            <div className={`h-14 flex items-center border-b border-zinc-200/80 shrink-0 ${collapsed ? 'justify-center px-2' : 'justify-between px-4'}`}>
              {!collapsed ? (
                <>
                  <Link to="/dashboard" className="flex items-center gap-2.5 min-w-0 group">
                    <div className="h-8 w-8 rounded-lg bg-zinc-900 flex items-center justify-center text-white font-bold shadow-xs transition-transform group-hover:scale-105 shrink-0">
                      <Car className="h-4 w-4" />
                    </div>
                    <h2 className="text-sm font-bold tracking-tight text-zinc-900 truncate">AutoMobil</h2>
                  </Link>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setCollapsed(true)}
                    className="h-8 w-8 rounded-lg text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 shrink-0"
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
                      onClick={() => setCollapsed(false)}
                      className="group relative h-8 w-8 rounded-lg bg-zinc-900 flex items-center justify-center text-white transition-all hover:bg-zinc-800 shadow-xs cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-900"
                      aria-label="Buka Sidebar"
                    >
                      {/* Logo mobil statis */}
                      <Car className="h-4 w-4 transition-transform duration-200 group-hover:scale-0 group-hover:opacity-0" />
                      {/* Icon sidebar muncul saat kursor hover ke logo */}
                      <PanelLeftOpen className="h-4 w-4 absolute transition-transform duration-200 scale-0 opacity-0 group-hover:scale-100 group-hover:opacity-100" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="right" sideOffset={12} className="text-xs bg-zinc-900 text-white font-medium px-2.5 py-1 rounded-md shadow-md">
                    Buka Sidebar
                  </TooltipContent>
                </Tooltip>
              )}
            </div>

          {/* Navigation Body */}
          {collapsed ? (
            /* COLLAPSED RAIL MODE (Icon-only, strictly centered with Tooltip) */
            <nav className="flex-1 p-2 space-y-1.5 overflow-y-auto overflow-x-hidden">
              {filteredGroups
                .flatMap((g) => g.items)
                .map((item) => {
                  const Icon = item.icon;
                  const active = isItemActive(item);
                  return (
                    <Tooltip key={item.id} delayDuration={100}>
                      <TooltipTrigger asChild>
                        <Link
                          to={item.href}
                          className={`relative h-9 w-9 mx-auto flex items-center justify-center rounded-lg text-xs font-semibold transition-all ${
                            active
                              ? 'bg-zinc-900 text-white shadow-xs'
                              : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100'
                          }`}
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                          {item.badge && (
                            <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-rose-600 ring-2 ring-white" />
                          )}
                          <span className="sr-only">{item.title}</span>
                        </Link>
                      </TooltipTrigger>
                      <TooltipContent
                        side="right"
                        sideOffset={12}
                        className="text-xs bg-zinc-900 text-white font-medium px-2.5 py-1 rounded-md shadow-md z-50 flex items-center gap-1.5"
                      >
                        <span>{item.title}</span>
                        {item.badge && (
                          <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-rose-600 text-white">
                            {item.badge}
                          </span>
                        )}
                      </TooltipContent>
                    </Tooltip>
                  );
                })}
            </nav>
          ) : (
            /* EXPANDED TREE MODE (Structured accordion hierarchy) */
            <nav className="flex-1 p-3 space-y-4 overflow-y-auto">
              {filteredGroups.length === 0 ? (
                <div className="p-4 text-center text-xs text-zinc-400">
                  Tidak ada menu yang sesuai &ldquo;{searchQuery}&rdquo;.
                </div>
              ) : (
                filteredGroups.map((group) => (
                  <div key={group.groupId} className="space-y-1">
                    <div className="px-2.5 pt-2.5 pb-1 text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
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
                            className={`group flex items-center justify-between py-1.5 px-2.5 min-h-[36px] rounded-lg text-xs transition-all cursor-pointer ${
                              active
                                ? !hasChildren
                                  ? 'bg-zinc-900 text-white font-semibold shadow-xs'
                                  : 'bg-zinc-100/90 text-zinc-950 font-bold border-l-3 border-zinc-900 shadow-2xs'
                                : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100/60 font-medium'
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
                                  setExpandedItems((prev) => new Set([...prev, item.id]));
                                }
                              }}
                              className="flex items-center gap-2.5 flex-1 min-w-0"
                            >
                              <Icon
                                className={`h-4 w-4 shrink-0 transition-colors ${
                                  active && !hasChildren
                                    ? 'text-white'
                                    : active
                                    ? 'text-zinc-900'
                                    : 'text-zinc-400 group-hover:text-zinc-700'
                                }`}
                              />
                              <span className="truncate">{item.title}</span>
                              {item.badge && (
                                <span
                                  className={`ml-auto mr-1 px-1.5 py-0.2 rounded-full text-[10px] font-bold shrink-0 ${
                                    active && !hasChildren
                                      ? 'bg-white/20 text-white'
                                      : 'bg-rose-600 text-white shadow-2xs'
                                  }`}
                                >
                                  {item.badge}
                                </span>
                              )}
                            </Link>

                            {hasChildren && (
                              <button
                                type="button"
                                onClick={(e) => toggleExpand(item.id, e)}
                                className={`p-1 rounded-md shrink-0 ml-1 transition-colors ${
                                  active
                                    ? 'hover:bg-zinc-200 text-zinc-800'
                                    : 'hover:bg-zinc-200/60 text-zinc-400 hover:text-zinc-900'
                                }`}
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
                            <div className="relative border-l border-border/70 ml-5 pl-2.5 my-1 space-y-1">
                              {item.children?.map((sub) => {
                                const subActive = isSubItemActive(sub);
                                return (
                                  <Link
                                    key={sub.id}
                                    to={sub.href}
                                    className={`group flex items-center py-1.5 px-2.5 rounded-[8px] text-xs transition-all ${
                                      subActive
                                        ? 'font-semibold text-foreground bg-muted shadow-xs'
                                        : 'text-muted-foreground hover:text-foreground hover:bg-muted/50 font-medium'
                                    }`}
                                  >
                                    <span
                                      className={`h-1.5 w-1.5 rounded-full shrink-0 mr-2.5 transition-all ${
                                        subActive
                                          ? 'bg-primary ring-2 ring-primary/20 scale-110'
                                          : 'bg-muted-foreground/40 group-hover:bg-muted-foreground/70'
                                      }`}
                                    />
                                    <span className="truncate">{sub.title}</span>
                                    {sub.badge && (
                                      <span className="ml-auto text-[9px] font-mono px-1 rounded bg-muted-foreground/10 text-muted-foreground">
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
          )}
        </div>

        {/* User Profile in Sidebar Bottom */}
        <div className="p-2 border-t border-zinc-200/80 shrink-0">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              {collapsed ? (
                <Tooltip delayDuration={100}>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      className="h-9 w-9 mx-auto rounded-lg flex items-center justify-center hover:bg-zinc-100 transition-colors cursor-pointer"
                      aria-label="Menu Pengguna"
                    >
                      <Avatar className="h-7 w-7 rounded-lg">
                        <AvatarFallback className="text-[11px] font-semibold bg-zinc-900 text-white">
                          {user?.fullName?.slice(0, 2).toUpperCase() || 'ST'}
                        </AvatarFallback>
                      </Avatar>
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="right" sideOffset={12} className="text-xs bg-zinc-900 text-white font-medium px-2.5 py-1 rounded-md shadow-md z-50">
                    {user?.fullName || 'Profil Pengguna'}
                  </TooltipContent>
                </Tooltip>
              ) : (
                <button
                  type="button"
                  className="w-full flex items-center justify-between p-2 rounded-xl hover:bg-zinc-100 transition-colors cursor-pointer text-left group"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar className="h-8 w-8 rounded-lg shrink-0">
                      <AvatarFallback className="text-xs font-semibold bg-zinc-900 text-white">
                        {user?.fullName?.slice(0, 2).toUpperCase() || 'ST'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 truncate">
                      <p className="text-xs font-semibold text-zinc-900 truncate">
                        {user?.fullName || 'Pengguna'}
                      </p>
                      <p className="text-[11px] text-zinc-400 truncate">
                        {user?.role || 'Staff'}
                      </p>
                    </div>
                  </div>
                  <ChevronDown className="h-3.5 w-3.5 text-zinc-400 group-hover:text-zinc-700 shrink-0" />
                </button>
              )}
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align={collapsed ? 'start' : 'end'}
              side={collapsed ? 'right' : 'top'}
              sideOffset={10}
              className="w-60 rounded-xl p-1.5 shadow-lg border border-zinc-200 bg-white"
            >
              <DropdownMenuLabel className="p-2">
                <p className="text-xs font-semibold text-zinc-900 truncate">{user?.fullName || 'Pengguna'}</p>
                <p className="text-[11px] text-zinc-500 truncate font-normal mt-0.5">{user?.email}</p>
                <div className="mt-1.5">
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-zinc-100 text-zinc-700 border border-zinc-200/60">
                    {user?.role?.replace('_', ' ') || 'Staff'}
                  </span>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator className="my-1 bg-zinc-100" />
              <DropdownMenuItem
                onClick={() => navigate('/dashboard/settings')}
                className="cursor-pointer text-xs rounded-lg py-2 text-zinc-700 hover:text-zinc-900 hover:bg-zinc-100/80"
              >
                <Settings className="h-4 w-4 mr-2 text-zinc-500" />
                <span>Pengaturan & Profil</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => navigate('/vehicles')}
                className="cursor-pointer text-xs rounded-lg py-2 text-zinc-700 hover:text-zinc-900 hover:bg-zinc-100/80"
              >
                <ExternalLink className="h-4 w-4 mr-2 text-zinc-500" />
                <span>Katalog Showroom</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="my-1 bg-zinc-100" />
              <DropdownMenuItem
                onClick={logout}
                className="cursor-pointer text-xs rounded-lg py-2 text-rose-600 hover:text-rose-700 hover:bg-rose-50 focus:text-rose-700 focus:bg-rose-50"
              >
                <LogOut className="h-4 w-4 mr-2" />
                <span>Sign Out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>
    </TooltipProvider>

      {/* Main App Content View */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar Header */}
        <header className="sticky top-0 z-20 h-14 border-b border-zinc-200/80 bg-white/80 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Mobile Hamburger Drawer Trigger (<768px) */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setMobileDrawerOpen(true)}
              className="md:hidden h-9 w-9 p-0 rounded-lg text-zinc-500 hover:text-zinc-900 flex items-center justify-center shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </Button>

            {/* Quick Command Finder Button (Proper search bar width & proportion) */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsCommandOpen(true)}
              className="h-9 w-56 sm:w-64 md:w-80 px-3 rounded-lg text-xs font-normal text-zinc-500 hover:text-zinc-800 border-zinc-200 bg-zinc-50/80 hover:bg-zinc-100/80 flex items-center justify-between transition-colors shadow-none"
            >
              <div className="flex items-center gap-2 truncate">
                <Search className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                <span className="truncate">Cari fitur / modul...</span>
              </div>
              <kbd className="px-1.5 py-0.5 rounded bg-white border border-zinc-200 text-[10px] text-zinc-400 font-medium shrink-0 shadow-2xs">⌘K</kbd>
            </Button>
          </div>

          {/* Right Header Controls: Notification Bell + Operational Date */}
          <div className="flex items-center gap-2.5">
            {/* Notification Bell Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Notifikasi dan Pesan"
                  className="relative h-9 w-9 rounded-lg border border-zinc-200/80 bg-zinc-50/80 hover:bg-zinc-100 flex items-center justify-center text-zinc-600 hover:text-zinc-900 transition-colors cursor-pointer"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-[10px] font-bold text-white flex items-center justify-center border-2 border-white shadow-2xs">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                sideOffset={8}
                className="w-80 sm:w-96 rounded-2xl p-0 border border-zinc-200 bg-white shadow-xl overflow-hidden"
              >
                {/* Header Dropdown */}
                <div className="p-3.5 px-4 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/70">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-zinc-900">Notifikasi Pesan</span>
                    {unreadCount > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                        {unreadCount} baru
                      </span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllAsRead}
                      className="text-[11px] font-medium text-zinc-500 hover:text-zinc-900 transition-colors cursor-pointer"
                    >
                      Mark all as read
                    </button>
                  )}
                </div>

                {/* 5 Notifikasi Terbaru (Efisien, Tidak Makan Ruang) */}
                <div className="divide-y divide-zinc-100 max-h-80 overflow-y-auto">
                  {latestNotifications.length === 0 ? (
                    <div className="p-8 text-center text-xs text-zinc-400">
                      Tidak ada pesan notifikasi saat ini
                    </div>
                  ) : (
                    latestNotifications.map((n) => (
                      <div
                        key={n.id}
                        onClick={() => {
                          markAsRead(n.id);
                          navigate(`/dashboard/messages/${n.id}`);
                        }}
                        className={`p-3 px-4 hover:bg-zinc-50 transition-colors cursor-pointer flex items-start gap-3 text-xs ${
                          !n.read ? 'bg-sky-50/35' : ''
                        }`}
                      >
                        <div
                          className="h-2 w-2 rounded-full mt-1.5 shrink-0 bg-blue-600 transition-opacity"
                          style={{ opacity: n.read ? 0 : 1 }}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1">
                            <span className={`truncate text-xs ${!n.read ? 'font-bold text-zinc-900' : 'font-medium text-zinc-700'}`}>
                              {n.title}
                            </span>
                            <span className="text-[10px] text-zinc-400 shrink-0 ml-1">
                              {n.timestamp}
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-500 line-clamp-2 mt-0.5 leading-snug">
                            {n.message}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Footer Dropdown (Tanpa Angka Total) */}
                <div className="p-2.5 px-4 border-t border-zinc-100 bg-zinc-50/70 flex items-center justify-center">
                  <button
                    type="button"
                    onClick={() => navigate('/dashboard/messages')}
                    className="text-xs font-semibold text-zinc-700 hover:text-zinc-900 transition-colors flex items-center gap-1 cursor-pointer py-1"
                  >
                    <span>Lihat Semua Pesan</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Operational Date */}
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-50 border border-zinc-200/80 text-xs text-zinc-600 font-medium">
              <Calendar className="h-3.5 w-3.5 text-zinc-400" />
              <span>{currentDateFormatted}</span>
            </div>
          </div>
        </header>

        {/* Dashboard Main Workspace (Ditambah Jarak 3px-4px dari Topbar) */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 pt-5 sm:pt-6 pb-6 sm:pb-8 max-w-7xl w-full mx-auto space-y-4">
          {/* In-Content Contextual Breadcrumb */}
          {location.pathname !== '/dashboard' && (
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-zinc-500 font-medium pt-0.5">
              <Link to="/dashboard" className="hover:text-zinc-900 transition-colors">
                Dashboard
              </Link>
              {/* Only show group if there is no sub-page and group is distinct */}
              {!breadcrumbInfo.sub && breadcrumbInfo.group && breadcrumbInfo.group !== 'Overview & Telemetri' && breadcrumbInfo.group !== breadcrumbInfo.parent && (
                <>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
                  <span className="text-muted-foreground">{breadcrumbInfo.group}</span>
                </>
              )}
              {breadcrumbInfo.parent && location.pathname !== '/dashboard' && (
                <>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
                  <span className={breadcrumbInfo.sub ? 'text-muted-foreground' : 'text-foreground font-semibold'}>
                    {breadcrumbInfo.parent}
                  </span>
                </>
              )}
              {breadcrumbInfo.sub && (
                <>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
                  <span className="text-foreground font-semibold">{breadcrumbInfo.sub}</span>
                </>
              )}
            </nav>
          )}
          <Outlet />
        </main>
      </div>

      {/* Global Command Palette Dialog (Cmd + K / Ctrl + K) */}
      <Dialog open={isCommandOpen} onOpenChange={setIsCommandOpen}>
        <DialogContent className="max-w-xl rounded-2xl p-0 overflow-hidden border border-zinc-200/80 bg-white shadow-2xl">
          <DialogHeader className="p-0 border-b border-zinc-100">
            <DialogTitle className="sr-only">Navigasi Cepat & Modul</DialogTitle>
            <div className="flex items-center gap-3 px-4 py-3 bg-white">
              <Search className="h-4 w-4 text-zinc-400 shrink-0" />
              <input
                type="text"
                placeholder="Ketik nama menu, submenu, atau aksi..."
                className="flex-1 bg-transparent border-0 outline-none ring-0 shadow-none text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-0"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoFocus
              />
              <button
                type="button"
                onClick={() => setIsCommandOpen(false)}
                className="px-1.5 py-0.5 rounded bg-zinc-100 hover:bg-zinc-200 text-[10px] text-zinc-500 font-medium cursor-pointer border border-zinc-200 transition-colors"
                title="Tutup (ESC)"
              >
                ESC
              </button>
            </div>
          </DialogHeader>

          <div className="max-h-96 overflow-y-auto p-2 space-y-3">
            {filteredGroups.length === 0 ? (
              <div className="p-6 text-center text-xs text-zinc-400">
                Tidak ada menu yang sesuai dengan &ldquo;{searchQuery}&rdquo;.
              </div>
            ) : (
              filteredGroups.map((g) => (
                <div key={g.groupId} className="space-y-0.5">
                  <p className="px-3 py-1 text-[11px] font-semibold tracking-wider uppercase text-zinc-400">
                    {g.groupTitle}
                  </p>
                  {g.items.map((it) => (
                    <div key={it.id} className="space-y-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          navigate(it.href);
                          setIsCommandOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-zinc-800 hover:bg-zinc-100 flex items-center justify-between group transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <it.icon className="h-4 w-4 text-zinc-500 group-hover:text-zinc-900" />
                          <span>{it.title}</span>
                        </div>
                        <span className="text-[11px] text-zinc-400 font-normal">Menu Utama</span>
                      </button>
                      {it.children?.map((sub) => (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => {
                            navigate(sub.href);
                            setIsCommandOpen(false);
                          }}
                          className="w-full text-left pl-8 pr-3 py-1.5 rounded-md text-xs text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50 flex items-center justify-between group transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <CornerDownRight className="h-3 w-3 text-zinc-400 group-hover:text-zinc-600" />
                            <span>{sub.title}</span>
                          </div>
                          <span className="text-[11px] text-zinc-400">{it.title}</span>
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              ))
            )}
          </div>

          <div className="px-4 py-2.5 border-t border-zinc-100 bg-zinc-50/70 flex items-center justify-between text-xs text-zinc-500">
            <span>Pencarian Cepat AutoMobil</span>
            <span>Tekan ESC untuk menutup</span>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DashboardLayout;
