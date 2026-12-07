<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use App\Models\Brand;
use App\Models\VehicleModel;
use App\Models\VehicleVariant;
use App\Models\Vehicle;
use App\Models\VehiclePhoto;

class PublicShowroomCatalogSeeder extends Seeder
{
    public function run(): void
    {
        $items = [
            [
                'vin' => 'KMHKR81AFPU000001',
                'brand' => 'Hyundai',
                'model' => 'Ioniq 5',
                'category' => 'EV',
                'variant' => 'Signature Long Range',
                'year' => 2023,
                'transmission' => 'AUTOMATIC',
                'fuel_type' => 'ELECTRIC',
                'engine_capacity' => 0,
                'seat_capacity' => 5,
                'price' => 645000000,
                'mileage' => 11000,
                'color' => 'Gravity Gold Matte',
                'photo' => '/images/showroom/hyundai-ioniq5.jpg',
            ],
            [
                'vin' => 'MHFJW8EM0R0000002',
                'brand' => 'Toyota',
                'model' => 'Kijang Innova Zenix',
                'category' => 'MPV',
                'variant' => 'Q HV Modellista',
                'year' => 2024,
                'transmission' => 'CVT',
                'fuel_type' => 'HYBRID',
                'engine_capacity' => 1987,
                'seat_capacity' => 7,
                'price' => 568000000,
                'mileage' => 8500,
                'color' => 'Platinum White Pearl',
                'photo' => '/images/showroom/toyota-innova-zenix.jpg',
            ],
            [
                'vin' => 'MHRRU1850RJ000003',
                'brand' => 'Honda',
                'model' => 'HR-V',
                'category' => 'SUV',
                'variant' => 'SE',
                'year' => 2024,
                'transmission' => 'CVT',
                'fuel_type' => 'PETROL',
                'engine_capacity' => 1498,
                'seat_capacity' => 5,
                'price' => 395000000,
                'mileage' => 9200,
                'color' => 'Sand Khaki Pearl',
                'photo' => '/images/showroom/honda-hrv.jpg',
            ],
            [
                'vin' => 'MHFBA8GS0P0000004',
                'brand' => 'Toyota',
                'model' => 'Fortuner',
                'category' => 'SUV',
                'variant' => '2.8 VRZ GR Sport',
                'year' => 2023,
                'transmission' => 'AUTOMATIC',
                'fuel_type' => 'DIESEL',
                'engine_capacity' => 2755,
                'seat_capacity' => 7,
                'price' => 585000000,
                'mileage' => 15400,
                'color' => 'Attitude Black',
                'photo' => '/images/showroom/toyota-fortuner.jpg',
            ],
            [
                'vin' => 'MK2NCWPARPJ000005',
                'brand' => 'Mitsubishi',
                'model' => 'Xpander',
                'category' => 'MPV',
                'variant' => 'Ultimate',
                'year' => 2023,
                'transmission' => 'CVT',
                'fuel_type' => 'PETROL',
                'engine_capacity' => 1499,
                'seat_capacity' => 7,
                'price' => 278000000,
                'mileage' => 18100,
                'color' => 'Quartz White Pearl',
                'photo' => '/images/showroom/mitsubishi-xpander.jpg',
            ],
            [
                'vin' => 'LZWADAGA0R0000006',
                'brand' => 'Wuling',
                'model' => 'Air EV',
                'category' => 'EV',
                'variant' => 'Long Range',
                'year' => 2024,
                'transmission' => 'AUTOMATIC',
                'fuel_type' => 'ELECTRIC',
                'engine_capacity' => 0,
                'seat_capacity' => 4,
                'price' => 215000000,
                'mileage' => 4300,
                'color' => 'Pristine White',
                'photo' => '/images/showroom/wuling-air-ev.jpg',
            ],
            [
                'vin' => 'MHKFM5BA0P0000007',
                'brand' => 'Toyota',
                'model' => 'Avanza',
                'category' => 'MPV',
                'variant' => '1.5 G',
                'year' => 2023,
                'transmission' => 'CVT',
                'fuel_type' => 'PETROL',
                'engine_capacity' => 1496,
                'seat_capacity' => 7,
                'price' => 238000000,
                'mileage' => 21000,
                'color' => 'Silver Metallic',
                'photo' => '/images/showroom/toyota-avanza.jpg',
            ],
            [
                'vin' => 'MHRDD1850RJ000008',
                'brand' => 'Honda',
                'model' => 'Brio',
                'category' => 'City Car',
                'variant' => 'RS',
                'year' => 2024,
                'transmission' => 'CVT',
                'fuel_type' => 'PETROL',
                'engine_capacity' => 1199,
                'seat_capacity' => 5,
                'price' => 212000000,
                'mileage' => 6800,
                'color' => 'Phoenix Orange Pearl',
                'photo' => '/images/showroom/honda-brio.jpg',
            ],
        ];

        DB::transaction(function () use ($items) {
            foreach ($items as $item) {
                $brand = Brand::firstOrCreate(['name' => $item['brand']]);
                $model = VehicleModel::firstOrCreate(
                    ['brand_id' => $brand->id, 'name' => $item['model']],
                    ['category' => $item['category']]
                );
                $variant = VehicleVariant::firstOrCreate(
                    ['model_id' => $model->id, 'name' => $item['variant']],
                    [
                        'year' => $item['year'],
                        'engine_capacity' => $item['engine_capacity'],
                        'transmission' => $item['transmission'],
                        'fuel_type' => $item['fuel_type'],
                        'seat_capacity' => $item['seat_capacity'],
                        'base_price' => $item['price'],
                    ]
                );

                $vehicle = Vehicle::updateOrCreate(
                    ['vin' => $item['vin']],
                    [
                        'variant_id' => $variant->id,
                        'engine_number' => 'ENG-' . substr($item['vin'], -6),
                        'color' => $item['color'],
                        'odometer' => $item['mileage'],
                        'manufacture_year' => $item['year'],
                        'price' => $item['price'],
                        'status' => 'AVAILABLE',
                        'condition_type' => 'USED_CERTIFIED',
                        'ownership_type' => 'DEALER_OWNED',
                        'bpkb_status' => 'IN_HAND',
                        'stnk_status' => 'ACTIVE',
                    ]
                );

                VehiclePhoto::updateOrCreate(
                    ['vehicle_id' => $vehicle->id, 'is_primary' => true],
                    ['photo_url' => $item['photo'], 'caption' => $item['model'] . ' ' . $item['variant']]
                );
            }
        });
    }
}
