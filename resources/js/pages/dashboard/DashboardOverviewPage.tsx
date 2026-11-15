import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { LayoutDashboard } from 'lucide-react';
import { CustomerOverviewPage } from './customer/CustomerOverviewPage';

/**
 * Halaman Utama Dashboard Backoffice.
 * Menyajikan kanvas kerja bersih (clean slate) yang rapi, tenang, dan siap dikembangkan.
 */
export const DashboardOverviewPage: React.FC = () => {
  const { user, role } = useAuth();

  // Khusus pelanggan, tampilkan ringkasan garasi & layanan pelanggan
  if (role === 'CUSTOMER') {
    return <CustomerOverviewPage />;
  }

  return (
    <div className="space-y-6">
      {/* Header Bersih */}
      <div className="bg-white border border-zinc-200/80 rounded-2xl p-6 sm:p-8 shadow-xs">
        <div className="max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-zinc-100 text-zinc-700 text-xs font-medium">
            <LayoutDashboard className="h-3.5 w-3.5" />
            <span>AutoMobil Integrated Management System</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">
            Dashboard
          </h1>
          <p className="text-sm text-zinc-500 leading-relaxed">
            Selamat datang kembali, <strong className="text-zinc-800">{user?.fullName || 'Pengguna'}</strong>. Seluruh sistem operasional dealer aktif dan siap digunakan.
          </p>
        </div>
      </div>
    </div>
  );
};

export default DashboardOverviewPage;
