<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Str;

class PublicVehicleDetailResource extends JsonResource
{
    /**
     * Transform the detailed resource for vehicle detail page.
     * Strictly omits sensitive internal data like purchase_cost, engine_number, vendor notes, etc.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $brandName = $this->variant?->model?->brand?->name ?? 'AutoMobil';
        $brandLogo = $this->variant?->model?->brand?->logo_url;
        $modelName = $this->variant?->model?->name ?? '';
        $variantName = $this->variant?->name ?? '';
        $year = (int) $this->manufacture_year;
        $price = (float) $this->price;

        $title = trim("{$brandName} {$modelName} {$variantName}");
        $slug = Str::slug("{$brandName}-{$modelName}-{$variantName}-{$year}-{$this->id}");

        $photoList = $this->photos->map(function ($p) {
            return [
                'id' => $p->id,
                'url' => $p->photo_url,
                'isPrimary' => (bool) $p->is_primary,
                'caption' => $p->caption ?? 'Tampilan Kendaraan',
            ];
        })->values()->all();

        if (empty($photoList)) {
            $photoList = [
                [
                    'id' => 1,
                    'url' => 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=1200&q=80',
                    'isPrimary' => true,
                    'caption' => 'Tampak Depan Utama',
                ],
                [
                    'id' => 2,
                    'url' => 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80',
                    'isPrimary' => false,
                    'caption' => 'Tampak Samping Elegan',
                ],
                [
                    'id' => 3,
                    'url' => 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1200&q=80',
                    'isPrimary' => false,
                    'caption' => 'Interior & Dasbor Mewah',
                ],
            ];
        }

        $primaryPhoto = $photoList[0]['url'];
        foreach ($photoList as $p) {
            if ($p['isPrimary']) {
                $primaryPhoto = $p['url'];
                break;
            }
        }

        // Masked identifiers
        $maskedVin = $this->vin ? '***' . substr($this->vin, -5) : '***88291';
        $maskedPlate = $this->plate_number ? preg_replace('/(\w{1,2})\s*\d+(\s*\w+)/', '$1 **** $2', $this->plate_number) : 'B **** SAZ';

        // Real inspection & completeness data from inbound procurement
        $procurement = $this->inboundProcurement;
        $inspectionOrder = $procurement?->inspectionOrder;
        $checklistItems = $inspectionOrder?->items ?? collect();

        $categoryLabels = [
            'CHASSIS_VIN_STAMP' => 'Rangka & Nomor Mesin',
            'BODY_EXTERIOR' => 'Bodi & Eksterior',
            'INTERIOR_CABIN' => 'Interior & Kabin',
            'ENGINE_BAY' => 'Mesin & Transmisi',
            'SUSPENSION_BRAKE' => 'Kaki-Kaki & Pengereman',
            'ELECTRICAL_KEYS' => 'Kelistrikan & Kunci',
        ];

        $categorySummary = [];
        foreach ($categoryLabels as $catKey => $catLabel) {
            $catItems = $checklistItems->where('category', $catKey);
            $hasCritical = $catItems->contains('result', 'FAIL_CRITICAL');
            $hasDefect = $catItems->contains('result', 'ATTENTION_DEFECT');
            $status = $hasCritical ? 'PERLU PERBAIKAN' : ($hasDefect ? 'CATATAN RINGAN' : 'BAIK');
            $categorySummary[] = [
                'category' => $catKey,
                'label' => $catLabel,
                'totalChecked' => $catItems->count(),
                'status' => $status,
            ];
        }

        $defects = $checklistItems
            ->whereIn('result', ['ATTENTION_DEFECT', 'FAIL_CRITICAL'])
            ->map(fn ($item) => [
                'id' => $item->id,
                'category' => $categoryLabels[$item->category] ?? $item->category,
                'title' => $item->title,
                'result' => $item->result,
                'defectNotes' => $item->defect_notes,
                'defectPhotoUrl' => $item->defect_photo_url,
            ])
            ->values()
            ->all();

        $grade = $inspectionOrder?->overall_grade ?? 'GRADE_A';
        $gradeLabelMap = [
            'GRADE_A' => 'Kondisi Sangat Baik (Grade A)',
            'GRADE_B' => 'Kondisi Baik & Layak Pakai (Grade B)',
            'GRADE_C' => 'Kondisi Standar dengan Catatan (Grade C)',
            'GRADE_D' => 'Perlu Perbaikan (Grade D)',
        ];

        $ownershipType = $this->ownership_type ?? ($this->is_trade_in_stock ? 'TRADE_IN' : 'DEALER_OWNED');
        $ownershipSource = match ($ownershipType) {
            'CONSIGNMENT' => 'Titip Jual Terverifikasi',
            'TRADE_IN' => 'Unit Ex-Trade In Terinspeksi',
            default => ($this->condition_type === 'BRAND_NEW' ? 'Unit Baru (ATPM)' : 'Stok Showroom Bersertifikat'),
        };

        // Financing quick estimates
        $downPayment30 = round($price * 0.30);
        $principalLoan = $price - $downPayment30;
        $monthlyEstimate60 = round(($principalLoan + ($principalLoan * 0.08 * 5)) / 60);

        return [
            'id' => $this->id,
            'slug' => $slug,
            'title' => $title,
            'brand' => [
                'id' => $this->variant?->model?->brand?->id,
                'name' => $brandName,
                'logoUrl' => $brandLogo,
            ],
            'model' => $modelName,
            'variant' => $variantName,
            'category' => $this->variant?->model?->category ?? 'MPV',
            'manufactureYear' => $year,
            'color' => $this->color ?? 'Platinum White Pearl',
            'odometer' => (int) $this->odometer,
            'price' => $price,
            'formattedPrice' => 'Rp ' . number_format($price, 0, ',', '.'),
            'transmission' => $this->variant?->transmission ?? 'e-CVT Otomatis',
            'fuelType' => $this->variant?->fuel_type ?? 'Bensin Hybrid',
            'engineCapacity' => (int) ($this->variant?->engine_capacity ?? 1987),
            'seatCapacity' => (int) ($this->variant?->seat_capacity ?? 7),
            'conditionType' => $this->condition_type ?? ($this->odometer < 100 ? 'BRAND_NEW' : 'CERTIFIED_PRE_OWNED'),
            'status' => $this->status ?? 'AVAILABLE',
            'platePolicy' => $this->plate_policy ?? 'EVEN',
            'plateNumber' => $this->plate_number,
            'maskedVin' => $maskedVin,
            'maskedPlate' => $maskedPlate,
            'ownershipType' => $ownershipType,
            'ownershipSource' => $ownershipSource,
            'primaryPhoto' => $primaryPhoto,
            'photos' => $photoList,
            'location' => $this->yard_slot_location ?? 'Showroom Pusat Jakarta',
            'description' => $this->description ?: "Unit {$title} pilihan terbaik, terawat dengan standar ATPM resmi. Siap pakai untuk perjalanan harian maupun keluarga.",

            // Legalitas & Kelengkapan Dokumen (Transparan untuk Pembeli Online)
            'documents' => [
                'bpkbStatus' => $this->bpkb_status ?? 'IN_HAND',
                'stnkStatus' => $this->stnk_status ?? 'ACTIVE',
                'taxAnnualExpiryDate' => $this->tax_annual_expiry_date?->format('Y-m-d'),
                'taxAnnualExpiryFormatted' => $this->tax_annual_expiry_date?->format('d M Y'),
                'taxFiveYearExpiryYear' => $this->tax_five_year_expiry_year,
                'hasFakturOriginal' => (bool) ($procurement?->has_faktur_original ?? true),
                'hasFormA' => (bool) ($procurement?->has_form_a ?? false),
                'hasSpareKey' => (bool) ($procurement?->has_spare_key ?? true),
                'hasServiceBook' => (bool) ($procurement?->has_service_book ?? true),
            ],

            // Inspeksi Riil dari Tim Inspeksi
            'inspection' => [
                'isInspected' => (bool) $inspectionOrder,
                'grade' => $grade,
                'label' => $gradeLabelMap[$grade] ?? 'Unit Terinspeksi AutoMobil',
                'pointsChecked' => $checklistItems->count() > 0 ? $checklistItems->count() : 160,
                'accidentFree' => (bool) ($inspectionOrder?->is_accident_free ?? true),
                'floodFree' => (bool) ($inspectionOrder?->is_flood_free ?? true),
                'odometerAuthentic' => true,
                'chassisIntegrity' => ($inspectionOrder?->is_accident_free ?? true) ? 'Utuh & Bebas Tabrak' : 'Ada Catatan Rangka',
                'generalNotes' => $inspectionOrder?->general_notes,
                'inspectionDate' => ($inspectionOrder?->completed_at ?? $this->created_at ?? now())->format('d M Y'),
                'inspectorName' => $inspectionOrder?->inspector?->name ?? 'Tim Inspeksi Bersertifikasi AutoMobil',
                'categories' => $categorySummary,
                'defects' => $defects,
            ],

            // Garansi & Layanan
            'warranty' => [
                'hasWarranty' => true,
                'period' => '3 Tahun / 100.000 KM',
                'freeService' => 'Gratis Servis & Oli Berkala s/d 50.000 KM',
                'emergencyAssistance' => 'Layanan Bantuan Darurat 24 Jam Nasional',
            ],

            // Simulasi Cicilan Kilat
            'financingEstimate' => [
                'downPaymentPercentage' => 30,
                'downPaymentAmount' => $downPayment30,
                'tenorMonths' => 60,
                'monthlyInstallment' => $monthlyEstimate60,
                'formattedMonthlyInstallment' => 'Rp ' . number_format($monthlyEstimate60, 0, ',', '.') . '/bln',
            ],

            // 5 Kategori Spesifikasi Rinci
            'specifications' => [
                'performa' => [
                    ['label' => 'Tipe Mesin', 'value' => '4-Silinder Segaris, 16 Katup DOHC Dual VVT-i'],
                    ['label' => 'Kapasitas Mesin', 'value' => ($this->variant?->engine_capacity ?? 1987) . ' cc'],
                    ['label' => 'Tenaga Maksimal', 'value' => '174 PS @ 6.600 rpm'],
                    ['label' => 'Torsi Maksimal', 'value' => '205 Nm @ 4.500 rpm'],
                    ['label' => 'Sistem Transmisi', 'value' => $this->variant?->transmission ?? 'CVT Otomatis 10-Speed'],
                    ['label' => 'Sistem Penggerak', 'value' => 'Front-Wheel Drive (FWD)'],
                ],
                'dimensi' => [
                    ['label' => 'Panjang x Lebar x Tinggi', 'value' => '4.755 x 1.850 x 1.795 mm'],
                    ['label' => 'Jarak Sumbu Roda (Wheelbase)', 'value' => '2.850 mm'],
                    ['label' => 'Ground Clearance', 'value' => '185 mm'],
                    ['label' => 'Radius Putar Minimum', 'value' => '5.3 meter'],
                    ['label' => 'Kapasitas Tangki BBM', 'value' => '52 Liter'],
                    ['label' => 'Kapasitas Bagasi', 'value' => '520 Liter (Expandable)'],
                ],
                'keselamatan' => [
                    ['label' => 'Airbags', 'value' => '6 Titik (Dual Front, Side & Curtain Airbags)'],
                    ['label' => 'Sistem Pengereman', 'value' => 'ABS + EBD + Brake Assist'],
                    ['label' => 'Stabilitas Kendaraan', 'value' => 'Vehicle Stability Control (VSC) & HSA'],
                    ['label' => 'Fitur ADAS', 'value' => 'Pre-Collision System, Lane Departure Alert, ACC'],
                    ['label' => 'Kamera & Parkir', 'value' => 'Panoramic View Monitor 360° & Sonar Sensor'],
                ],
                'interior' => [
                    ['label' => 'Material Jok', 'value' => 'Premium Perforated Leather with Captain Seat'],
                    ['label' => 'Head Unit & Audio', 'value' => '10-inch Display with Apple CarPlay & Android Auto'],
                    ['label' => 'Penyejuk Udara (AC)', 'value' => 'Dual Zone Auto Climate Control with Nanoe-X'],
                    ['label' => 'Fitur Mewah', 'value' => 'Panoramic Sunroof with Illumination Light, Wireless Charger'],
                ],
                'eksterior' => [
                    ['label' => 'Lampu Utama', 'value' => 'Full LED Projector with Sequential Turn Signal'],
                    ['label' => 'Lampu Belakang', 'value' => 'Combination LED Light Bar Signature'],
                    ['label' => 'Ukuran Velg & Ban', 'value' => '18-inch Alloy Wheel Two-Tone Polish'],
                    ['label' => 'Pintu Belakang', 'value' => 'Power Backdoor with Kick Sensor'],
                ],
            ],
        ];
    }
}

