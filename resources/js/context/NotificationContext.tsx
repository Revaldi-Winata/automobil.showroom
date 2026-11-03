import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserRole } from '../types/auth';

export type NotificationCategory = 'BOOKING' | 'TEST_DRIVE' | 'PAYMENT' | 'WORKSHOP' | 'CRM' | 'SYSTEM';

export interface MessageSender {
  accountName: string;
  accountId: string;
  accountRole: string;
  email?: string;
}

export interface DealershipNotification {
  id: string; // ID pesan unik, misal MSG-2026-10-001
  title: string;
  message: string;
  category: NotificationCategory;
  sourceModule: string; // Asal modul transaksi (contoh: Kasir Dealer, Jadwal Test Drive)
  sender: MessageSender; // User akun pengirim / pembuat transaksi
  targetRoles: UserRole[]; // Role target penerima di sistem dealer
  timestamp: string; // Teks waktu relatif
  createdAt: string; // Tanggal & waktu lengkap ISO
  read: boolean;
  priority: 'HIGH' | 'NORMAL';
  actionUrl?: string; // Tautan ke dokumen atau modul transaksi terkait
  actionLabel?: string;
  metadata?: {
    referenceNo?: string;
    customerName?: string;
    customerId?: string;
    vehicleName?: string;
    amount?: number;
    notes?: string;
  };
}

