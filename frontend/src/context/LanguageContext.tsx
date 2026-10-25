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
    'nav.dashboard': 'Dasbor Operasional',
    'nav.crm': 'Manajemen Prospek (CRM)',
    'nav.inventory': 'Inventaris Unit',
    'nav.workshop': 'Bengkel & Suku Cadang',
    'nav.reports': 'Laporan Eksekutif',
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
    'common.login': 'System Sign In',
    'nav.dashboard': 'Operational Dashboard',
    'nav.crm': 'Lead Management (CRM)',
    'nav.inventory': 'Vehicle Inventory',
    'nav.workshop': 'Workshop & Spare Parts',
    'nav.reports': 'Executive Reports',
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
