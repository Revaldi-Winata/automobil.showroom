<?php

namespace Database\Seeders;

use App\Models\Brand;
use App\Models\Customer;
use App\Models\CustomerWishlist;
use App\Models\Vehicle;
use App\Models\VehicleModel;
use Illuminate\Database\Seeder;

class CustomerSeeder extends Seeder
{
    /**
     * Seed 8 data pelanggan realistis beserta wishlist mobil idaman.
     */
    public function run(): void
    {
        $customersData = [
            [
                'full_name' => 'Budi Santoso',
                'phone' => '081280010001',
                'email' => 'budi.santoso@gmail.com',
                'address' => 'Jl. Senopati No. 88, Kebayoran Baru',
                'city' => 'Jakarta Selatan',
                'occupation' => 'Direktur Operasional',
                'classification' => 'INDIVIDUAL_VIP',
            ],
            [
                'full_name' => 'Siti Rahmawati',
                'phone' => '081380010002',
                'email' => 'siti.rahma@yahoo.co.id',
                'address' => 'Jl. Dago Pakar Barat No. 14',
                'city' => 'Bandung',
                'occupation' => 'Dokter Spesialis',
                'classification' => 'INDIVIDUAL_VIP',
            ],
            [
                'full_name' => 'PT Nusantara Logistik Mandiri',
                'phone' => '081180010003',
                'email' => 'procurement@nusantaralogistik.co.id',
                'address' => 'Menara Sudirman Lt. 12, Jl. Jend. Sudirman Kav. 60',
                'city' => 'Jakarta Pusat',
                'occupation' => 'Perusahaan Logistik & Armada',
                'classification' => 'CORPORATE',
            ],
            [
                'full_name' => 'Andi Wijaya',
                'phone' => '081580010004',
                'email' => 'andi.wijaya@outlook.com',
                'address' => 'Perumahan CitraLand Blok G7 No. 21',
                'city' => 'Surabaya',
                'occupation' => 'Wiraswasta',
                'classification' => 'INDIVIDUAL_REGULAR',
            ],
            [
                'full_name' => 'CV Karya Maju Sejahtera',
                'phone' => '081680010005',
                'email' => 'operasional@karyamaju.id',
                'address' => 'Jl. Ahmad Yani No. 142, Kawasan Industri',
                'city' => 'Semarang',
                'occupation' => 'Kontraktor & Pengadaan',
                'classification' => 'CORPORATE',
            ],
            [
                'full_name' => 'Dewi Lestari',
                'phone' => '081780010006',
                'email' => 'dewi.lestari@gmail.com',
                'address' => 'Jl. Raya Puputan No. 55, Renon',
                'city' => 'Denpasar',
                'occupation' => 'Arsitek',
                'classification' => 'INDIVIDUAL_REGULAR',
            ],
            [
                'full_name' => 'Rizky Ramadhan',
                'phone' => '081880010007',
                'email' => 'rizky.ramadhan@gmail.com',
                'address' => 'BSD City Sektor 12, Cluster The Zora No. 9',
                'city' => 'Tangerang Selatan',
                'occupation' => 'Software Architect',
                'classification' => 'INDIVIDUAL_VIP',
            ],
            [
                'full_name' => 'Hendra Gunawan',
                'phone' => '081980010008',
                'email' => null,
                'address' => 'Jl. Kaliurang KM 7,5 No. 33',
                'city' => 'Yogyakarta',
                'occupation' => 'Pengusaha Kuliner',
                'classification' => 'INDIVIDUAL_REGULAR',
            ],
        ];

        $brands = Brand::all()->keyBy('name');
        $models = VehicleModel::all()->keyBy('name');
        $availableVehicle = Vehicle::where('status', 'AVAILABLE')->first();

        foreach ($customersData as $index => $data) {
            $customer = Customer::firstOrCreate(
                ['phone' => $data['phone']],
                $data
            );

            // Tambahkan wishlist untuk beberapa pelanggan agar KPI & matching banner terisi realistis
            if ($index === 0 && $customer->wishlists()->count() === 0) {
                $toyota = $brands->get('Toyota');
                $zenix = $models->get('Kijang Innova Zenix');
                CustomerWishlist::create([
                    'customer_id' => $customer->id,
                    'desired_brand_id' => $toyota?->id,
                    'desired_model_id' => $zenix?->id,
                    'desired_year_min' => 2022,
                    'desired_year_max' => 2025,
                    'desired_color' => 'Putih',
                    'desired_transmission' => 'AUTOMATIC',
                    'max_budget' => 650000000,
                    'is_matched' => $availableVehicle !== null,
                    'matched_vehicle_id' => $availableVehicle?->id,
                    'notes' => 'Prioritas varian hybrid atau kondisi terawat',
                ]);
            } elseif ($index === 1 && $customer->wishlists()->count() === 0) {
                $honda = $brands->get('Honda');
                CustomerWishlist::create([
                    'customer_id' => $customer->id,
                    'desired_brand_id' => $honda?->id,
                    'desired_year_min' => 2021,
                    'desired_year_max' => 2024,
                    'desired_color' => 'Hitam',
                    'desired_transmission' => 'CVT',
                    'max_budget' => 450000000,
                    'is_matched' => false,
                    'notes' => 'Mencari SUV atau MPV nyaman untuk keluarga',
                ]);
            } elseif ($index === 6 && $customer->wishlists()->count() === 0) {
                $hyundai = $brands->get('Hyundai');
                CustomerWishlist::create([
                    'customer_id' => $customer->id,
                    'desired_brand_id' => $hyundai?->id,
                    'desired_year_min' => 2023,
                    'desired_year_max' => 2026,
                    'desired_transmission' => 'AUTOMATIC',
                    'max_budget' => 800000000,
                    'is_matched' => false,
                    'notes' => 'Tertarik kendaraan listrik atau hybrid terbaru',
                ]);
            }
        }
    }
}
