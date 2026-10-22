import React, { createContext, useContext, useEffect, useState } from 'react';

export type Language = 'id' | 'en';

export interface Translations {
  [key: string]: {
    id: string;
    en: string;
  };
}

const translations: Translations = {
  // Common & Navigation
  'common.back': { id: 'Kembali', en: 'Back' },
  'common.close': { id: 'Tutup', en: 'Close' },
  'common.submit': { id: 'Kirim', en: 'Submit' },
  'common.cancel': { id: 'Batal', en: 'Cancel' },
  'common.search': { id: 'Cari', en: 'Search' },
  'common.viewAll': { id: 'Lihat Semua', en: 'View All' },
  'common.processing': { id: 'Memproses...', en: 'Processing...' },
  'common.copyright': {
    id: '© 2026 AutoMobil. Hak cipta dilindungi.',
    en: '© 2026 AutoMobil. All rights reserved.',
  },
  'common.terms': { id: 'Syarat & Ketentuan', en: 'Terms & Conditions' },
  'common.privacy': { id: 'Kebijakan Privasi', en: 'Privacy Policy' },

  // Navigation
  'nav.catalog': { id: 'Katalog Mobil', en: 'Vehicle Catalog' },
  'nav.newCars': { id: 'Katalog Mobil', en: 'Vehicle Catalog' },
  'nav.services': { id: 'Layanan & Pembiayaan', en: 'Services & Care' },
  'nav.testDrive': { id: 'Test Drive', en: 'Test Drive' },
  'nav.contact': { id: 'Kontak Showroom', en: 'Showroom & Contact' },
  'nav.serviceBooking': { id: 'Booking Servis Berkala', en: 'Periodic Service' },
  'nav.financing': { id: 'Simulasi Kredit & Leasing', en: 'Financing Calculator' },
  'nav.tradeIn': { id: 'Tukar Tambah (Trade-In)', en: 'Trade-In Valuation' },
  'nav.warranty': { id: 'Garansi Resmi 3 Tahun', en: 'Official 3-Year Warranty' },
  'nav.allVehicles': { id: 'Lihat Semua Unit', en: 'Browse All Inventory' },
  'nav.showrooms': { id: 'Kontak Showroom', en: 'Showroom & Contact' },
  'nav.signIn': { id: 'Masuk', en: 'Sign In' },
  'nav.register': { id: 'Daftar', en: 'Register' },
  'nav.dashboard': { id: 'Dashboard', en: 'Dashboard' },
  'nav.bookDrive': { id: 'Jadwalkan Test Drive', en: 'Book Test Drive' },

  // Auth Layout & Pages
  'auth.loginTitle': { id: 'Masuk', en: 'Sign In' },
  'auth.loginSubtitle': {
    id: 'Masukkan email dan kata sandi untuk mengakses akun Anda',
    en: 'Enter your email and password to access your account',
  },
  'auth.registerTitle': { id: 'Daftar Akun', en: 'Create Account' },
  'auth.registerSubtitle': {
    id: 'Daftar untuk reservasi unit, jadwal test drive, dan layanan purnajual',
    en: 'Register for vehicle reservations, test drives, and aftersales care',
  },
  'auth.forgotPasswordTitle': { id: 'Lupa Kata Sandi', en: 'Forgot Password' },
  'auth.forgotPasswordSubtitle': {
    id: 'Masukkan email terdaftar untuk menerima instruksi reset',
    en: 'Enter your registered email to receive reset instructions',
  },
  'auth.verifyOtpTitle': { id: 'Verifikasi Kode OTP', en: 'Verify OTP Code' },
  'auth.verifyOtpSubtitle': {
    id: 'Masukkan kode 6 digit yang dikirimkan ke perangkat Anda',
    en: 'Enter the 6-digit verification code sent to your device',
  },
  'auth.resetPasswordTitle': { id: 'Atur Kata Sandi Baru', en: 'Set New Password' },
  'auth.resetPasswordSubtitle': {
    id: 'Buat kata sandi baru yang aman untuk akun Anda',
    en: 'Create a new secure password for your account',
  },
  'auth.email': { id: 'Email', en: 'Email' },
  'auth.password': { id: 'Kata Sandi', en: 'Password' },
  'auth.confirmPassword': { id: 'Konfirmasi Kata Sandi', en: 'Confirm Password' },
  'auth.fullName': { id: 'Nama Lengkap', en: 'Full Name' },
  'auth.phone': { id: 'Nomor Telepon', en: 'Phone Number' },
  'auth.rememberMe': { id: 'Ingat saya', en: 'Remember me' },
  'auth.forgotPassword': { id: 'Lupa kata sandi?', en: 'Forgot password?' },
  'auth.signInButton': { id: 'Masuk', en: 'Sign In' },
  'auth.registerButton': { id: 'Daftar Akun', en: 'Create Account' },
  'auth.dontHaveAccount': { id: 'Belum punya akun?', en: "Don't have an account?" },
  'auth.alreadyHaveAccount': { id: 'Sudah punya akun?', en: 'Already have an account?' },
  'auth.registerLink': { id: 'Daftar', en: 'Register' },
  'auth.signInLink': { id: 'Masuk', en: 'Sign In' },
  'auth.byContinuing': { id: 'Dengan masuk, Anda menyetujui', en: 'By signing in, you agree to' },
  'auth.and': { id: 'serta', en: 'and' },
  'auth.agreeTerms': {
    id: 'Saya menyetujui Syarat & Ketentuan dan Kebijakan Privasi',
    en: 'I agree to the Terms & Conditions and Privacy Policy',
  },

  // Hero Section
  'hero.tag': {
    id: 'AUTHORIZED LUXURY AUTOMOTIVE DEALERSHIP',
    en: 'AUTHORIZED LUXURY AUTOMOTIVE DEALERSHIP',
  },
  'hero.headline': {
    id: 'Presisi, Keanggunan, dan Performa Tanpa Kompromi',
    en: 'Precision, Elegance & Uncompromised Performance',
  },
  'hero.subheadline': {
    id: 'Eksplorasi portofolio kendaraan mewah terkurasi dengan sertifikasi resmi, inspeksi 200 titik ketat, serta garansi menyeluruh untuk standar berkendara terbaik Anda.',
    en: 'Explore our curated portfolio of luxury vehicles featuring certified authenticity, rigorous 200-point inspection, and comprehensive warranty for an elevated journey.',
  },
  'hero.ctaExplore': { id: 'Jelajahi Koleksi Unit', en: 'Explore Inventory' },
  'hero.ctaTestDrive': { id: 'Jadwalkan Test Drive', en: 'Schedule Test Drive' },
  'hero.filterBody': { id: 'Tipe Bodi', en: 'Body Type' },
  'hero.filterCondition': { id: 'Kondisi Unit', en: 'Condition' },
  'hero.filterPrice': { id: 'Rentang Anggaran', en: 'Price Range' },
  'hero.filterSearchBtn': { id: 'Cari Mobil', en: 'Search Vehicles' },
  'hero.statUnits': { id: 'Unit Ready Stock', en: 'Available Units' },
  'hero.statInspection': { id: 'Inspeksi 200 Titik', en: '200-Point Inspection' },
  'hero.statWarranty': { id: 'Tahun Garansi Resmi', en: 'Years Official Warranty' },
  'hero.statAssistance': { id: '24/7 Concierge & Darurat', en: '24/7 Roadside Concierge' },

  // Dealership Backoffice Dashboard
  'dashboard.workspace': { id: 'Ruang Kerja', en: 'Workspace' },
  'dashboard.title': { id: 'Konsol Operasional Dealer', en: 'Dealership Operations Console' },
  'dashboard.subtitle': {
    id: 'Telemetri inventaris terpadu, antrian operasional, dan metrik bisnis real-time',
    en: 'Unified inventory telemetry, operational queue, and real-time business metrics',
  },
  'dashboard.roleStaff': { id: 'Mode Staf Showroom', en: 'Showroom Staff Mode' },
  'dashboard.roleCustomer': { id: 'Portal Pelanggan VIP', en: 'VIP Customer Portal' },
  'dashboard.showroomReady': { id: 'Kesiapan Showroom', en: 'Showroom Ready' },
  'dashboard.testDriveQueue': { id: 'Antrian Test Drive', en: 'Test Drive Queue' },
  'dashboard.myReservedVehicles': { id: 'Kendaraan Dipesan Saya', en: 'My Reserved Vehicles' },
  'dashboard.vipBookings': { id: 'Pemesanan VIP Saya', en: 'My VIP Bookings' },
  'dashboard.pdiSlots': { id: 'Slot Bay PDI', en: 'PDI Bay Slots' },
  'dashboard.activeFleet': { id: 'Armada Aktif', en: 'Active Fleet' },
  'dashboard.readyForHandover': { id: 'Unit Siap Serah Terima', en: 'Units Ready for Handover' },
  'dashboard.showroomAppointment': { id: 'Slot Jadwal Temu Showroom', en: 'Showroom Appointment Slot' },
  'dashboard.bookAppointment': { id: 'Jadwalkan Temu Showroom', en: 'Book Appointment' },
  'dashboard.testSkeleton': { id: 'Uji Skeleton Shimmer', en: 'Test Skeleton Shimmer' },

  // KPI Metrics
  'dashboard.monthlyRevenue': { id: 'Pendapatan Bulanan', en: 'Monthly Revenue' },
  'dashboard.spkBookings': { id: 'Pemesanan SPK', en: 'SPK Bookings' },
  'dashboard.pendingLeases': { id: 'Pengajuan Leasing', en: 'Pending Leases' },
  'dashboard.serviceBacklog': { id: 'Antrian Servis', en: 'Service Backlog' },
  'dashboard.onTarget': { id: 'Sesuai Target', en: 'On Target' },
  'dashboard.thisWeek': { id: 'Minggu ini', en: 'This week' },
  'dashboard.reviewNeeded': { id: 'Perlu Ditinjau', en: 'Review needed' },
  'dashboard.overCapacity': { id: 'Peringatan Kapasitas Penuh', en: 'Over capacity alert' },

  // Inventory Table
  'dashboard.inventoryTitle': { id: 'Inventaris Kendaraan Showroom', en: 'Showroom Vehicle Inventory' },
  'dashboard.inventorySubtitle': {
    id: 'Katalog fisik unit tersedia, dalam antrian servis, dan status booking',
    en: 'Physical catalog of available units, in-bay service, and booking status',
  },
  'dashboard.searchPlaceholder': { id: 'Cari berdasarkan VIN atau Model...', en: 'Search by VIN or Model...' },
  'dashboard.allBranches': { id: 'Semua Cabang', en: 'All Branches' },
  'dashboard.addUnit': { id: 'Tambah Unit Baru', en: 'Add New Unit' },
  'dashboard.colVin': { id: 'Nomor VIN / Rangka', en: 'VIN / Chassis No' },
  'dashboard.colModel': { id: 'Model Kendaraan', en: 'Vehicle Model' },
  'dashboard.colCategory': { id: 'Kategori', en: 'Category' },
  'dashboard.colPrice': { id: 'Harga OTR', en: 'OTR Price' },
  'dashboard.colStatus': { id: 'Status Unit', en: 'Unit Status' },
  'dashboard.colAction': { id: 'Aksi', en: 'Actions' },
  'dashboard.statusShowroom': { id: 'Tersedia', en: 'Available' },
  'dashboard.statusAvailable': { id: 'Tersedia', en: 'Available' },
  'dashboard.statusHoldDp': { id: 'Tahan DP (24j)', en: 'Hold DP (24h)' },
  'dashboard.statusInBay': { id: 'Inspeksi Bay PDI', en: 'In Bay Inspection' },
  'dashboard.statusReserved': { id: 'Dipesan (SPK)', en: 'Reserved (SPK)' },

  // Multi-Role Operational Views (Proposal Bab 1.5, 2.3.10 & 3.10)
  'dashboard.roleOverview': { id: 'Semua Operasional', en: 'All Operations' },
  'dashboard.roleSalesManager': { id: 'Sales Manager', en: 'Sales Manager' },
  'dashboard.roleInventoryStaff': { id: 'Staf Inventaris', en: 'Inventory Staff' },
  'dashboard.roleFinanceStaff': { id: 'Staf Keuangan', en: 'Finance Staff' },
  'dashboard.roleWorkshopStaff': { id: 'Staf Bengkel', en: 'Workshop Staff' },
  'dashboard.roleVipCustomer': { id: 'Pelanggan VIP', en: 'VIP Customer' },
  'dashboard.pdiChecklist': { id: 'Checklist PDI 10-Titik', en: '10-Point PDI Checklist' },
  'dashboard.mutationLogs': { id: 'Log Mutasi Cabang', en: 'Branch Mutation Logs' },
  'dashboard.orderLifecycle': { id: 'Siklus Pengiriman Order', en: 'Order Delivery Lifecycle' },

  // Sidebar Submenu & Profile
  'dashboard.myProfile': { id: 'Profil Saya', en: 'My Profile' },
  'dashboard.accountSettings': { id: 'Pengaturan Akun', en: 'Account Settings' },
  'dashboard.showroomFront': { id: 'Halaman Depan Showroom', en: 'Showroom Frontpage' },
  'dashboard.logout': { id: 'Keluar Sesi', en: 'Sign Out' },
  'dashboard.soon': { id: 'Segera', en: 'Soon' },
  'dashboard.library': { id: 'Library UI/UX', en: 'UI/UX Library' },
  'dashboard.copyCode': { id: 'Salin Kode', en: 'Copy Code' },
  'dashboard.copied': { id: 'Kode Disalin', en: 'Code Copied' },

  // Sidebar Multi-Menu Navigation (TASK-019)
  'sidebar.workspace': { id: 'Ruang Kerja', en: 'Workspace' },
  'sidebar.operations': { id: 'Operasional Showroom', en: 'Showroom Operations' },
  'sidebar.system': { id: 'Sistem & Desain', en: 'System & Design' },
  'sidebar.dashboard': { id: 'Ringkasan Dasbor', en: 'Dashboard Overview' },
  'sidebar.inventory': { id: 'Inventaris Unit', en: 'Vehicle Inventory' },
  'sidebar.crm': { id: 'CRM & Test Drive', en: 'CRM & Test Drive' },
  'sidebar.workshop': { id: 'Bengkel & Servis', en: 'Workshop & Service' },
  'sidebar.library': { id: 'Library UI/UX', en: 'UI/UX Library' },
  'sidebar.settings': { id: 'Pengaturan Sistem', en: 'System Settings' },

  // Operational Sub-modules Placeholders (TASK-019)
  'placeholder.statusDev': { id: 'Fase Rilis Q4 2026', en: 'Release Phase Q4 2026' },
  'placeholder.schemaReady': { id: 'Skema API Terintegrasi', en: 'API Schema Integrated' },
  'placeholder.backToDashboard': { id: 'Kembali ke Ringkasan Dasbor', en: 'Back to Dashboard Overview' },
  'placeholder.openLibrary': { id: 'Buka Katalog Library UI/UX', en: 'Open UI/UX Catalog' },
  'placeholder.plannedSpecs': { id: 'Fitur & Arsitektur Terjadwal', en: 'Planned Features & Architecture' },
  'placeholder.quickSummary': { id: 'Ringkasan Metrik Awal', en: 'Early Telemetry Summary' },
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: string, fallback?: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const LANGUAGE_STORAGE_KEY = 'automobil_lang';

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY) as Language | null;
    return saved === 'en' ? 'en' : 'id';
  });

  useEffect(() => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
  };

  const toggleLanguage = () => {
    setLanguageState((prev) => (prev === 'id' ? 'en' : 'id'));
  };

  const t = (key: string, fallback?: string): string => {
    const entry = translations[key];
    if (entry && entry[language]) {
      return entry[language];
    }
    return fallback ?? key;
  };

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        toggleLanguage,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
