import React, { useState, useEffect, useMemo } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { crmApi, testDriveApi, paymentsApi } from '../services/api';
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
  User,
  Users,
  LogOut,
  ChevronRight,
  ChevronDown,
  ShieldCheck,
  Truck,
  ClipboardCheck,
  Database,
  ExternalLink,
  TrendingUp,
  Calendar,
  Receipt,
  FileText,
  Lock,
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
  Inbox,
  CalendarCheck,
  BrainCircuit,
  KeyRound,
  Building2,
  RefreshCw,
  Boxes,
  Package,
  MapPin,
  History,
  Palette,
  Heart,
  Phone,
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

  // Live badge queries untuk Modul 02: CRM & Prospek
  const isCrmStaff = ['ADMIN', 'SALES', 'SALES_MANAGER', 'MANAGEMENT'].includes(role || '');

  const { data: inquiriesData } = useQuery({
    queryKey: ['unanswered-inquiries-count'],
    queryFn: () => crmApi.getInquiries(false),
    enabled: isCrmStaff,
    staleTime: 60_000,
  });
  const unansweredInquiriesCount = Array.isArray(inquiriesData?.data) ? inquiriesData.data.length : 0;

  const { data: pipelineSummaryData } = useQuery({
    queryKey: ['pipeline-active-badge'],
    queryFn: () => crmApi.getPipelineSummary(),
    enabled: isCrmStaff,
    staleTime: 60_000,
  });
  const activePipelineCount =
    ((pipelineSummaryData?.data?.byStatus?.LEAD || 0) +
      (pipelineSummaryData?.data?.byStatus?.INQUIRY || 0) +
      (pipelineSummaryData?.data?.byStatus?.CONTACTED || 0) +
      (pipelineSummaryData?.data?.byStatus?.INTERESTED || 0) +
      (pipelineSummaryData?.data?.byStatus?.NEGOTIATION || 0) +
      (pipelineSummaryData?.data?.byStatus?.BOOKING || 0));

  // Live badge query untuk Modul 03: Test Drive (Sesi REQUESTED yang butuh konfirmasi sales)
  const isTestDriveStaff = ['ADMIN', 'SALES', 'SALES_MANAGER', 'MANAGEMENT'].includes(role || '');
  const { data: testDrivesRequestedData } = useQuery({
    queryKey: ['test-drives-requested-count'],
    queryFn: () => testDriveApi.getTestDrives({ status: 'REQUESTED' }),
    enabled: isTestDriveStaff,
    staleTime: 60_000,
  });
  const unconfirmedTestDrivesCount = useMemo(() => {
    const rawData = testDrivesRequestedData?.data;
    if (Array.isArray(rawData)) return rawData.length;
    if (Array.isArray(rawData?.items)) return rawData.items.length;
    return 0;
  }, [testDrivesRequestedData]);

  // Live badge query untuk Modul 05: Kasir & Pembayaran (Menunggu verifikasi kasir)
  const isFinanceStaff = ['ADMIN', 'FINANCE_STAFF', 'MANAGEMENT'].includes(role || '');
  const { data: financeSummaryData } = useQuery({
    queryKey: ['financial-summary-badge'],
    queryFn: () => paymentsApi.getFinancialSummary(),
    enabled: isFinanceStaff,
    staleTime: 60_000,
  });
  const pendingVerificationsCount =
    Number(financeSummaryData?.data?.pendingVerificationsCount ?? financeSummaryData?.data?.pendingVerificationCount ?? 0);

  // Master Hierarchical Navigation Structure (8 Kategori Berakar)
  const navGroups: NavGroup[] = useMemo(
    () => [
      {
        groupId: 'overview-intelligence',
        groupTitle: role === 'CUSTOMER' ? 'Garasi & Akun' : 'Overview & Telemetri',
        items: [
          {
            id: 'dashboard',
            title: role === 'CUSTOMER' ? 'Garasi Saya' : 'Dashboard',
            href: '/dashboard',
            icon: LayoutDashboard,
          },
          {
            id: 'messages',
            title: role === 'CUSTOMER' ? 'Pesan & Notifikasi' : 'Pesan',
            href: '/dashboard/messages',
            icon: role === 'CUSTOMER' ? Bell : MessageSquare,
            badge: unreadCount > 0 ? String(unreadCount) : undefined,
            badgeVariant: 'destructive',
            allowedRoles: ['CUSTOMER', 'ADMIN', 'SALES', 'SALES_MANAGER', 'FINANCE_STAFF', 'INVENTORY_STAFF', 'WORKSHOP_STAFF', 'SPARE_PART_STAFF', 'MANAGEMENT'],
          },
          {
            id: 'reports',
            title: 'Laporan & Eksekutif',
            href: '/dashboard/reports',
            icon: BarChart3,
            allowedRoles: ['ADMIN', 'MANAGEMENT'],
          },
        ],
      },
      {
        groupId: 'customer-services',
        groupTitle: 'Layanan Konsumen',
        allowedRoles: ['CUSTOMER'],
        items: [
          {
            id: 'cust-catalog',
            title: 'Katalog Showroom',
            href: '/dashboard/catalog',
            icon: Car,
          },
          {
            id: 'cust-chat',
            title: 'Chat Showroom',
            href: '/dashboard/chat',
            icon: MessageSquare,
          },
          {
            id: 'cust-orders',
            title: 'Pesanan & SPK',
            href: '/dashboard/my-orders',
            icon: Receipt,
          },
          {
            id: 'cust-services',
            title: 'Servis & Bengkel',
            href: '/dashboard/my-services',
            icon: Wrench,
          },
          {
            id: 'cust-activity',
            title: 'Test Drive & Trade-In',
            href: '/dashboard/my-activity',
            icon: KeyRound,
          },
          {
            id: 'cust-wishlist',
            title: 'Garasi Impian',
            href: '/dashboard/my-wishlist',
            icon: Heart,
          },
        ],
      },
      {
        groupId: 'prospek-penjualan',
        groupTitle: 'Prospek & Penjualan',
        allowedRoles: ['ADMIN', 'SALES', 'SALES_MANAGER', 'FINANCE_STAFF', 'INVENTORY_STAFF', 'MANAGEMENT'],
        items: [
          {
            id: 'crm-inquiries',
            title: 'Pesan Masuk Web',
            href: '/dashboard/crm/inquiries',
            icon: Inbox,
            badge: unansweredInquiriesCount > 0 ? String(unansweredInquiriesCount) : undefined,
            badgeVariant: 'destructive',
            allowedRoles: ['ADMIN', 'SALES', 'SALES_MANAGER', 'MANAGEMENT'],
          },
          {
            id: 'crm-pipeline',
            title: 'Prospek & Tamu Showroom',
            href: '/dashboard/crm/pipeline',
            icon: TrendingUp,
            badge: activePipelineCount > 0 ? String(activePipelineCount) : undefined,
            allowedRoles: ['ADMIN', 'SALES', 'SALES_MANAGER', 'MANAGEMENT'],
          },
          {
            id: 'test-drives',
            title: 'Uji Kendara (Test Drive)',
            href: '/dashboard/test-drives',
            icon: KeyRound,
            badge: unconfirmedTestDrivesCount > 0 ? String(unconfirmedTestDrivesCount) : undefined,
            badgeVariant: 'destructive',
            allowedRoles: ['ADMIN', 'SALES', 'SALES_MANAGER', 'MANAGEMENT'],
          },
          {
            id: 'sales-quotations',
            title: 'Penawaran Harga',
            href: '/dashboard/sales/quotations',
            icon: FileText,
            allowedRoles: ['ADMIN', 'SALES', 'SALES_MANAGER', 'MANAGEMENT'],
          },
          {
            id: 'sales-bookings',
            title: 'Booking Unit',
            href: '/dashboard/sales/bookings',
            icon: Lock,
            allowedRoles: ['ADMIN', 'SALES', 'SALES_MANAGER', 'FINANCE_STAFF', 'MANAGEMENT'],
          },
          {
            id: 'sales-orders',
            title: 'Surat Pesanan (SPK)',
            href: '/dashboard/sales/orders',
            icon: Receipt,
            allowedRoles: ['ADMIN', 'SALES', 'SALES_MANAGER', 'FINANCE_STAFF', 'MANAGEMENT'],
          },
          {
            id: 'after-sales-mgmt',
            title: 'Serah Terima & Garansi',
            href: '/dashboard/after-sales',
            icon: ShieldCheck,
            allowedRoles: ['ADMIN', 'SALES', 'SALES_MANAGER', 'INVENTORY_STAFF', 'MANAGEMENT'],
          },
          {
            id: 'crm-customers',
            title: 'Data Pelanggan',
            href: '/dashboard/crm/customers',
            icon: Users,
            allowedRoles: ['ADMIN', 'SALES', 'SALES_MANAGER', 'MANAGEMENT'],
          },
          {
            id: 'crm-activities',
            title: 'Jadwal Kontak',
            href: '/dashboard/crm/activities',
            icon: CalendarCheck,
            allowedRoles: ['ADMIN', 'SALES', 'SALES_MANAGER', 'MANAGEMENT'],
          },
          {
            id: 'crm-analytics',
            title: 'Rekap & Analisis CRM',
            href: '/dashboard/crm/analytics',
            icon: BrainCircuit,
            allowedRoles: ['ADMIN', 'SALES_MANAGER', 'MANAGEMENT'],
          },
        ],
      },
      {
        groupId: 'inventory-fleet',
        groupTitle: 'Inventaris & Showroom',
        allowedRoles: ['ADMIN', 'INVENTORY_STAFF', 'WORKSHOP_STAFF', 'MANAGEMENT'],
        items: [
          {
            id: 'inv-stock',
            title: 'Stok Mobil',
            href: '/dashboard/inventory/stock',
            icon: Car,
            allowedRoles: ['ADMIN', 'INVENTORY_STAFF', 'MANAGEMENT'],
          },
          {
            id: 'inv-procurement',
            title: 'Pengadaan Unit',
            href: '/dashboard/inventory/procurement',
            icon: Truck,
            allowedRoles: ['ADMIN', 'INVENTORY_STAFF', 'WORKSHOP_STAFF', 'MANAGEMENT'],
          },
          {
            id: 'inv-inspections',
            title: 'Inspeksi Fisik',
            href: '/dashboard/inventory/inspections',
            icon: ClipboardCheck,
            allowedRoles: ['ADMIN', 'INVENTORY_STAFF', 'WORKSHOP_STAFF', 'MANAGEMENT'],
          },
          {
            id: 'inv-approvals',
            title: 'Persetujuan Masuk',
            href: '/dashboard/inventory/approvals',
            icon: ShieldCheck,
            allowedRoles: ['ADMIN', 'MANAGEMENT'],
          },
          {
            id: 'inv-master',
            title: 'Master Mobil',
            href: '/dashboard/inventory/master-data',
            icon: Database,
            allowedRoles: ['ADMIN', 'INVENTORY_STAFF', 'MANAGEMENT'],
          },
        ],
      },
      {
        groupId: 'finance-settlement',
        groupTitle: 'Keuangan & Kasir Dealer',
        allowedRoles: ['ADMIN', 'FINANCE_STAFF', 'MANAGEMENT', 'INVENTORY_STAFF', 'SALES'],
        items: [
          {
            id: 'fin-analytics',
            title: 'Analitik Kasir',
            href: '/dashboard/finance/analytics',
            icon: TrendingUp,
            allowedRoles: ['ADMIN', 'FINANCE_STAFF', 'MANAGEMENT'],
          },
          {
            id: 'fin-payments',
            title: 'Kasir Showroom',
            href: '/dashboard/finance/payments',
            icon: Receipt,
            badge: pendingVerificationsCount > 0 ? String(pendingVerificationsCount) : undefined,
            badgeVariant: 'destructive',
            allowedRoles: ['ADMIN', 'FINANCE_STAFF', 'MANAGEMENT'],
          },
          {
            id: 'fin-workshop-cashier',
            title: 'Kasir Bengkel',
            href: '/dashboard/finance/workshop-cashier',
            icon: Wrench,
            allowedRoles: ['ADMIN', 'FINANCE_STAFF', 'MANAGEMENT'],
          },
          {
            id: 'fin-sparepart-cashier',
            title: 'Kasir Sparepart',
            href: '/dashboard/finance/sparepart-cashier',
            icon: Package,
            allowedRoles: ['ADMIN', 'FINANCE_STAFF', 'MANAGEMENT'],
          },
          {
            id: 'fin-leasing',
            title: 'Aplikasi Leasing',
            href: '/dashboard/finance/financing',
            icon: Building2,
            allowedRoles: ['ADMIN', 'FINANCE_STAFF', 'MANAGEMENT'],
          },
          {
            id: 'fin-trade-in',
            title: 'Tukar Tambah (Trade-In)',
            href: '/dashboard/finance/trade-in',
            icon: RefreshCw,
            allowedRoles: ['ADMIN', 'FINANCE_STAFF', 'MANAGEMENT', 'INVENTORY_STAFF', 'SALES'],
          },
          {
            id: 'fin-logs',
            title: 'Log Transaksi Kasir',
            href: '/dashboard/finance/logs',
            icon: History,
            allowedRoles: ['ADMIN', 'FINANCE_STAFF', 'MANAGEMENT'],
          },
        ],
      },
      {
        groupId: 'operational-workshop',
        groupTitle: 'Operasional Bengkel & Servis',
        allowedRoles: ['ADMIN', 'WORKSHOP_STAFF', 'MANAGEMENT'],
        items: [
          {
            id: 'ws-orders',
            title: 'Operasional & SPK Servis',
            href: '/dashboard/workshop/orders',
            icon: ClipboardCheck,
            allowedRoles: ['ADMIN', 'WORKSHOP_STAFF', 'MANAGEMENT'],
          },
          {
            id: 'ws-logs',
            title: 'Log Riwayat Servis',
            href: '/dashboard/workshop/logs',
            icon: History,
            allowedRoles: ['ADMIN', 'WORKSHOP_STAFF', 'MANAGEMENT'],
          },
          {
            id: 'ws-mechanics',
            title: 'Master Data Mekanik',
            href: '/dashboard/workshop/mechanics',
            icon: Users,
            allowedRoles: ['ADMIN', 'WORKSHOP_STAFF', 'MANAGEMENT'],
          },
          {
            id: 'ws-analytics',
            title: 'Analitik Bengkel',
            href: '/dashboard/workshop/analytics',
            icon: BarChart3,
            allowedRoles: ['ADMIN', 'WORKSHOP_STAFF', 'MANAGEMENT'],
          },
        ],
      },
      {
        groupId: 'spare-parts-inventory',
        groupTitle: 'Gudang Suku Cadang',
        allowedRoles: ['ADMIN', 'SPARE_PART_STAFF', 'MANAGEMENT'],
        items: [
          {
            id: 'sp-catalog',
            title: 'Stok & Katalog',
            href: '/dashboard/spare-parts/inventory',
            icon: Boxes,
            allowedRoles: ['ADMIN', 'SPARE_PART_STAFF', 'MANAGEMENT'],
          },
          {
            id: 'sp-movements',
            title: 'Mutasi & Barang Masuk',
            href: '/dashboard/spare-parts/stock-movements',
            icon: RefreshCw,
            allowedRoles: ['ADMIN', 'SPARE_PART_STAFF', 'MANAGEMENT'],
          },
          {
            id: 'sp-analytics',
            title: 'Analitik Stok',
            href: '/dashboard/spare-parts/analytics',
            icon: BarChart3,
            allowedRoles: ['ADMIN', 'SPARE_PART_STAFF', 'MANAGEMENT'],
          },
        ],
      },
      {
        groupId: 'administration',
        groupTitle: 'Sistem & Pengaturan',
        allowedRoles: ['ADMIN'],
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
            title: 'Pengaturan Sistem',
            href: '/dashboard/settings',
            icon: Settings,
            allowedRoles: ['ADMIN'],
          },
          {
            id: 'ui-fixed',
            title: 'UI/UX Fixed',
            href: '/dashboard/ui-fixed',
            icon: Palette,
            allowedRoles: ['ADMIN'],
          },
        ],
      },
    ],
    [unreadCount, activePipelineCount, unansweredInquiriesCount, role]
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
    if (current === sub.href) return true;
    if (location.pathname === sub.href) return true;

    // Check for query param or path equivalence (e.g. /dashboard/crm/pipeline vs /dashboard/crm?tab=pipeline)
    const [subPath, subQuery] = sub.href.split('?');
    if (subQuery) {
      const subParams = new URLSearchParams(subQuery);
      const tab = subParams.get('tab');
      if (tab) {
        if (location.pathname === `${subPath}/${tab}` || location.pathname === `/dashboard/crm/${tab}`) {
          return true;
        }
        const currentParams = new URLSearchParams(location.search);
        const curTab = currentParams.get('tab') || (location.pathname === '/dashboard/crm' ? 'pipeline' : null);
        if (curTab === tab && location.pathname.startsWith(subPath)) {
          return true;
        }
      }
    } else {
      // sub.href is e.g. /dashboard/crm/pipeline
      const parts = sub.href.split('/');
      const tabName = parts[parts.length - 1];
      const currentParams = new URLSearchParams(location.search);
      const curTab = currentParams.get('tab') || (location.pathname === '/dashboard/crm' ? 'pipeline' : null);
      if (curTab === tabName && (location.pathname === '/dashboard/crm' || location.pathname.startsWith('/dashboard/crm/'))) {
        return true;
      }
    }

    return false;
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
    if (location.pathname === '/dashboard/settings' || location.pathname === '/dashboard/profile') {
      return {
        group: null,
        parent: 'Profil Pengguna',
        sub: null,
      };
    }
    if (location.pathname.startsWith('/dashboard/messages')) {
      return {
        group: 'Komunikasi',
        parent: 'Pesan Masuk',
        sub: location.pathname !== '/dashboard/messages' ? 'Detail Pesan' : null,
      };
    }
    const currentFull = location.pathname + location.search;
    for (const group of navGroups) {
      for (const item of group.items) {
        if (item.children) {
          for (const sub of item.children) {
            if (sub.href === currentFull || (sub.href !== '/dashboard' && location.pathname.startsWith(sub.href))) {
              return {
                group: group.groupTitle,
                parent: item.title,
                sub: sub.title,
              };
            }
          }
        }
        if (location.pathname === item.href || (item.href !== '/dashboard' && location.pathname.startsWith(item.href))) {
          return {
            group: group.groupTitle,
            parent: item.title,
            sub: null,
          };
        }
      }
    }
    return {
      group: null,
      parent: null,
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
        className={`fixed inset-y-0 left-0 z-50 w-80 bg-card border-r shadow-2xl flex flex-col justify-between transition-transform duration-300 ease-in-out md:hidden print:hidden ${mobileDrawerOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        role="dialog"
        aria-modal="true"
        aria-label="Mobile Navigation Drawer"
      >
        <div className="flex-1 flex flex-col min-h-0">
          {/* Mobile Drawer Header */}
          <div className="h-16 px-4 flex items-center justify-between border-b border-zinc-200/80 shrink-0">
            <Link
              to="/dashboard"
              className="flex items-center gap-3 min-w-0 group"
              onClick={() => setMobileDrawerOpen(false)}
            >
              <div className="h-9 w-9 rounded-lg bg-zinc-900 flex items-center justify-center text-white font-bold shadow-xs transition-transform group-hover:scale-105 shrink-0">
                <Car className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0 flex flex-col justify-center">
                <h2 className="text-sm font-bold tracking-tight text-zinc-900 leading-tight truncate">AutoMobil</h2>
                <span className="text-[10px] font-medium tracking-wide uppercase text-zinc-400 leading-tight">Management System</span>
              </div>
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setMobileDrawerOpen(false)}
              className="h-9 w-9 p-0 rounded-lg text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 flex items-center justify-center shrink-0 cursor-pointer"
              aria-label="Close navigation drawer"
            >
              <X className="h-4.5 w-4.5" />
            </Button>
          </div>

          {/* In-Drawer Quick Search */}
          <div className="p-3 border-b border-zinc-200/80 shrink-0">
            <div className="relative flex items-center">
              <Search className="h-3.5 w-3.5 absolute left-3 text-zinc-400" />
              <input
                type="text"
                placeholder="Cari menu & submenu..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-7 py-2 bg-zinc-50 border border-zinc-200/80 rounded-lg text-xs font-medium text-zinc-900 placeholder:text-zinc-400 focus:outline-hidden focus:ring-1 focus:ring-zinc-900"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 text-zinc-400 hover:text-zinc-900 cursor-pointer"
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
                <div className="px-2.5 pt-2 pb-1 text-[10px] font-bold tracking-wider text-zinc-400 uppercase select-none">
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
                        className={`group flex items-center justify-between py-2 px-2.5 min-h-[40px] rounded-lg text-xs transition-all cursor-pointer ${active
                          ? !hasChildren
                            ? 'bg-zinc-900 text-white font-semibold shadow-xs'
                            : 'bg-zinc-100 text-zinc-950 font-bold shadow-2xs'
                          : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100/70 font-medium'
                          }`}
                      >
                        <Link
                          to={item.href}
                          onClick={() => setMobileDrawerOpen(false)}
                          className="flex items-center gap-2.5 flex-1 min-w-0"
                        >
                          <Icon className={`h-4 w-4 shrink-0 transition-colors ${active && !hasChildren ? 'text-white' : active ? 'text-zinc-900' : 'text-zinc-400 group-hover:text-zinc-700'}`} />
                          <span className="truncate">{item.title}</span>
                          {item.badge && (
                            <span className={`ml-auto mr-1 px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold shrink-0 ${active && !hasChildren ? 'bg-white/20 text-white' : 'bg-rose-600 text-white shadow-2xs'}`}>
                              {item.badge}
                            </span>
                          )}
                        </Link>
                        {hasChildren && (
                          <button
                            type="button"
                            onClick={(e) => toggleExpand(item.id, e)}
                            className={`p-1 rounded-md shrink-0 ml-1 transition-colors cursor-pointer ${active ? 'hover:bg-zinc-200 text-zinc-800' : 'hover:bg-zinc-200 text-zinc-400 hover:text-zinc-800'}`}
                            aria-label="Toggle submenu"
                          >
                            <ChevronDown
                              className={`h-4 w-4 transition-transform duration-200 ${isExpanded ? 'rotate-180' : 'rotate-0'
                                }`}
                            />
                          </button>
                        )}
                      </div>

                      {/* Nested Branch Submenu Tree */}
                      {hasChildren && isExpanded && (
                        <div className="relative border-l border-zinc-200/80 ml-5 pl-2.5 my-1 space-y-1">
                          {item.children?.map((sub) => {
                            const subActive = isSubItemActive(sub);
                            return (
                              <Link
                                key={sub.id}
                                to={sub.href}
                                onClick={() => setMobileDrawerOpen(false)}
                                className={`group flex items-center py-1.5 px-2.5 min-h-[36px] rounded-md text-xs transition-all ${subActive
                                  ? 'bg-zinc-100 text-zinc-900 font-semibold shadow-2xs'
                                  : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100/60 font-medium'
                                  }`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full shrink-0 mr-2.5 transition-all ${subActive
                                    ? 'bg-zinc-900 ring-2 ring-zinc-900/15 scale-110'
                                    : 'bg-zinc-300 group-hover:bg-zinc-400'
                                    }`}
                                />
                                <span className="truncate">{sub.title}</span>
                                {sub.badge && (
                                  <span className="ml-auto text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-zinc-200/70 text-zinc-700">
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
        <div className="p-3 border-t border-zinc-200/80 shrink-0 space-y-2">
          {user && (
            <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200/60">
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
          className={`sticky top-0 h-screen border-r bg-white border-zinc-200/80 hidden md:flex print:hidden flex-col justify-between transition-all duration-300 z-30 shrink-0 select-none ${collapsed ? 'w-16' : 'w-[260px]'
            }`}
        >
          <div className="flex-1 flex flex-col min-h-0">
            {/* Sidebar Header Brand & Collapse Toggle */}
            <div className={`h-14 flex items-center border-b border-zinc-200/80 shrink-0 ${collapsed ? 'justify-center px-2' : 'justify-between px-4'}`}>
              {!collapsed ? (
                <>
                  <Link to="/dashboard" className="flex items-center gap-2.5 min-w-0 group">
                    <div className="h-8 w-8 rounded-lg bg-zinc-900 flex items-center justify-center text-white font-bold shadow-xs transition-transform duration-200 group-hover:scale-105 shrink-0">
                      <Car className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex flex-col justify-center">
                      <h2 className="text-sm font-bold tracking-tight text-zinc-900 leading-tight truncate">AutoMobil</h2>
                      <span className="text-[10px] font-medium tracking-wide uppercase text-zinc-400 leading-tight">Management System</span>
                    </div>
                  </Link>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setCollapsed(true)}
                    className="h-8 w-8 rounded-lg text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 shrink-0 cursor-pointer"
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
                            className={`relative h-9 w-9 mx-auto flex items-center justify-center rounded-lg text-xs font-semibold transition-all ${active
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
                            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-600 text-white">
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
                      <div className="px-2.5 pt-2.5 pb-1 text-[10px] font-semibold tracking-wider text-zinc-400 uppercase select-none">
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
                              className={`group flex items-center justify-between py-1.5 px-2.5 min-h-[36px] rounded-lg text-xs transition-all cursor-pointer ${active
                                ? !hasChildren
                                  ? 'bg-zinc-900 text-white font-semibold shadow-xs'
                                  : 'bg-zinc-100 text-zinc-950 font-semibold shadow-2xs'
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
                                  className={`h-4 w-4 shrink-0 transition-colors ${active && !hasChildren
                                    ? 'text-white'
                                    : active
                                      ? 'text-zinc-900'
                                      : 'text-zinc-400 group-hover:text-zinc-700'
                                    }`}
                                />
                                <span className="truncate">{item.title}</span>
                                {item.badge && (
                                  <span
                                    className={`ml-auto mr-1 px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold shrink-0 ${active && !hasChildren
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
                                  className={`p-1 rounded-md shrink-0 ml-1 transition-colors cursor-pointer ${active
                                    ? 'hover:bg-zinc-200 text-zinc-800'
                                    : 'hover:bg-zinc-200/60 text-zinc-400 hover:text-zinc-900'
                                    }`}
                                  aria-label="Toggle submenu"
                                >
                                  <ChevronDown
                                    className={`h-3.5 w-3.5 transition-transform duration-200 ${isExpanded ? 'rotate-180' : 'rotate-0'
                                      }`}
                                  />
                                </button>
                              )}
                            </div>

                            {/* Submenu Children */}
                            {hasChildren && isExpanded && (
                              <div className="relative border-l border-zinc-200/80 ml-5 pl-2.5 my-1 space-y-1">
                                {item.children?.map((sub) => {
                                  const subActive = isSubItemActive(sub);
                                  return (
                                    <Link
                                      key={sub.id}
                                      to={sub.href}
                                      className={`group flex items-center py-1.5 px-2.5 rounded-md text-xs transition-all ${subActive
                                        ? 'font-semibold text-zinc-900 bg-zinc-100 shadow-2xs'
                                        : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100/50 font-medium'
                                        }`}
                                    >
                                      <span
                                        className={`h-1.5 w-1.5 rounded-full shrink-0 mr-2.5 transition-all ${subActive
                                          ? 'bg-zinc-900 ring-2 ring-zinc-900/15 scale-110'
                                          : 'bg-zinc-300 group-hover:bg-zinc-400'
                                          }`}
                                      />
                                      <span className="truncate">{sub.title}</span>
                                      {sub.badge && (
                                        <span className="ml-auto text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-zinc-200/70 text-zinc-700">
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
                    className="w-full flex items-center justify-between p-2 rounded-xl hover:bg-zinc-100 transition-colors cursor-pointer text-left group border border-transparent hover:border-zinc-200/60"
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
                    <ChevronDown className="h-3.5 w-3.5 text-zinc-400 group-hover:text-zinc-700 shrink-0 transition-colors" />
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
                  <User className="h-4 w-4 mr-2 text-zinc-500" />
                  <span>Profil & Pengaturan Akun</span>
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
        <header className="sticky top-0 z-20 h-14 border-b border-zinc-200/80 bg-white/80 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between print:hidden">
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
            {role === 'CUSTOMER' && (
              <a
                href="https://wa.me/6281234567890?text=Halo%20AutoMobil,%20saya%20butuh%20bantuan%20terkait%20layanan%20kendaraan%20saya"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-emerald-200/80 bg-emerald-50/70 hover:bg-emerald-100 text-xs font-medium text-emerald-800 transition-colors shadow-2xs"
              >
                <Phone className="h-3.5 w-3.5 text-emerald-600" />
                <span>Bantuan WhatsApp</span>
              </a>
            )}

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
                          if (role === 'CUSTOMER' && n.actionUrl) {
                            navigate(n.actionUrl);
                          } else {
                            navigate(`/dashboard/messages/${n.id}`);
                          }
                        }}
                        className={`p-3 px-4 hover:bg-zinc-50 transition-colors cursor-pointer flex items-start gap-3 text-xs ${!n.read ? 'bg-sky-50/35' : ''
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
        <main className={`flex-1 px-4 sm:px-6 lg:px-8 pt-5 sm:pt-6 ${role === 'CUSTOMER' ? 'pb-24 md:pb-8' : 'pb-6 sm:pb-8'} max-w-7xl w-full mx-auto space-y-4 print:p-0 print:max-w-none print:space-y-0`}>
          {/* In-Content Contextual Breadcrumb */}
          {location.pathname !== '/dashboard' && (
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-zinc-500 font-medium pt-0.5 print:hidden">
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
              {breadcrumbInfo.parent && breadcrumbInfo.parent !== 'Dashboard' && location.pathname !== '/dashboard' && (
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

      {/* Mobile Bottom Navigation Bar Khusus CUSTOMER (md:hidden) */}
      {role === 'CUSTOMER' && (
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-zinc-200/80 px-2 flex items-center justify-around shadow-lg print:hidden">
          <Link
            to="/dashboard"
            className={`flex flex-col items-center justify-center gap-1 flex-1 py-1 text-center transition-colors ${
              location.pathname === '/dashboard' ? 'text-zinc-950 font-bold' : 'text-zinc-500 hover:text-zinc-900'
            }`}
          >
            <LayoutDashboard className="h-5 w-5" />
            <span className="text-[10px]">Garasi</span>
          </Link>
          <Link
            to="/dashboard/catalog"
            className={`flex flex-col items-center justify-center gap-1 flex-1 py-1 text-center transition-colors ${
              location.pathname === '/dashboard/catalog' ? 'text-zinc-950 font-bold' : 'text-zinc-500 hover:text-zinc-900'
            }`}
          >
            <Car className="h-5 w-5" />
            <span className="text-[10px]">Katalog</span>
          </Link>
          <Link
            to="/dashboard/chat"
            className={`flex flex-col items-center justify-center gap-1 flex-1 py-1 text-center transition-colors ${
              location.pathname === '/dashboard/chat' ? 'text-zinc-950 font-bold' : 'text-zinc-500 hover:text-zinc-900'
            }`}
          >
            <MessageSquare className="h-5 w-5" />
            <span className="text-[10px]">Chat</span>
          </Link>
          <Link
            to="/dashboard/my-orders"
            className={`flex flex-col items-center justify-center gap-1 flex-1 py-1 text-center transition-colors ${
              location.pathname === '/dashboard/my-orders' ? 'text-zinc-950 font-bold' : 'text-zinc-500 hover:text-zinc-900'
            }`}
          >
            <Receipt className="h-5 w-5" />
            <span className="text-[10px]">Pesanan</span>
          </Link>
          <Link
            to="/dashboard/my-services"
            className={`flex flex-col items-center justify-center gap-1 flex-1 py-1 text-center transition-colors ${
              location.pathname === '/dashboard/my-services' ? 'text-zinc-950 font-bold' : 'text-zinc-500 hover:text-zinc-900'
            }`}
          >
            <Wrench className="h-5 w-5" />
            <span className="text-[10px]">Servis</span>
          </Link>
          <Link
            to="/dashboard/my-activity"
            className={`flex flex-col items-center justify-center gap-1 flex-1 py-1 text-center transition-colors ${
              location.pathname === '/dashboard/my-activity' ? 'text-zinc-950 font-bold' : 'text-zinc-500 hover:text-zinc-900'
            }`}
          >
            <KeyRound className="h-5 w-5" />
            <span className="text-[10px]">Aktivitas</span>
          </Link>
        </nav>
      )}
    </div>
  );
};

export default DashboardLayout;
