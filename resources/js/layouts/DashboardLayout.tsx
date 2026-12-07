import React, { useState, useEffect, useMemo } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BACKOFFICE_NAV_GROUPS, CUSTOMER_NAV_GROUPS, NavGroup } from './components/nav-config';
import { DashboardSidebar } from './components/DashboardSidebar';
import { DashboardTopbar } from './components/DashboardTopbar';
import { DashboardMobileNav } from './components/DashboardMobileNav';
import { DashboardCommandMenu } from './components/DashboardCommandMenu';

export const DashboardLayout: React.FC = () => {
  const { role } = useAuth();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState<boolean>(() => {
    return localStorage.getItem('automobil-sidebar-collapsed') === 'true';
  });
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<boolean>(false);
  const [isCommandOpen, setIsCommandOpen] = useState<boolean>(false);
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

  const handleToggleCollapse = (nextCollapsed: boolean) => {
    setCollapsed(nextCollapsed);
    localStorage.setItem('automobil-sidebar-collapsed', String(nextCollapsed));
  };

  // Auto-close mobile navigation drawer on route change
  useEffect(() => {
    setMobileDrawerOpen(false);
  }, [location.pathname, location.search]);

  // Clean Studio Slate Light Mode isolation for backoffice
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

  // Keyboard shortcut Ctrl+K / Cmd+K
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

  const isCustomer = role === 'CUSTOMER';
  const brandSubtitle = isCustomer ? 'Portal Pelanggan' : 'Management System';

  // Filter groups dan item berdasarkan role pengguna
  const visibleGroups = useMemo(() => {
    const sourceGroups = isCustomer ? CUSTOMER_NAV_GROUPS : BACKOFFICE_NAV_GROUPS;
    return sourceGroups.map((group) => {
      if (group.allowedRoles && role && !group.allowedRoles.includes(role)) {
        return null;
      }
      const visibleItems = group.items.filter((item) => {
        if (!item.allowedRoles) return true;
        return role ? item.allowedRoles.includes(role) : false;
      });
      if (visibleItems.length === 0) return null;
      return { ...group, items: visibleItems };
    }).filter((g): g is NavGroup => g !== null);
  }, [role, isCustomer]);

  // Auto-expand menu jika child sedang aktif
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

  // Breadcrumb hierarkis
  const breadcrumbInfo = useMemo(() => {
    if (location.pathname === '/dashboard/settings' || location.pathname === '/dashboard/profile') {
      return { group: null, parent: 'Profil Pengguna', sub: null };
    }
    if (location.pathname.startsWith('/dashboard/web-messages')) {
      return {
        group: 'Prospek & Penjualan',
        parent: 'Pesan Masuk Web',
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
    for (const group of visibleGroups) {
      for (const item of group.items) {
        if (item.children) {
          for (const sub of item.children) {
            if (sub.href === location.pathname || location.pathname.startsWith(sub.href)) {
              return { group: group.groupTitle, parent: item.title, sub: sub.title };
            }
          }
        }
        if (item.href === location.pathname || (item.href !== '/dashboard' && location.pathname.startsWith(item.href))) {
          return { group: group.groupTitle, parent: item.title, sub: null };
        }
      }
    }
    return { group: null, parent: null, sub: null };
  }, [location.pathname, visibleGroups]);

  return (
    <div className="min-h-screen bg-background text-foreground flex transition-colors">
      <DashboardMobileNav
        open={mobileDrawerOpen}
        onClose={() => setMobileDrawerOpen(false)}
        groups={visibleGroups}
        brandSubtitle={brandSubtitle}
      />

      <DashboardSidebar
        collapsed={collapsed}
        onToggleCollapse={handleToggleCollapse}
        groups={visibleGroups}
        expandedItems={expandedItems}
        onToggleExpand={toggleExpand}
        brandSubtitle={brandSubtitle}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <DashboardTopbar
          onOpenMobileNav={() => setMobileDrawerOpen(true)}
          onOpenCommandMenu={() => setIsCommandOpen(true)}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 pt-5 sm:pt-6 pb-6 sm:pb-8 max-w-7xl w-full mx-auto space-y-4 print:p-0 print:max-w-none print:space-y-0">
          {location.pathname !== '/dashboard' && (
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium pt-0.5 print:hidden">
              <Link to="/dashboard" className="hover:text-foreground transition-colors">
                Dashboard
              </Link>
              {!breadcrumbInfo.sub &&
                breadcrumbInfo.group &&
                breadcrumbInfo.group !== 'Overview & Telemetri' &&
                breadcrumbInfo.group !== 'Menu Layanan' && (
                <>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
                  <span>{breadcrumbInfo.group}</span>
                </>
              )}
              {breadcrumbInfo.parent && breadcrumbInfo.parent !== 'Dashboard' && (
                <>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
                  <span className={breadcrumbInfo.sub ? '' : 'text-foreground font-semibold'}>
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

      <DashboardCommandMenu
        open={isCommandOpen}
        onOpenChange={setIsCommandOpen}
        groups={visibleGroups}
      />
    </div>
  );
};

export default DashboardLayout;
