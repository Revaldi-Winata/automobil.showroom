<?php

namespace Database\Seeders;

use App\Models\Customer;
use App\Models\Lead;
use App\Models\Quotation;
use App\Models\User;
use App\Models\Vehicle;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

class QuotationSeeder extends Seeder
{
    /**
     * Seed 8 realistic demo quotations across all business statuses.
     */
    public function run(): void
    {
        $salesUser = User::where('role', 'SALES')->first() ?? User::where('email', 'sales@automobil.com')->first();
        $managerUser = User::where('role', 'SALES_MANAGER')->first() ?? User::where('email', 'sales.manager@automobil.com')->first();
        $vehicles = Vehicle::all();

        if ($vehicles->isEmpty()) {
            return;
        }

        $v1 = $vehicles->get(0);
        $v2 = $vehicles->get(1) ?? $v1;
        $v3 = $vehicles->get(2) ?? $v1;
        $v4 = $vehicles->get(3) ?? $v2;

        $demoData = [
            // 1. DRAFT (Diskon > 5 Juta, TC-FIN-01 Escalation Gate)
            [
                'customer' => [
                    'full_name' => 'Bambang Sutrisno',
                    'phone' => '081234567801',
                    'email' => 'bambang.sutrisno@gmail.com',
                    'city' => 'Jakarta Selatan',
                    'address' => 'Jl. Tebet Barat Dalam No. 14',
                    'classification' => 'INDIVIDUAL_REGULAR',
                ],
                'vehicle' => $v1,
                'discount' => 12000000,
                'trade_in' => 0,
                'status' => 'DRAFT',
                'valid_until' => Carbon::now()->addDays(14),
                'created_at' => Carbon::now()->subHours(4),
                'notes' => 'Pengajuan diskon khusus akhir tahun untuk pembelian unit keluarga. Menunggu otorisasi Sales Manager.',
            ],

            // 2. DRAFT (Diskon > 5 Juta + Trade In)
            [
                'customer' => [
                    'full_name' => 'Siti Rahmawati',
                    'phone' => '081234567802',
                    'email' => 'siti.rahma@yahoo.com',
                    'city' => 'Tangerang Selatan',
                    'address' => 'BSD City Sektor 1.2 Blok C No. 5',
                    'classification' => 'INDIVIDUAL_REGULAR',
                ],
                'vehicle' => $v2,
                'discount' => 8000000,
                'trade_in' => 85000000,
                'status' => 'DRAFT',
                'valid_until' => Carbon::now()->addDays(10),
                'created_at' => Carbon::now()->subHours(6),
                'notes' => 'Tukar tambah dengan Avanza Veloz 2018. Diskon diajukan di atas batas reguler staf sales.',
            ],

            // 3. ISSUED (Diskon <= 5 Juta, Auto-Approved)
            [
                'customer' => [
                    'full_name' => 'Hendro Kusumo',
                    'phone' => '081234567803',
                    'email' => 'hendro.kusumo@corporate.co.id',
                    'city' => 'Jakarta Barat',
                    'address' => 'Puri Indah Blok A2 No. 8',
                    'classification' => 'INDIVIDUAL_PRIORITY',
                ],
                'vehicle' => $v3,
                'discount' => 3500000,
                'trade_in' => 0,
                'status' => 'ISSUED',
                'valid_until' => Carbon::now()->addDays(14),
                'created_at' => Carbon::now()->subDays(1),
                'notes' => 'Diskon reguler showroom. Penawaran telah diserahkan langsung kepada calon pembeli.',
            ],

            // 4. ISSUED (Diskon <= 5 Juta, Auto-Approved)
            [
                'customer' => [
                    'full_name' => 'Dewi Lestari',
                    'phone' => '081234567804',
                    'email' => 'dewi.lestari@gmail.com',
                    'city' => 'Jakarta Timur',
                    'address' => 'Rawamangun Muka Raya No. 22',
                    'classification' => 'INDIVIDUAL_REGULAR',
                ],
                'vehicle' => $v4,
                'discount' => 4500000,
                'trade_in' => 0,
                'status' => 'ISSUED',
                'valid_until' => Carbon::now()->addDays(12),
                'created_at' => Carbon::now()->subDays(2),
                'notes' => 'Termasuk paket bonus kaca film dan karpet OEM showroom.',
            ],

            // 5. ISSUED (Diskon Besar Disetujui Manajer)
            [
                'customer' => [
                    'full_name' => 'Agus Prasetyo',
                    'phone' => '081234567805',
                    'email' => 'agus.prasetyo@bumn.go.id',
                    'city' => 'Jakarta Pusat',
                    'address' => 'Jl. Cempaka Putih Tengah No. 45',
                    'classification' => 'INDIVIDUAL_PRIORITY',
                ],
                'vehicle' => $v2,
                'discount' => 15000000,
                'trade_in' => 120000000,
                'status' => 'ISSUED',
                'valid_until' => Carbon::now()->addDays(7),
                'created_at' => Carbon::now()->subDays(3),
                'notes' => "Pengajuan diskon corporate loyalty program.\n[Approved by " . ($managerUser?->full_name ?? 'Sales Manager') . '] Disetujui dengan mempertimbangkan margin trade-in yang kompetitif.',
            ],

            // 6. ACCEPTED (Disetujui Konsumen & Berlanjut ke Booking)
            [
                'customer' => [
                    'full_name' => 'Rina Wulandari',
                    'phone' => '081234567806',
                    'email' => 'rina.wulandari@gmail.com',
                    'city' => 'Bekasi Barat',
                    'address' => 'Harapan Indah Cluster Dahlia Blok B No. 12',
                    'classification' => 'INDIVIDUAL_REGULAR',
                ],
                'vehicle' => $v1,
                'discount' => 5000000,
                'trade_in' => 0,
                'status' => 'ACCEPTED',
                'valid_until' => Carbon::now()->addDays(14),
                'created_at' => Carbon::now()->subDays(4),
                'notes' => 'Konsumen menyepakati harga bersih dan telah melakukan pembayaran uang tanda jadi pemesanan unit.',
            ],

            // 7. REJECTED (Ditolak oleh Sales Manager)
            [
                'customer' => [
                    'full_name' => 'Rudi Hermawan',
                    'phone' => '081234567807',
                    'email' => 'rudi.hermawan@outlook.com',
                    'city' => 'Depok',
                    'address' => 'Cinere Estate Blok D3 No. 9',
                    'classification' => 'INDIVIDUAL_REGULAR',
                ],
                'vehicle' => $v3,
                'discount' => 25000000,
                'trade_in' => 0,
                'status' => 'REJECTED',
                'valid_until' => Carbon::now()->addDays(5),
                'created_at' => Carbon::now()->subDays(5),
                'notes' => "Permintaan diskon khusus pembayaran tunai keras.\n[Rejected by " . ($managerUser?->full_name ?? 'Sales Manager') . '] Alasan: Diskon yang diminta melebihi pagu margin operasional cabang diler.',
            ],

            // 8. EXPIRED (Kadaluwarsa)
            [
                'customer' => [
                    'full_name' => 'Maya Indah',
                    'phone' => '081234567808',
                    'email' => 'maya.indah@email.com',
                    'city' => 'Jakarta Pusat',
                    'address' => 'Apartemen Sudirman Park Tower B Lt 15',
                    'classification' => 'INDIVIDUAL_REGULAR',
                ],
                'vehicle' => $v4,
                'discount' => 3000000,
                'trade_in' => 0,
                'status' => 'EXPIRED',
                'valid_until' => Carbon::now()->subDays(3),
                'created_at' => Carbon::now()->subDays(18),
                'notes' => 'Masa berlaku penawaran 14 hari telah habis tanpa ada respon lanjutan dari prospek.',
            ],
        ];

        foreach ($demoData as $index => $item) {
            $customer = Customer::firstOrCreate(
                ['phone' => $item['customer']['phone']],
                $item['customer']
            );

            $lead = Lead::firstOrCreate(
                [
                    'customer_id' => $customer->id,
                    'interested_vehicle_id' => $item['vehicle']->id,
                ],
                [
                    'lead_code' => 'LD-' . now()->format('Ymd') . '-' . str_pad((string) (1010 + $index), 4, '0', STR_PAD_LEFT),
                    'assigned_sales_id' => $salesUser?->id,
                    'source' => 'WALK_IN',
                    'status' => $item['status'] === 'ACCEPTED' ? 'BOOKING' : 'NEGOTIATION',
                    'priority_score' => 2,
                    'created_at' => $item['created_at'],
                ]
            );

            $vehiclePrice = (float) $item['vehicle']->price;
            $discount = (float) $item['discount'];
            $tradeIn = (float) $item['trade_in'];
            $netQuotation = max(0, $vehiclePrice - $discount - $tradeIn);

            $num = str_pad((string) (1001 + $index), 4, '0', STR_PAD_LEFT);
            $quotationNumber = "QT-202611-{$num}";

            Quotation::updateOrCreate(
                ['quotation_number' => $quotationNumber],
                [
                    'lead_id' => $lead->id,
                    'vehicle_id' => $item['vehicle']->id,
                    'vehicle_price' => $vehiclePrice,
                    'discount_amount' => $discount,
                    'estimated_trade_in' => $tradeIn,
                    'net_quotation' => $netQuotation,
                    'status' => $item['status'],
                    'valid_until' => $item['valid_until'],
                    'notes' => $item['notes'],
                    'created_at' => $item['created_at'],
                    'updated_at' => $item['created_at'],
                ]
            );
        }
    }
}
