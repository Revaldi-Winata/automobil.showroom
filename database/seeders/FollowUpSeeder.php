<?php

namespace Database\Seeders;

use App\Models\FollowUp;
use App\Models\Lead;
use App\Models\User;
use Illuminate\Database\Seeder;

class FollowUpSeeder extends Seeder
{
    /**
     * Seed 8 realistic FollowUp (Jadwal Kontak) records covering all 5 methods and 4 due statuses.
     */
    public function run(): void
    {
        $salesUser = User::where('role', 'SALES')->first() ?? User::where('email', 'sales@automobil.com')->first();
        $salesManager = User::where('role', 'SALES_MANAGER')->first() ?? $salesUser;
        $leads = Lead::orderBy('id', 'asc')->get();

        if ($leads->isEmpty() || ! $salesUser) {
            return;
        }

        $nowJakarta = now('Asia/Jakarta');
        $todaySlot = $nowJakarta->hour < 22
            ? $nowJakarta->copy()->addHours(2)
            : $nowJakarta->copy()->endOfDay()->subMinutes(10);

        $records = [
            [
                'lead' => $leads->get(0),
                'sales_staff_id' => $salesUser->id,
                'method' => 'WHATSAPP_CHAT',
                'scheduled_date' => now('UTC')->subHours(5),
                'actual_date' => null,
                'notes' => 'Kirim brosur spesifikasi lengkap Toyota Innova Zenix Q HV beserta simulasi cicilan DP 20% tenor 4 tahun.',
                'outcome_status' => null,
                'is_completed' => false,
            ],
            [
                'lead' => $leads->get(1) ?? $leads->get(0),
                'sales_staff_id' => $salesUser->id,
                'method' => 'PHONE_CALL',
                'scheduled_date' => $todaySlot->copy()->setTimezone('UTC'),
                'actual_date' => null,
                'notes' => 'Telepon konfirmasi kesediaan waktu konsumen untuk diskusi paket kredit BCA Finance & estimasi pajak tahunan.',
                'outcome_status' => null,
                'is_completed' => false,
            ],
            [
                'lead' => $leads->get(2) ?? $leads->get(0),
                'sales_staff_id' => $salesUser->id,
                'method' => 'TEST_DRIVE_SESSION',
                'scheduled_date' => now('Asia/Jakarta')->addDays(1)->setTime(10, 0)->setTimezone('UTC'),
                'actual_date' => null,
                'notes' => 'Siapkan unit Honda Civic RS untuk sesi test drive rute BSD bersama keluarga Bapak Hendra.',
                'outcome_status' => null,
                'is_completed' => false,
            ],
            [
                'lead' => $leads->get(3) ?? $leads->get(0),
                'sales_staff_id' => $salesUser->id,
                'method' => 'SHOWROOM_VISIT',
                'scheduled_date' => now('Asia/Jakarta')->addDays(2)->setTime(14, 30)->setTimezone('UTC'),
                'actual_date' => null,
                'notes' => 'Pendampingan inspeksi fisik interior & eksterior BMW 320i M Sport serta pengecekan riwayat servis resmi.',
                'outcome_status' => null,
                'is_completed' => false,
            ],
            [
                'lead' => $leads->get(4) ?? $leads->get(0),
                'sales_staff_id' => $salesUser->id,
                'method' => 'EMAIL_OFFER',
                'scheduled_date' => now('UTC')->subDays(1),
                'actual_date' => null,
                'notes' => 'Kirim ulang penawaran resmi OTR beserta rincian diskon Rp 5 juta dan bonus kaca film V-Kool full body.',
                'outcome_status' => null,
                'is_completed' => false,
            ],
            [
                'lead' => $leads->get(5) ?? $leads->get(0),
                'sales_staff_id' => $salesUser->id,
                'method' => 'WHATSAPP_CHAT',
                'scheduled_date' => now('UTC')->subDays(2),
                'actual_date' => now('UTC')->subDays(2)->addHour(),
                'notes' => 'Follow-up kelengkapan berkas KTP, NPWP, dan slip gaji untuk pengajuan PO leasing BCA Finance.',
                'outcome_status' => 'Konsumen sudah mengirimkan seluruh dokumen persyaratan kredit melalui WhatsApp dan siap diverifikasi oleh pihak leasing pada hari kerja berikutnya.',
                'is_completed' => true,
            ],
            [
                'lead' => $leads->get(6) ?? $leads->get(0),
                'sales_staff_id' => $salesUser->id,
                'method' => 'PHONE_CALL',
                'scheduled_date' => now('UTC')->subDays(3),
                'actual_date' => now('UTC')->subDays(3)->addMinutes(25),
                'notes' => 'Konfirmasi jadwal pelunasan SPK dan koordinasi kesiapan dokumen BPKB/STNK untuk serah terima unit.',
                'outcome_status' => 'Pelunasan telah dikonfirmasi masuk ke rekening showroom, unit dijadwalkan serah terima akhir pekan.',
                'is_completed' => true,
            ],
            [
                'lead' => $leads->get(7) ?? $leads->get(0),
                'sales_staff_id' => $salesManager->id,
                'method' => 'SHOWROOM_VISIT',
                'scheduled_date' => now('Asia/Jakarta')->addDays(3)->setTime(11, 0)->setTimezone('UTC'),
                'actual_date' => null,
                'notes' => 'Kunjungan lanjutan dengan Sales Manager untuk menawarkan opsi unit alternatif yang sesuai anggaran kuartal depan.',
                'outcome_status' => null,
                'is_completed' => false,
            ],
        ];

        foreach ($records as $item) {
            $lead = $item['lead'];
            if (! $lead) {
                continue;
            }

            FollowUp::create([
                'lead_id' => $lead->id,
                'sales_staff_id' => $item['sales_staff_id'],
                'method' => $item['method'],
                'scheduled_date' => $item['scheduled_date'],
                'actual_date' => $item['actual_date'],
                'notes' => $item['notes'],
                'outcome_status' => $item['outcome_status'],
                'is_completed' => $item['is_completed'],
            ]);
        }
    }
}
