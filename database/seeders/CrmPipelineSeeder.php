<?php

namespace Database\Seeders;

use App\Models\Customer;
use App\Models\Lead;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Database\Seeder;

class CrmPipelineSeeder extends Seeder
{
    /**
     * Seed 8 realistic demo leads across the 5 visual stages for Showroom Guest & CRM Pipeline.
     */
    public function run(): void
    {
        $salesUser = User::where('role', 'SALES')->first() ?? User::where('email', 'sales@automobil.com')->first();
        $salesManager = User::where('role', 'SALES_MANAGER')->first();
        $vehicles = Vehicle::all();

        $v1 = $vehicles->get(0);
        $v2 = $vehicles->get(1) ?? $v1;
        $v3 = $vehicles->get(2) ?? $v1;
        $v4 = $vehicles->get(3) ?? $v2;
        $v5 = $vehicles->get(4) ?? $v3;

        $leadsData = [
            // 1. Prospek Baru (LEAD) - Tamu Walk-in Panas
            [
                'customer' => [
                    'full_name' => 'Bambang Sutrisno',
                    'phone' => '081234567801',
                    'email' => 'bambang.sutrisno@gmail.com',
                    'city' => 'Jakarta Selatan',
                    'address' => 'Jl. Tebet Barat Dalam No. 14',
                    'classification' => 'INDIVIDUAL_REGULAR',
                ],
                'lead' => [
                    'lead_code' => 'LD-' . now()->format('Ymd') . '-1001',
                    'source' => 'WALK_IN',
                    'status' => 'LEAD',
                    'priority_score' => 3, // Panas
                    'interested_vehicle_id' => $v1?->id,
                    'budget_range' => 420000000,
                    'notes' => 'Datang langsung jam 10 pagi bersama keluarga, mencari MPV 7-seater untuk persiapan liburan akhir tahun.',
                    'assigned_sales_id' => $salesUser?->id,
                    'created_at' => now()->subHours(2),
                ],
            ],

            // 2. Prospek Baru (INQUIRY) - Online Catalog Inquiry
            [
                'customer' => [
                    'full_name' => 'Siti Rahmawati',
                    'phone' => '081234567802',
                    'email' => 'siti.rahma@yahoo.com',
                    'city' => 'Tangerang Selatan',
                    'address' => 'BSD City Sektor 1.2 Blok C No. 5',
                    'classification' => 'INDIVIDUAL_REGULAR',
                ],
                'lead' => [
                    'lead_code' => 'LD-' . now()->format('Ymd') . '-1002',
                    'source' => 'WEBSITE_CATALOG',
                    'status' => 'INQUIRY',
                    'priority_score' => 2, // Hangat
                    'interested_vehicle_id' => $v2?->id,
                    'budget_range' => 350000000,
                    'notes' => 'Tanya simulasi angsuran kredit DP 25% dan estimasi biaya perpanjangan STNK tahunan via website.',
                    'assigned_sales_id' => $salesUser?->id,
                    'created_at' => now()->subHours(4),
                ],
            ],

            // 3. Follow-up & Kunjungan (CONTACTED) - Tamu Walk-in Siap Test Drive
            [
                'customer' => [
                    'full_name' => 'Hendra Wijaya',
                    'phone' => '081234567803',
                    'email' => 'hendra.wijaya@outlook.com',
                    'city' => 'Jakarta Barat',
                    'address' => 'Taman Ratu Indah Blok D No. 22',
                    'classification' => 'INDIVIDUAL_VIP',
                ],
                'lead' => [
                    'lead_code' => 'LD-' . now()->subDays(1)->format('Ymd') . '-2001',
                    'source' => 'WALK_IN',
                    'status' => 'CONTACTED',
                    'priority_score' => 3, // Panas
                    'interested_vehicle_id' => $v3?->id,
                    'budget_range' => 600000000,
                    'notes' => 'Sudah berkunjung kemarin lusa. Sales sudah follow-up WhatsApp dan tamu berencana test drive Sabtu pagi ini.',
                    'assigned_sales_id' => $salesUser?->id,
                    'created_at' => now()->subDays(1),
                ],
            ],

            // 4. Follow-up & Kunjungan (INTERESTED) - WhatsApp Inquiry
            [
                'customer' => [
                    'full_name' => 'Dedi Kurniawan',
                    'phone' => '081234567804',
                    'email' => 'dedi.kurniawan@perusahaan.co.id',
                    'city' => 'Bekasi',
                    'address' => 'Kemang Pratama 2 Blok AL No. 8',
                    'classification' => 'INDIVIDUAL_REGULAR',
                ],
                'lead' => [
                    'lead_code' => 'LD-' . now()->subDays(2)->format('Ymd') . '-2002',
                    'source' => 'WHATSAPP_INQUIRY',
                    'status' => 'INTERESTED',
                    'priority_score' => 2, // Hangat
                    'interested_vehicle_id' => $v4?->id,
                    'budget_range' => 280000000,
                    'notes' => 'Sangat berminat setelah melihat foto detail interior. Sudah menerima berkas hasil inspeksi 160 titik.',
                    'assigned_sales_id' => $salesUser?->id,
                    'created_at' => now()->subDays(2),
                ],
            ],

            // 5. Negosiasi Harga (NEGOTIATION) - Walk-in Nego Diskon & Bonus
            [
                'customer' => [
                    'full_name' => 'Agus Setiawan',
                    'phone' => '081234567805',
                    'email' => 'agus.setiawan@gmail.com',
                    'city' => 'Jakarta Timur',
                    'address' => 'Rawamangun Muka No. 9',
                    'classification' => 'INDIVIDUAL_REGULAR',
                ],
                'lead' => [
                    'lead_code' => 'LD-' . now()->subDays(3)->format('Ymd') . '-3001',
                    'source' => 'WALK_IN',
                    'status' => 'NEGOTIATION',
                    'priority_score' => 3, // Panas
                    'interested_vehicle_id' => $v2?->id,
                    'budget_range' => 360000000,
                    'notes' => 'Tamu walk-in repeat order. Sedang negosiasi diskon harga OTR Rp 5 juta dan bonus kaca film full V-Kool.',
                    'assigned_sales_id' => $salesUser?->id,
                    'created_at' => now()->subDays(3),
                ],
            ],

            // 6. Tanda Jadi (BOOKING) - Booking Fee Terbayar
            [
                'customer' => [
                    'full_name' => 'dr. Linda Permatasari',
                    'phone' => '081234567806',
                    'email' => 'dr.linda.permata@hospital.id',
                    'city' => 'Jakarta Pusat',
                    'address' => 'Menteng Dalam Residence Kav. 12',
                    'classification' => 'INDIVIDUAL_VIP',
                ],
                'lead' => [
                    'lead_code' => 'LD-' . now()->subDays(4)->format('Ymd') . '-4001',
                    'source' => 'REFERRAL',
                    'status' => 'BOOKING',
                    'priority_score' => 3, // Panas
                    'interested_vehicle_id' => $v3?->id,
                    'budget_range' => 640000000,
                    'notes' => 'Tanda jadi reservasi unit Rp 5.000.000 sudah tercatat sah. Menunggu proses PO leasing BCA Finance.',
                    'assigned_sales_id' => $salesUser?->id,
                    'created_at' => now()->subDays(4),
                ],
            ],

            // 7. Selesai (SOLD) - Closing SPK Sukses
            [
                'customer' => [
                    'full_name' => 'Rudi Hermawan',
                    'phone' => '081234567807',
                    'email' => 'rudi.hermawan@techindo.com',
                    'city' => 'Depok',
                    'address' => 'Pesona Khayangan Estate Blok B-3',
                    'classification' => 'INDIVIDUAL_REGULAR',
                ],
                'lead' => [
                    'lead_code' => 'LD-' . now()->subDays(6)->format('Ymd') . '-5001',
                    'source' => 'WALK_IN',
                    'status' => 'SOLD',
                    'priority_score' => 3, // Panas
                    'interested_vehicle_id' => $v5?->id,
                    'budget_range' => 480000000,
                    'notes' => 'SPK lunas, dokumen BPKB/STNK selesai diproses. Serah terima unit berjalan lancar.',
                    'assigned_sales_id' => $salesUser?->id,
                    'created_at' => now()->subDays(6),
                ],
            ],

            // 8. Selesai (LOST) - Batal Beli
            [
                'customer' => [
                    'full_name' => 'Farhan Ramadhan',
                    'phone' => '081234567808',
                    'email' => 'farhan.ramadhan@gmail.com',
                    'city' => 'Bogor',
                    'address' => 'Bogor Nirwana Residence Cluster C',
                    'classification' => 'INDIVIDUAL_REGULAR',
                ],
                'lead' => [
                    'lead_code' => 'LD-' . now()->subDays(5)->format('Ymd') . '-5002',
                    'source' => 'PHONE_INQUIRY',
                    'status' => 'LOST',
                    'priority_score' => 1, // Dingin
                    'interested_vehicle_id' => $v1?->id,
                    'budget_range' => 300000000,
                    'notes' => 'Konsumen menunda pembelian mobil bekas karena mengalihkan anggaran untuk renovasi rumah.',
                    'lost_reason' => 'POSTPONED_PURCHASE',
                    'lost_reason_details' => 'Menunda pembelian mobil keluarga hingga kuartal depan karena alokasi renovasi rumah.',
                    'lost_at' => now()->subDays(1),
                    'assigned_sales_id' => $salesUser?->id,
                    'created_at' => now()->subDays(5),
                ],
            ],
        ];

        foreach ($leadsData as $data) {
            $customer = Customer::firstOrCreate(
                ['phone' => $data['customer']['phone']],
                $data['customer']
            );

            Lead::updateOrCreate(
                ['lead_code' => $data['lead']['lead_code']],
                array_merge($data['lead'], ['customer_id' => $customer->id])
            );
        }
    }
}