interface NotificationContextType {
  notifications: DealershipNotification[];
  unreadCount: number;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  getNotificationById: (id: string) => DealershipNotification | undefined;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

// Initial seed data pesan operasional dealer mobil
const INITIAL_NOTIFICATIONS: DealershipNotification[] = [
  {
    id: 'MSG-2026-10-001',
    title: 'Pembayaran DP Menunggu Verifikasi Kasir',
    message: 'Pembayaran Down Payment senilai Rp 50.000.000 untuk penguncian unit Toyota Kijang Innova Zenix Q Hybrid telah diunggah oleh pelanggan PT Surya Mandiri via Transfer BCA. Membutuhkan verifikasi kasir untuk menerbitkan kwitansi resmi.',
    category: 'PAYMENT',
    sourceModule: 'Modul Kasir & Keuangan Dealer',
    sender: {
      accountName: 'PT Surya Mandiri (Bpk. Bambang)',
      accountId: 'CUST-089',
      accountRole: 'Corporate Client',
      email: 'finance@suryamandiri.co.id',
    },
    targetRoles: ['ADMIN', 'FINANCE_STAFF', 'SALES_MANAGER', 'MANAGEMENT'],
    timestamp: '10 menit yang lalu',
    createdAt: '2026-10-29T14:40:00+07:00',
    read: false,
    priority: 'HIGH',
    actionUrl: '/dashboard/finance?tab=payments',
    actionLabel: 'Buka Verifikasi Kasir',
    metadata: {
      referenceNo: 'INV-2026-10-091',
      customerName: 'PT Surya Mandiri',
      customerId: 'CUST-089',
      vehicleName: 'Toyota Kijang Innova Zenix 2.0 Q HV Modellista AT',
      amount: 50000000,
      notes: 'Transfer Bank BCA Virtual Account #8829100091',
    },
  },
  {
    id: 'MSG-2026-10-002',
    title: 'Permohonan Jadwal Test Drive Hari Ini',
    message: 'Sesi uji kendara armada dealer Honda CR-V 2.0 RS e:HEV dijadwalkan hari ini pukul 14:00 WIB bersama calon konsumen Bpk. Handoko Wijaya. Nomor SIM A fisik telah terverifikasi.',
    category: 'TEST_DRIVE',
    sourceModule: 'Modul Armada & Jadwal Test Drive',
    sender: {
      accountName: 'Handoko Wijaya',
      accountId: 'CUST-104',
      accountRole: 'Pelanggan Showroom',
      email: 'handoko.w@gmail.com',
    },
    targetRoles: ['ADMIN', 'SALES', 'SALES_MANAGER', 'MANAGEMENT'],
    timestamp: '35 menit yang lalu',
    createdAt: '2026-10-29T14:15:00+07:00',
    read: false,
    priority: 'NORMAL',
    actionUrl: '/dashboard/test-drives',
    actionLabel: 'Buka Jadwal Test Drive',
    metadata: {
      referenceNo: 'TD-2026-10-044',
      customerName: 'Handoko Wijaya',
      customerId: 'CUST-104',
      vehicleName: 'Honda CR-V 2.0 RS e:HEV (Armada Test Drive #02)',
      notes: 'Rute Test Drive: SCBD Ring Road (Buffer 2 jam terverifikasi)',
    },
  },
  {
    id: 'MSG-2026-10-003',
    title: 'Reservasi Booking Unit Baru Masuk',
    message: 'Ibu Ratna Paramitha mengunci pesanan unit Hyundai Ioniq 5 Signature Long Range dengan tanda jadi (booking fee) Rp 10.000.000. Status unit fisik dialihkan menjadi RESERVED.',
    category: 'BOOKING',
    sourceModule: 'Modul Penjualan & SPK Showroom',
    sender: {
      accountName: 'Ratna Paramitha',
      accountId: 'CUST-112',
      accountRole: 'Pelanggan Perorangan',
      email: 'ratna.paramitha@outlook.com',
    },
    targetRoles: ['ADMIN', 'SALES', 'SALES_MANAGER', 'FINANCE_STAFF', 'MANAGEMENT'],
    timestamp: '1 jam yang lalu',
    createdAt: '2026-10-29T13:50:00+07:00',
    read: false,
    priority: 'HIGH',
    actionUrl: '/dashboard/sales?tab=bookings',
    actionLabel: 'Proses SPK Penjualan',
    metadata: {
      referenceNo: 'BKG-2026-10-019',
      customerName: 'Ratna Paramitha',
      customerId: 'CUST-112',
      vehicleName: 'Hyundai Ioniq 5 Signature Long Range',
      amount: 10000000,
      notes: 'Booking fee dibayar lunas via QRIS Showroom',
    },
  },
  {
    id: 'MSG-2026-10-004',
    title: 'Peringatan Safety Stock Suku Cadang Minimum',
    message: 'Stok Filter Oli Mesin Genuine (Part #FLT-TOY-09) tersisa 2 unit di gudang bengkel, berada di bawah batas safety stock (minimum 5 unit). Segera lakukan pemesanan restock ke distributor.',
    category: 'WORKSHOP',
    sourceModule: 'Modul Bengkel & Inventaris Suku Cadang',
    sender: {
      accountName: 'Agus Purnomo (Kepala Mekanik)',
      accountId: 'STF-007',
      accountRole: 'Workshop Staff',
      email: 'agus.workshop@automobil.co.id',
    },
    targetRoles: ['ADMIN', 'WORKSHOP_STAFF', 'MANAGEMENT'],
    timestamp: '2 jam yang lalu',
    createdAt: '2026-10-29T12:50:00+07:00',
    read: false,
    priority: 'HIGH',
    actionUrl: '/dashboard/workshop?tab=spareParts&filter=low_stock',
    actionLabel: 'Buka Gudang Bengkel',
    metadata: {
      referenceNo: 'PART-FLT-TOY-09',
      notes: 'Komponen kritis untuk servis berkala armada Toyota',
    },
  },
  {
    id: 'MSG-2026-10-005',
    title: 'Inquiry Prospek Baru dari Web Showroom',
    message: 'Calon konsumen Bpk. Daniel Santoso tertarik dengan Mitsubishi Pajero Sport Dakar Ultimate 4x4 dan mengajukan simulasi pembiayaan DP 20% melalui formulir publik.',
    category: 'CRM',
    sourceModule: 'Modul CRM & Portal Web Publik',
    sender: {
      accountName: 'Daniel Santoso',
      accountId: 'LEAD-078',
      accountRole: 'Web Lead Prospect',
      email: 'daniel.santoso@yahoo.com',
    },
    targetRoles: ['ADMIN', 'SALES', 'SALES_MANAGER', 'MANAGEMENT'],
    timestamp: '3 jam yang lalu',
    createdAt: '2026-10-29T11:50:00+07:00',
    read: true,
    priority: 'NORMAL',
    actionUrl: '/dashboard/crm',
    actionLabel: 'Follow-Up di CRM',
    metadata: {
      referenceNo: 'INQ-2026-10-102',
      customerName: 'Daniel Santoso',
      vehicleName: 'Mitsubishi Pajero Sport Dakar Ultimate 4x4 AT',
      notes: 'Preferensi kontak: WhatsApp pada jam kerja',
    },
  },
  {
    id: 'MSG-2026-10-006',
    title: 'Surat Pesanan Kendaraan (SPK) Diterbitkan',
    message: 'SPK resmi #SPK-2026-10-012 untuk unit BMW 330i M Sport Pro telah resmi diterbitkan oleh Sales Budi Hartono setelah persetujuan diskon manager disahkan.',
    category: 'BOOKING',
    sourceModule: 'Modul Penjualan & SPK Showroom',
    sender: {
      accountName: 'Budi Hartono (Sales Executive)',
      accountId: 'USR-003',
      accountRole: 'Sales Staff',
      email: 'budi.sales@automobil.co.id',
    },
    targetRoles: ['ADMIN', 'SALES_MANAGER', 'FINANCE_STAFF', 'MANAGEMENT'],
    timestamp: 'Kemarin, 16:40 WIB',
    createdAt: '2026-10-28T16:40:00+07:00',
    read: true,
    priority: 'NORMAL',
    actionUrl: '/dashboard/sales',
    actionLabel: 'Lihat Daftar SPK',
    metadata: {
      referenceNo: 'SPK-2026-10-012',
      customerName: 'Kevin Leonardo',
      vehicleName: 'BMW 330i M Sport Pro 2.0 Turbo AT',
      amount: 1150000000,
    },
  },
  {
    id: 'MSG-2026-10-007',
    title: 'Pekerjaan Servis Berkala Bay 3 Selesai',
    message: 'Work Order #WO-2026-10-028 untuk unit Wuling Almaz RS Pro telah diselesaikan dan melewati tahapan quality control teknisi. Kendaraan siap diserahterimakan kepada pelanggan.',
    category: 'WORKSHOP',
    sourceModule: 'Modul Servis Bengkel & Purna Jual',
    sender: {
      accountName: 'Bayu Prakoso (Teknisi Servis)',
      accountId: 'STF-012',
      accountRole: 'Technician',
      email: 'bayu.mech@automobil.co.id',
    },
    targetRoles: ['ADMIN', 'WORKSHOP_STAFF', 'MANAGEMENT'],
    timestamp: 'Kemarin, 14:15 WIB',
    createdAt: '2026-10-28T14:15:00+07:00',
    read: true,
    priority: 'NORMAL',
    actionUrl: '/dashboard/workshop',
    actionLabel: 'Buka SPK Servis',
    metadata: {
      referenceNo: 'WO-2026-10-028',
      customerName: 'Siti Aminah',
      vehicleName: 'Wuling Almaz RS Pro 1.5 Turbo CVT',
    },
  },
];

const STORAGE_KEY = 'automobil_dealership_messages_v2';

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [notifications, setNotifications] = useState<DealershipNotification[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to load notifications from localStorage', e);
    }
    return INITIAL_NOTIFICATIONS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notifications));
    } catch (e) {
      console.warn('Failed to persist notifications', e);
    }
  }, [notifications]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const markAllAsRead = () => {
    setNotifications((prev) =>
      prev.map((n) => ({ ...n, read: true }))
    );
  };

  const getNotificationById = (id: string) => {
    return notifications.find((n) => n.id === id);
  };

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        markAsRead,
        markAllAsRead,
        getNotificationById,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};
