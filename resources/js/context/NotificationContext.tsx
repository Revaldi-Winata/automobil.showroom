import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { UserRole } from '../types/auth';
import { useAuth } from './AuthContext';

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

// Initial seed data pesan operasional untuk Staf & Manajemen Dealer
const STAFF_INITIAL_NOTIFICATIONS: DealershipNotification[] = [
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
    actionUrl: '/dashboard/spare-parts',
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
    actionUrl: '/dashboard/crm/inquiries',
    actionLabel: 'Follow-Up di CRM',
    metadata: {
      referenceNo: 'INQ-2026-10-102',
      customerName: 'Daniel Santoso',
      vehicleName: 'Mitsubishi Pajero Sport Dakar Ultimate 4x4 AT',
      notes: 'Preferensi kontak: WhatsApp pada jam kerja',
    },
  },
];

// Initial seed data pesan khusus akun Konsumen / Pelanggan (CUSTOMER)
const CUSTOMER_INITIAL_NOTIFICATIONS: DealershipNotification[] = [
  {
    id: 'NOTIF-CUST-001',
    title: 'Pembaruan Status Pesanan SPK Anda',
    message: 'Surat Pesanan Kendaraan (SPK) #SPK-2026-10-099 untuk unit Honda CR-V 2.0 RS e:HEV sedang dalam tahap verifikasi kelengkapan berkala dan alokasi unit PDI 160-titik inspeksi oleh tim showroom.',
    category: 'BOOKING',
    sourceModule: 'Layanan Pesanan & SPK',
    sender: {
      accountName: 'Budi Hartono (Sales Advisor)',
      accountId: 'USR-003',
      accountRole: 'Sales Advisor Resmi',
      email: 'budi.sales@automobil.co.id',
    },
    targetRoles: ['CUSTOMER'],
    timestamp: '15 menit yang lalu',
    createdAt: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
    read: false,
    priority: 'HIGH',
    actionUrl: '/dashboard/my-orders',
    actionLabel: 'Buka Surat Pesanan (SPK)',
    metadata: {
      referenceNo: 'SPK-2026-10-099',
      vehicleName: 'Honda CR-V 2.0 RS e:HEV',
      amount: 739000000,
      notes: 'Unit fisik siap diinspeksi akhir',
    },
  },
  {
    id: 'NOTIF-CUST-002',
    title: 'Konfirmasi Jadwal Uji Kendara (Test Drive)',
    message: 'Permohonan uji kendara unit Hyundai Ioniq 5 Signature Long Range Anda telah disetujui untuk sesi hari ini pukul 15:30 WIB di Showroom Utama AutoMobil IMS.',
    category: 'TEST_DRIVE',
    sourceModule: 'Armada & Test Drive',
    sender: {
      accountName: 'Advisor Showroom AutoMobil',
      accountId: 'USR-001',
      accountRole: 'Advisor Pelanggan',
      email: 'concierge@automobil.co.id',
    },
    targetRoles: ['CUSTOMER'],
    timestamp: '1 jam yang lalu',
    createdAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    read: false,
    priority: 'NORMAL',
    actionUrl: '/dashboard/my-activity',
    actionLabel: 'Buka Jadwal Test Drive',
    metadata: {
      referenceNo: 'TD-2026-10-088',
      vehicleName: 'Hyundai Ioniq 5 Signature Long Range',
      notes: 'Harap membawa SIM A fisik saat registrasi meja depan',
    },
  },
  {
    id: 'NOTIF-CUST-003',
    title: 'Pengingat Servis Berkala 10.000 KM',
    message: 'Kendaraan BMW 330i M Sport Anda direkomendasikan untuk pemeriksaan berkala 10.000 KM atau 6 bulan. Lakukan booking pit bengkel mandiri untuk mendapatkan prioritas antrean.',
    category: 'WORKSHOP',
    sourceModule: 'Bengkel & Purna Jual',
    sender: {
      accountName: 'Customer Service Bengkel',
      accountId: 'STF-007',
      accountRole: 'Bengkel Resmi',
      email: 'service@automobil.co.id',
    },
    targetRoles: ['CUSTOMER'],
    timestamp: 'Kemarin',
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    read: true,
    priority: 'NORMAL',
    actionUrl: '/dashboard/my-services',
    actionLabel: 'Reservasi Jadwal Servis',
    metadata: {
      vehicleName: 'BMW 330i M Sport',
    },
  },
  {
    id: 'NOTIF-CUST-004',
    title: 'Jawaban Pertanyaan Chat dari Sales Advisor',
    message: 'Tim Sales Advisor AutoMobil telah merespon pertanyaan Anda seputar opsi pembiayaan kredit bunga ringan dan ketersediaan warna unit armada showroom.',
    category: 'CRM',
    sourceModule: 'Chat & Konsultasi Showroom',
    sender: {
      accountName: 'Sales Advisor AutoMobil',
      accountId: 'USR-004',
      accountRole: 'Advisor Showroom',
      email: 'sales@automobil.co.id',
    },
    targetRoles: ['CUSTOMER'],
    timestamp: '2 hari yang lalu',
    createdAt: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
    read: true,
    priority: 'NORMAL',
    actionUrl: '/dashboard/chat',
    actionLabel: 'Buka Ruang Chat',
  },
];

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const isCustomer = user?.role === 'CUSTOMER';
  const storageKey = isCustomer
    ? `automobil_customer_notifications_${user?.id || 'guest'}`
    : 'automobil_staff_dealership_messages_v3';

  const [allNotifications, setAllNotifications] = useState<DealershipNotification[]>(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to load notifications from localStorage', e);
    }
    return isCustomer ? CUSTOMER_INITIAL_NOTIFICATIONS : STAFF_INITIAL_NOTIFICATIONS;
  });

  // Saat akun berganti antara staf dan customer, reload notifikasi sesuai akun
  useEffect(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setAllNotifications(parsed);
          return;
        }
      }
    } catch (e) {
      console.warn('Failed to reload notifications for user', e);
    }
    setAllNotifications(isCustomer ? CUSTOMER_INITIAL_NOTIFICATIONS : STAFF_INITIAL_NOTIFICATIONS);
  }, [storageKey, isCustomer]);

  // Simpan perubahan ke LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(allNotifications));
    } catch (e) {
      console.warn('Failed to persist notifications', e);
    }
  }, [allNotifications, storageKey]);

  // Filter notifikasi sesuai role akun yang aktif
  const notifications = useMemo(() => {
    if (!user?.role) return allNotifications;
    return allNotifications.filter((n) => {
      if (!n.targetRoles || n.targetRoles.length === 0) return true;
      return n.targetRoles.includes(user.role as UserRole);
    });
  }, [allNotifications, user?.role]);

  const unreadCount = useMemo(() => {
    return notifications.filter((n) => !n.read).length;
  }, [notifications]);

  const markAsRead = (id: string) => {
    setAllNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const markAllAsRead = () => {
    setAllNotifications((prev) =>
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
