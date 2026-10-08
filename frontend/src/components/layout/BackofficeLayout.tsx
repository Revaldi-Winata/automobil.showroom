import React, { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Car,
  Users,
  FileSpreadsheet,
  Wallet,
  Wrench,
  Boxes,
  BarChart3,
  LogOut,
  Bell,
  Shield,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { User, UserRole } from '@/types';

export const BackofficeLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        setCurrentUser(JSON.parse(storedUser));
      } catch (e) {
        console.error('Error parsing user data', e);
      }
    } else {
      // Default placeholder user for initial development preview
      setCurrentUser({
        id: 1,
        fullName: 'Revaldi Winata',
        email: 'revaldi@automobil.local',
        role: 'ADMIN',
        isActive: true,
        createdAt: new Date().toISOString(),
      });
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const navItems = [
    {
      name: 'Overview / Ringkasan',
      path: '/backoffice',
      icon: LayoutDashboard,
      roles: ['ADMIN', 'MANAGEMENT', 'SALES_MANAGER', 'SALES', 'FINANCE_STAFF', 'WORKSHOP_STAFF', 'INVENTORY_STAFF'],
    },
    {
      name: 'Inventaris Kendaraan',
      path: '/backoffice/inventory',
      icon: Car,
      roles: ['ADMIN', 'INVENTORY_STAFF', 'SALES_MANAGER', 'SALES'],
    },
    {
      name: 'CRM & Pipeline Leads',
      path: '/backoffice/crm',
      icon: Users,
      roles: ['ADMIN', 'SALES_MANAGER', 'SALES'],
    },
    {
      name: 'Sales Order & Quotation',
      path: '/backoffice/sales',
      icon: FileSpreadsheet,
      roles: ['ADMIN', 'SALES_MANAGER', 'SALES', 'FINANCE_STAFF'],
    },
    {
      name: 'Finance & Pembayaran',
      path: '/backoffice/finance',
      icon: Wallet,
      roles: ['ADMIN', 'FINANCE_STAFF', 'MANAGEMENT'],
    },
    {
      name: 'Bengkel & Work Orders',
      path: '/backoffice/workshop',
      icon: Wrench,
      roles: ['ADMIN', 'WORKSHOP_STAFF'],
    },
    {
      name: 'Gudang Suku Cadang',
      path: '/backoffice/spare-parts',
      icon: Boxes,
      roles: ['ADMIN', 'WORKSHOP_STAFF', 'INVENTORY_STAFF'],
    },
    {
      name: 'Executive Analytics',
      path: '/backoffice/reporting',
      icon: BarChart3,
      roles: ['ADMIN', 'MANAGEMENT', 'SALES_MANAGER'],
    },
  ];

  const currentRole: UserRole = currentUser?.role || 'ADMIN';

  return (
    <div className="min-h-screen flex bg-slate-100 text-slate-800">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-slate-200 flex flex-col flex-shrink-0 shadow-xl">
        {/* Brand Header */}
        <div className="h-16 flex items-center gap-3 px-6 border-b border-slate-800">
          <div className="bg-blue-600 text-white p-2 rounded-lg">
            <Car className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-white text-base tracking-tight leading-none">AutoMobil</h1>
            <p className="text-[11px] text-blue-400 font-medium mt-0.5">Dealer Management System</p>
          </div>
        </div>

        {/* User Card */}
        <div className="p-4 mx-3 my-3 bg-slate-800/80 rounded-xl border border-slate-700/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-600/30 border border-blue-500/40 flex items-center justify-center font-bold text-blue-400 text-sm">
              {currentUser?.fullName?.substring(0, 2).toUpperCase() || 'RW'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white truncate">{currentUser?.fullName || 'Revaldi Winata'}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-blue-500 text-blue-300 bg-blue-950/50">
                  {currentRole}
                </Badge>
              </div>
            </div>
          </div>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Modul Operasional
          </div>
          {navItems.map((item) => {
            const hasAccess = item.roles.includes(currentRole) || currentRole === 'ADMIN';
            const isActive = location.pathname === item.path;
            const Icon = item.icon;

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                    : hasAccess
                    ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    : 'text-slate-500 opacity-60 hover:bg-slate-800/40'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span>{item.name}</span>
                </div>
                {isActive && <ChevronRight className="w-4 h-4 text-white/70" />}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Actions */}
        <div className="p-4 border-t border-slate-800 space-y-2">
          <Link
            to="/"
            target="_blank"
            className="flex items-center justify-between text-xs text-slate-400 hover:text-white px-2 py-1.5 rounded hover:bg-slate-800 transition-colors"
          >
            <span className="flex items-center gap-2">
              <ExternalLink className="w-3.5 h-3.5" /> Buka Customer Portal
            </span>
          </Link>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 text-xs text-red-400 hover:text-red-300 px-2 py-1.5 rounded hover:bg-red-950/30 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Keluar (Logout)
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 px-8 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-wider font-semibold text-slate-600">Backoffice Portal</span>
            <span className="text-slate-400">/</span>
            <span className="text-sm font-bold text-slate-800">
              {navItems.find((n) => n.path === location.pathname)?.name || 'Dashboard'}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <a
              href="http://localhost:3000/api/docs"
              target="_blank"
              rel="noreferrer"
              className="text-xs font-medium text-blue-600 hover:text-blue-700 bg-blue-50 px-3 py-1.5 rounded-md border border-blue-200 flex items-center gap-1.5 transition-colors"
            >
              <Shield className="w-3.5 h-3.5" /> Swagger Docs (/api/docs)
            </a>
            <Button variant="ghost" size="icon" className="text-slate-500 hover:text-slate-700">
              <Bell className="w-4 h-4" />
            </Button>
            <div className="h-6 w-px bg-slate-200" />
            <div className="text-right">
              <p className="text-xs font-semibold text-slate-800">{currentUser?.fullName || 'Revaldi Winata'}</p>
              <p className="text-[11px] text-slate-600">{currentUser?.email || 'revaldi@automobil.local'}</p>
            </div>
          </div>
        </header>

        {/* Page Content Viewport */}
        <main className="flex-1 p-8 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
