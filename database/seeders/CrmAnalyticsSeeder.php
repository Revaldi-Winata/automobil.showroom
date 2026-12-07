<?php

namespace Database\Seeders;

use App\Models\Customer;
use App\Models\FollowUp;
use App\Models\Lead;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class CrmAnalyticsSeeder extends Seeder
{
    /**
     * Seed 8 realistic CRM leads & 8 follow-up records for Rekap & Analisis CRM.
     * Covers priority opportunities, at-risk inactive leads (>= 4 days),
     * diverse LeadSource channels, and 7-day follow-up trends.
     */
    public function run(): void
    {
        $salesUsers = User::where('role', 'SALES')->get();
        $primarySales = $salesUsers->first() ?? User::where('email', 'sales@automobil.com')->first();
        $secondarySales = $salesUsers->get(1) ?? $primarySales;
        $vehicles = Vehicle::all();

        $v1 = $vehicles->get(0);
        $v2 = $vehicles->get(1) ?? $v1;
        $v3 = $vehicles->get(2) ?? $v1;
        $v4 = $vehicles->get(3) ?? $v2;

        $seedItems = [
            [
                'customer' => [
                    'full_name' => 'Prasetyo Adi Nugroho',
                    'phone' => '081390001001',
                    'email' => 'prasetyo.adi@example.com',
                    'city' => 'Jakarta Selatan',
                    'classification' => 'INDIVIDUAL_VIP',
                ],
                'lead' => [
                    'lead_code' => 'LD-ANL-202612-001',
                    'source' => 'EXHIBITION_EVENT',
                    'status' => 'BOOKING',
                    'priority_score' => 3,
                    'interested_vehicle_id' => $v1?->id,
                    'budget_range' => 580000000,
                    'notes' => 'Prospek pameran GIIAS, sudah tanda jadi booking unit.',
                    'assigned_sales_id' => $primarySales?->id,
                    'created_days_ago' => 3,
                    'inactive_days' => 1,
                ],
                'follow_up' => [
                    'days_ago' => 1,
                    'method' => 'PHONE_CALL',
                    'is_completed' => true,
                    'notes' => 'Konfirmasi kelengkapan dokumen SPK & jadwal akad kredit.',
                ],
            ],
            [
                'customer' => [
                    'full_name' => 'PT Sinar Logistik Nusantara',
                    'phone' => '081390001002',
                    'email' => 'procurement@sinarlogistik.co.id',
                    'city' => 'Jakarta Utara',
                    'classification' => 'CORPORATE',
                ],
                'lead' => [
                    'lead_code' => 'LD-ANL-202612-002',
                    'source' => 'CORPORATE_OUTBOUND',
                    'status' => 'NEGOTIATION',
                    'priority_score' => 3,
                    'interested_vehicle_id' => $v2?->id,
                    'budget_range' => 720000000,
                    'notes' => 'Negosiasi pengadaan armada operasional direksi.',
                    'assigned_sales_id' => $primarySales?->id,
                    'created_days_ago' => 5,
                    'inactive_days' => 2,
                ],
                'follow_up' => [
                    'days_ago' => 2,
                    'method' => 'EMAIL_OFFER',
                    'is_completed' => true,
                    'notes' => 'Pengiriman quotation fleet discount korporasi.',
                ],
            ],
            [
                'customer' => [
                    'full_name' => 'Nadia Kusuma Wardhani',
                    'phone' => '081390001003',
                    'email' => 'nadia.kusuma@example.com',
                    'city' => 'Tangerang',
                    'classification' => 'INDIVIDUAL_REGULAR',
                ],
                'lead' => [
                    'lead_code' => 'LD-ANL-202612-003',
                    'source' => 'SOCIAL_MEDIA',
                    'status' => 'NEGOTIATION',
                    'priority_score' => 2,
                    'interested_vehicle_id' => $v3?->id,
                    'budget_range' => 410000000,
                    'notes' => 'DM Instagram tertarik promo DP ringan akhir tahun.',
                    'assigned_sales_id' => $secondarySales?->id,
                    'created_days_ago' => 6,
                    'inactive_days' => 5,
                ],
                'follow_up' => [
                    'days_ago' => 5,
                    'method' => 'WHATSAPP_CHAT',
                    'is_completed' => false,
                    'notes' => 'Follow-up simulasi tenor 5 tahun belum direspons.',
                ],
            ],
            [
                'customer' => [
                    'full_name' => 'Rizky Maulana Akbar',
                    'phone' => '081390001004',
                    'email' => 'rizky.maulana@example.com',
                    'city' => 'Bekasi',
                    'classification' => 'INDIVIDUAL_REGULAR',
                ],
                'lead' => [
                    'lead_code' => 'LD-ANL-202612-004',
                    'source' => 'AI_ASSISTANT',
                    'status' => 'INTERESTED',
                    'priority_score' => 2,
                    'interested_vehicle_id' => $v4?->id,
                    'budget_range' => 340000000,
                    'notes' => 'Rekomendasi AI Assistant untuk SUV keluarga.',
                    'assigned_sales_id' => $primarySales?->id,
                    'created_days_ago' => 8,
                    'inactive_days' => 6,
                ],
                'follow_up' => [
                    'days_ago' => 3,
                    'method' => 'SHOWROOM_VISIT',
                    'is_completed' => false,
                    'notes' => 'Jadwal kunjungan lihat unit di showroom.',
                ],
            ],
            [
                'customer' => [
                    'full_name' => 'Dewi Anggraini',
                    'phone' => '081390001005',
                    'email' => 'dewi.anggraini@example.com',
                    'city' => 'Depok',
                    'classification' => 'INDIVIDUAL_REGULAR',
                ],
                'lead' => [
                    'lead_code' => 'LD-ANL-202612-005',
                    'source' => 'PHONE_INQUIRY',
                    'status' => 'CONTACTED',
                    'priority_score' => 1,
                    'interested_vehicle_id' => null,
                    'budget_range' => 295000000,
                    'notes' => 'Telepon masuk menanyakan stok city car matic.',
                    'assigned_sales_id' => $secondarySales?->id,
                    'created_days_ago' => 10,
                    'inactive_days' => 7,
                ],
                'follow_up' => [
                    'days_ago' => 4,
                    'method' => 'PHONE_CALL',
                    'is_completed' => true,
                    'notes' => 'Sudah dihubungi untuk kirim daftar stok tersedia.',
                ],
            ],
            [
                'customer' => [
                    'full_name' => 'Gunawan Wibisono',
                    'phone' => '081390001006',
                    'email' => 'gunawan.w@example.com',
                    'city' => 'Jakarta Barat',
                    'classification' => 'INDIVIDUAL_VIP',
                ],
                'lead' => [
                    'lead_code' => 'LD-ANL-202612-006',
                    'source' => 'WALK_IN',
                    'status' => 'SOLD',
                    'priority_score' => 3,
                    'interested_vehicle_id' => $v1?->id,
                    'budget_range' => 560000000,
                    'notes' => 'Closing tunai langsung di showroom.',
                    'assigned_sales_id' => $primarySales?->id,
                    'created_days_ago' => 12,
                    'inactive_days' => 2,
                ],
                'follow_up' => [
                    'days_ago' => 0,
                    'method' => 'SHOWROOM_VISIT',
                    'is_completed' => true,
                    'notes' => 'Serah terima unit & dokumentasi BASTK.',
                ],
            ],
            [
                'customer' => [
                    'full_name' => 'Taufik Hidayatullah',
                    'phone' => '081390001007',
                    'email' => 'taufik.h@example.com',
                    'city' => 'Bogor',
                    'classification' => 'INDIVIDUAL_REGULAR',
                ],
                'lead' => [
                    'lead_code' => 'LD-ANL-202612-007',
                    'source' => 'WHATSAPP_INQUIRY',
                    'status' => 'LOST',
                    'priority_score' => 1,
                    'interested_vehicle_id' => $v2?->id,
                    'budget_range' => 310000000,
                    'notes' => 'Batal karena pengajuan leasing ditolak.',
                    'lost_reason' => 'LEASING_REJECTED',
                    'assigned_sales_id' => $secondarySales?->id,
                    'created_days_ago' => 14,
                    'inactive_days' => 10,
                ],
                'follow_up' => [
                    'days_ago' => 6,
                    'method' => 'WHATSAPP_CHAT',
                    'is_completed' => true,
                    'notes' => 'Konfirmasi penutupan prospek.',
                ],
            ],
            [
                'customer' => [
                    'full_name' => 'Clarissa Tanuwijaya',
                    'phone' => '081390001008',
                    'email' => 'clarissa.t@example.com',
                    'city' => 'Jakarta Pusat',
                    'classification' => 'INDIVIDUAL_REGULAR',
                ],
                'lead' => [
                    'lead_code' => 'LD-ANL-202612-008',
                    'source' => 'WEBSITE_CATALOG',
                    'status' => 'INQUIRY',
                    'priority_score' => 2,
                    'interested_vehicle_id' => $v3?->id,
                    'budget_range' => 450000000,
                    'notes' => 'Minta jadwal test drive akhir pekan.',
                    'assigned_sales_id' => $primarySales?->id,
                    'created_days_ago' => 1,
                    'inactive_days' => 0,
                ],
                'follow_up' => [
                    'days_ago' => 0,
                    'method' => 'TEST_DRIVE_SESSION',
                    'is_completed' => false,
                    'notes' => 'Persiapan unit test drive hari ini.',
                ],
            ],
        ];

        foreach ($seedItems as $item) {
            $customer = Customer::firstOrCreate(
                ['phone' => $item['customer']['phone']],
                $item['customer']
            );

            $leadData = $item['lead'];
            $createdAt = now()->subDays($leadData['created_days_ago']);
            $updatedAt = now()->subDays($leadData['inactive_days']);

            $lead = Lead::updateOrCreate(
                ['lead_code' => $leadData['lead_code']],
                [
                    'customer_id' => $customer->id,
                    'assigned_sales_id' => $leadData['assigned_sales_id'],
                    'interested_vehicle_id' => $leadData['interested_vehicle_id'],
                    'source' => $leadData['source'],
                    'status' => $leadData['status'],
                    'priority_score' => $leadData['priority_score'],
                    'budget_range' => $leadData['budget_range'],
                    'notes' => $leadData['notes'],
                    'lost_reason' => $leadData['lost_reason'] ?? null,
                    'lost_at' => ($leadData['status'] === 'LOST') ? $updatedAt : null,
                ]
            );

            DB::table('leads')
                ->where('id', $lead->id)
                ->update([
                    'created_at' => $createdAt,
                    'updated_at' => $updatedAt,
                ]);

            $fuData = $item['follow_up'];
            $scheduledAt = now()->subDays($fuData['days_ago']);

            FollowUp::firstOrCreate(
                [
                    'lead_id' => $lead->id,
                    'notes' => $fuData['notes'],
                ],
                [
                    'sales_staff_id' => $leadData['assigned_sales_id'] ?? $primarySales?->id,
                    'method' => $fuData['method'],
                    'scheduled_date' => $scheduledAt,
                    'actual_date' => $fuData['is_completed'] ? $scheduledAt->copy()->addMinutes(30) : null,
                    'outcome_status' => $fuData['is_completed'] ? 'FOLLOWED_UP' : null,
                    'is_completed' => $fuData['is_completed'],
                ]
            );
        }
    }
}
