/**
 * WhatsApp Link-Out Specification (Section 12 PRD)
 */
export const sanitizePhoneNumber = (phone: string): string => {
  // Hilangkan semua karakter non-digit dan ubah awalan 0 menjadi 62
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.startsWith('0')) {
    return '62' + cleaned.substring(1);
  }
  return cleaned;
};

export const generateWaLink = (
  phone: string,
  guestName: string,
  adminName: string,
  vehicleTitle?: string
): string => {
  const cleanPhone = sanitizePhoneNumber(phone);
  const unitContext = vehicleTitle ? ` terkait unit ${vehicleTitle}` : '';
  const text = `Halo Kak ${guestName}, saya ${adminName} dari AutoDealer. Menindaklanjuti pertanyaan Anda di web${unitContext}, apakah ada yang bisa kami bantu?`;
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
};

export const generatePublicGuestWaLink = (
  dealerPhone: string,
  guestName?: string,
  vehicleTitle?: string
): string => {
  const cleanPhone = sanitizePhoneNumber(dealerPhone || '081234567890');
  const nameIntro = guestName ? `Halo Admin AutoDealer, saya ${guestName}.` : 'Halo Admin AutoDealer,';
  const unitContext = vehicleTitle ? ` Saya tertarik dengan unit ${vehicleTitle}.` : '';
  const text = `${nameIntro}${unitContext} Mohon informasi lebih lanjut mengenai ketersediaan dan penawaran unit ini.`;
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
};

/**
 * WhatsApp Link-out untuk Follow-Up Tamu Showroom (PRD Section 11)
 */
export const generateShowroomGuestWaLink = (
  phone: string,
  guestName: string,
  salesName: string,
  vehicleTitle?: string
): string => {
  const cleanPhone = phone.replace(/\D/g, '').replace(/^0/, '62');
  const unitContext = vehicleTitle ? ` terkait unit ${vehicleTitle}` : '';
  const text = `Halo Pak/Bu ${guestName}, saya ${salesName} dari AutoDealer. Terima kasih telah berkunjung ke showroom kami. Menindaklanjuti diskusi kita${unitContext}, apakah ada informasi tambahan atau jadwal test drive yang bisa kami siapkan?`;
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
};

export const generateServiceReminderWaLink = (
  phone: string,
  customerName: string,
  serviceMileage: number,
  formattedDate: string,
  notes?: string
): string => {
  const cleanPhone = sanitizePhoneNumber(phone);
  const mileageLabel = serviceMileage.toLocaleString('id-ID');
  const noteContext = notes ? ` Catatan: ${notes}.` : '';
  const text = `Halo Bapak/Ibu ${customerName}, kami dari AutoMobil IMS ingin mengingatkan jadwal servis berkala kendaraan Anda (target ${mileageLabel} KM) pada ${formattedDate}.${noteContext} Silakan hubungi kami untuk konfirmasi reservasi bengkel.`;
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
};
