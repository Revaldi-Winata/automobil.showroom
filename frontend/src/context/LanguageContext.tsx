import React, { createContext, useContext, useState } from 'react';

type Language = 'id' | 'en';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: string) => string;
}

const translations: Record<Language, Record<string, string>> = {
  id: {
    'common.systemTitle': 'AutoMobil – Integrated Dealer Management System',
    'common.status': 'Status Sistem',
    'common.ready': 'Fondasi Siap Digunakan',
    'common.subtitle': 'Platform Manajemen Dealer Terpadu Otomotif Modern',
    'common.backendStatus': 'Koneksi Backend & Database',
    'common.frontendStatus': 'Antarmuka & Komponen Desain',
    'common.connected': 'Terhubung & Tersinkronisasi',
    'common.exploreCatalog': 'Eksplorasi Katalog',
    'common.login': 'Masuk Sistem',
    'common.register': 'Daftar Akun',
    'common.logout': 'Keluar',
    'common.all': 'Semua',
    'common.search': 'Pencarian...',
    'common.filter': 'Filter',
    'common.reset': 'Reset Filter',
    'common.actions': 'Aksi',
    'common.save': 'Simpan',
    'common.cancel': 'Batal',
    'common.loading': 'Memuat data...',
    'common.success': 'Berhasil',
    'common.error': 'Terjadi kesalahan',
    'nav.home': 'Beranda',
    'nav.catalog': 'Katalog Mobil',
    'nav.dashboard': 'Dasbor Operasional',
    'nav.crm': 'Manajemen Prospek (CRM)',
    'nav.inventory': 'Inventaris Showroom',
    'nav.users': 'Manajemen Staf',
    'nav.workshop': 'Bengkel & Suku Cadang',
    'nav.reports': 'Laporan Eksekutif',
    'auth.welcomeBack': 'Selamat Datang Kembali',
    'auth.loginSubtitle': 'Masuk ke portal operasional dealer AutoMobil IMS',
    'auth.createAccount': 'Buat Akun Pelanggan',
    'auth.registerSubtitle': 'Daftarkan diri Anda untuk kemudahan pemesanan dan jadwal test drive',
    'auth.email': 'Alamat Email',
    'auth.password': 'Kata Sandi',
    'auth.fullName': 'Nama Lengkap',
    'auth.phone': 'Nomor Telepon / WhatsApp',
    'auth.identityNumber': 'Nomor Identitas (KTP / NIK)',
    'auth.address': 'Alamat Domisili',
    'auth.city': 'Kota',
    'auth.quickDemoLogin': 'Masuk Cepat Mode Demo (8 Peran Sistem)',
    'auth.noAccount': 'Belum memiliki akun?',
    'auth.haveAccount': 'Sudah memiliki akun?',
    'catalog.title': 'Katalog Kendaraan Premium',
    'catalog.subtitle': 'Pilihan mobil berkualitas dengan jaminan inspeksi dan garansi resmi dealer',
    'catalog.totalUnits': 'Unit Tersedia',
    'catalog.brand': 'Merek',
    'catalog.category': 'Kategori',
    'catalog.transmission': 'Transmisi',
    'catalog.fuelType': 'Bahan Bakar',
    'catalog.priceRange': 'Rentang Harga',
    'catalog.specDetails': 'Lihat Spesifikasi Lengkap',
    'catalog.bookNow': 'Pesan Unit (Booking)',
    'catalog.testDrive': 'Jadwalkan Test Drive',
    'inventory.title': 'Manajemen Inventaris Kendaraan',
    'inventory.subtitle': 'Pelacakan stok fisik unit showroom dan mutasi status operasional',
    'inventory.addVehicle': 'Tambah Unit Baru',
    'inventory.vin': 'Nomor Rangka (VIN)',
    'inventory.engineNumber': 'Nomor Mesin',
    'inventory.plateNumber': 'Plat Polisi',
    'inventory.color': 'Warna',
    'inventory.odometer': 'Kilometer',
    'inventory.year': 'Tahun Pembuatan',
    'inventory.price': 'Harga OTR (IDR)',
    'inventory.status': 'Status Unit',
    'inventory.changeStatus': 'Ubah Status',
    'users.title': 'Manajemen Staf & Hak Akses',
    'users.subtitle': 'Kelola otorisasi 8 peran sistem AutoMobil IMS (Admin Only)',
    'users.addUser': 'Tambah Akun Staf',
    'users.role': 'Peran (Role)',
    'users.isActive': 'Status Akun',
    'users.active': 'Aktif',
    'users.inactive': 'Dinonaktifkan',
  },
  en: {
    'common.systemTitle': 'AutoMobil – Integrated Dealer Management System',
    'common.status': 'System Status',
    'common.ready': 'Baseline Ready for Development',
    'common.subtitle': 'Modern Integrated Automotive Dealership Management Platform',
    'common.backendStatus': 'Backend & Database Connection',
    'common.frontendStatus': 'UI & Design Components',
    'common.connected': 'Connected & Synchronized',
    'common.exploreCatalog': 'Explore Catalog',
    'common.login': 'Sign In',
    'common.register': 'Create Account',
    'common.logout': 'Sign Out',
    'common.all': 'All',
    'common.search': 'Search...',
    'common.filter': 'Filter',
    'common.reset': 'Reset Filter',
    'common.actions': 'Actions',
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.loading': 'Loading data...',
    'common.success': 'Success',
    'common.error': 'An error occurred',
    'nav.home': 'Home',
    'nav.catalog': 'Vehicle Catalog',
    'nav.dashboard': 'Operational Dashboard',
    'nav.crm': 'Lead Management (CRM)',
    'nav.inventory': 'Showroom Inventory',
    'nav.users': 'Staff Management',
    'nav.workshop': 'Workshop & Spare Parts',
    'nav.reports': 'Executive Reports',
    'auth.welcomeBack': 'Welcome Back',
    'auth.loginSubtitle': 'Sign in to access AutoMobil Dealership OS workspace',
    'auth.createAccount': 'Customer Registration',
    'auth.registerSubtitle': 'Register to unlock booking, test drive slots, and vehicle inquiries',
    'auth.email': 'Email Address',
    'auth.password': 'Password',
    'auth.fullName': 'Full Name',
    'auth.phone': 'Phone / WhatsApp',
    'auth.identityNumber': 'National ID / NIK',
    'auth.address': 'Street Address',
    'auth.city': 'City',
    'auth.quickDemoLogin': 'Quick Demo Switcher (8 System Roles)',
    'auth.noAccount': "Don't have an account?",
    'auth.haveAccount': 'Already have an account?',
    'catalog.title': 'Premium Vehicle Catalog',
    'catalog.subtitle': 'Handpicked automotive excellence backed by dealership warranty',
    'catalog.totalUnits': 'Units Available',
    'catalog.brand': 'Brand',
    'catalog.category': 'Category',
    'catalog.transmission': 'Transmission',
    'catalog.fuelType': 'Fuel Type',
    'catalog.priceRange': 'Price Range',
    'catalog.specDetails': 'View Specifications',
    'catalog.bookNow': 'Book Vehicle',
    'catalog.testDrive': 'Schedule Test Drive',
    'inventory.title': 'Vehicle Inventory Management',
    'inventory.subtitle': 'Physical showroom stock tracking and operational status mutation',
    'inventory.addVehicle': 'Add New Vehicle',
    'inventory.vin': 'VIN / Chassis No',
    'inventory.engineNumber': 'Engine Number',
    'inventory.plateNumber': 'License Plate',
    'inventory.color': 'Exterior Color',
    'inventory.odometer': 'Mileage (KM)',
    'inventory.year': 'Manufacture Year',
    'inventory.price': 'Listed Price (IDR)',
    'inventory.status': 'Vehicle Status',
    'inventory.changeStatus': 'Transition Status',
    'users.title': 'Staff & Access Management',
    'users.subtitle': 'Manage authorization across 8 system roles (Admin Only)',
    'users.addUser': 'Provision Staff Account',
    'users.role': 'Operational Role',
    'users.isActive': 'Account Status',
    'users.active': 'Active',
    'users.inactive': 'Deactivated',
  },
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('automobil-language');
    return saved === 'en' ? 'en' : 'id'; // Default Bahasa Indonesia
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('automobil-language', lang);
  };

  const toggleLanguage = () => {
    setLanguage(language === 'id' ? 'en' : 'id');
  };

  const t = (key: string): string => {
    return translations[language][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
