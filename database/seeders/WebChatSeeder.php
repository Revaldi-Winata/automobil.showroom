<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Vehicle;
use App\Models\WebChatMessage;
use App\Models\WebChatRoom;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class WebChatSeeder extends Seeder
{
    /**
     * Seed dummy web chat rooms and messages with diverse statuses.
     */
    public function run(): void
    {
        $admin = User::where('role', 'ADMIN')->first() ?? User::first();
        $sales = User::where('role', 'SALES')->first() ?? $admin;

        $vehicles = Vehicle::with('variant.model.brand')->take(10)->get();

        $roomsData = [
            [
                'guest_name' => 'Budi Santoso',
                'guest_phone' => '081234567890',
                'vehicle_index' => 0,
                'status' => 'OPEN',
                'admin_id' => null,
                'minutes_ago' => 8,
                'messages' => [
                    [
                        'sender_type' => 'GUEST',
                        'message' => 'Halo admin, apakah unit ini masih tersedia di showroom? Bisa nego tipis untuk pembayaran tunai?',
                        'is_read' => false,
                        'offset_min' => 8,
                    ],
                ],
            ],
            [
                'guest_name' => 'Rina Kartika',
                'guest_phone' => '081398765432',
                'vehicle_index' => 1,
                'status' => 'OPEN',
                'admin_id' => null,
                'minutes_ago' => 25,
                'messages' => [
                    [
                        'sender_type' => 'GUEST',
                        'message' => 'Selamat sore, untuk simulasi kredit DP 20% tenor 4 tahun angsurannya kisaran berapa per bulan ya?',
                        'is_read' => false,
                        'offset_min' => 25,
                    ],
                ],
            ],
            [
                'guest_name' => 'Hendro Wijaya',
                'guest_phone' => '082155667788',
                'vehicle_index' => 2,
                'status' => 'ACTIVE',
                'admin_id' => $admin?->id,
                'minutes_ago' => 40,
                'messages' => [
                    [
                        'sender_type' => 'GUEST',
                        'message' => 'Halo, saya tertarik dengan unit ini. Apakah dokumen BPKB dan STNK lengkap dan asli?',
                        'is_read' => true,
                        'offset_min' => 45,
                    ],
                    [
                        'sender_type' => 'ADMIN',
                        'sender_id' => $admin?->id,
                        'message' => 'Halo Pak Hendro, seluruh dokumen kami jamin 100% legalitasnya, tangan pertama dan pajak masih hidup. Bisa kami jadwalkan inspeksi unit besok?',
                        'is_read' => true,
                        'offset_min' => 42,
                    ],
                    [
                        'sender_type' => 'GUEST',
                        'message' => 'Boleh mas, besok siang sekitar jam 2 saya mampir ke showroom bersama istri.',
                        'is_read' => true,
                        'offset_min' => 40,
                    ],
                ],
            ],
            [
                'guest_name' => 'Dewi Anggraini',
                'guest_phone' => '081822334455',
                'vehicle_index' => 3,
                'status' => 'ACTIVE',
                'admin_id' => $sales?->id,
                'minutes_ago' => 90,
                'messages' => [
                    [
                        'sender_type' => 'GUEST',
                        'message' => 'Siang tim AutoDealer, apakah showroom menerima tukar tambah (trade-in) dengan mobil lama saya?',
                        'is_read' => true,
                        'offset_min' => 95,
                    ],
                    [
                        'sender_type' => 'ADMIN',
                        'sender_id' => $sales?->id,
                        'message' => 'Siang Ibu Dewi, tentu kami melayani fasilitas trade-in dengan harga penaksiran terbaik. Boleh tahu merk dan tahun mobil lama Ibu?',
                        'is_read' => true,
                        'offset_min' => 92,
                    ],
                    [
                        'sender_type' => 'GUEST',
                        'message' => 'Avanza 1.3 G Manual tahun 2018 warna silver mas. Kondisi mesin mulus.',
                        'is_read' => true,
                        'offset_min' => 90,
                    ],
                ],
            ],
            [
                'guest_name' => 'Agus Pratama',
                'guest_phone' => '081766554433',
                'vehicle_index' => 4,
                'status' => 'CONVERTED_LEAD',
                'admin_id' => $admin?->id,
                'minutes_ago' => 180,
                'messages' => [
                    [
                        'sender_type' => 'GUEST',
                        'message' => 'Halo, saya berminat serius dengan unit ini. Tolong buatkan estimasi penawaran harga terbaik.',
                        'is_read' => true,
                        'offset_min' => 190,
                    ],
                    [
                        'sender_type' => 'ADMIN',
                        'sender_id' => $admin?->id,
                        'message' => 'Baik Pak Agus, penawaran harga spesial sudah kami susun dan datanya kami masukkan ke sistem prospek showroom kami.',
                        'is_read' => true,
                        'offset_min' => 185,
                    ],
                    [
                        'sender_type' => 'SYSTEM',
                        'message' => 'Diskusi telah dikonversi menjadi Prospek Lead #LEAD-20261128-4821 oleh System Administrator',
                        'is_read' => true,
                        'offset_min' => 180,
                    ],
                ],
            ],
            [
                'guest_name' => 'Farhan Maulana',
                'guest_phone' => '085211223344',
                'vehicle_index' => 5,
                'status' => 'CONVERTED_LEAD',
                'admin_id' => $sales?->id,
                'minutes_ago' => 360,
                'messages' => [
                    [
                        'sender_type' => 'GUEST',
                        'message' => 'Saya sepakat ambil unit ini mas, apakah bisa langsung kunci tanda jadi hari ini?',
                        'is_read' => true,
                        'offset_min' => 380,
                    ],
                    [
                        'sender_type' => 'ADMIN',
                        'sender_id' => $sales?->id,
                        'message' => 'Bisa sekali Pak Farhan, formulir SPK sudah kami terbitkan ke sistem penjualan showroom.',
                        'is_read' => true,
                        'offset_min' => 370,
                    ],
                    [
                        'sender_type' => 'SYSTEM',
                        'message' => 'Diskusi telah diteruskan ke Dokumen Transaksi #SO-20261128-1092',
                        'is_read' => true,
                        'offset_min' => 360,
                    ],
                ],
            ],
            [
                'guest_name' => 'Citra Lestari',
                'guest_phone' => '081900112233',
                'vehicle_index' => 6,
                'status' => 'CLOSED',
                'admin_id' => $admin?->id,
                'minutes_ago' => 720,
                'messages' => [
                    [
                        'sender_type' => 'GUEST',
                        'message' => 'Halo, apakah unit mobil ini masih ada?',
                        'is_read' => true,
                        'offset_min' => 730,
                    ],
                    [
                        'sender_type' => 'ADMIN',
                        'sender_id' => $admin?->id,
                        'message' => 'Halo Kak Citra, mohon maaf unit ini baru saja laku terjual kemarin sore. Namun ada varian sejenis yang sedang masuk inspeksi showroom.',
                        'is_read' => true,
                        'offset_min' => 725,
                    ],
                    [
                        'sender_type' => 'GUEST',
                        'message' => 'Baik mas, terima kasih banyak informasinya.',
                        'is_read' => true,
                        'offset_min' => 722,
                    ],
                    [
                        'sender_type' => 'SYSTEM',
                        'message' => 'Diskusi ditutup oleh System Administrator',
                        'is_read' => true,
                        'offset_min' => 720,
                    ],
                ],
            ],
            [
                'guest_name' => 'Wahyu Hidayat',
                'guest_phone' => '087812348899',
                'vehicle_index' => null,
                'status' => 'CLOSED',
                'admin_id' => $sales?->id,
                'minutes_ago' => 1440,
                'messages' => [
                    [
                        'sender_type' => 'GUEST',
                        'message' => 'Lokasi showroom fisik di mana ya? Buka sampai jam berapa kalau hari Minggu?',
                        'is_read' => true,
                        'offset_min' => 1450,
                    ],
                    [
                        'sender_type' => 'ADMIN',
                        'sender_id' => $sales?->id,
                        'message' => 'Halo Pak Wahyu, showroom kami berlokasi di Jl. Otista Raya No. 128 Jakarta Timur. Buka setiap hari hingga pukul 18.00 WIB.',
                        'is_read' => true,
                        'offset_min' => 1445,
                    ],
                    [
                        'sender_type' => 'GUEST',
                        'message' => 'Baik, akhir pekan ini saya jadwalkan mampir. Terima kasih infonya.',
                        'is_read' => true,
                        'offset_min' => 1442,
                    ],
                    [
                        'sender_type' => 'SYSTEM',
                        'message' => 'Diskusi ditutup oleh Sales Executive',
                        'is_read' => true,
                        'offset_min' => 1440,
                    ],
                ],
            ],
        ];

        foreach ($roomsData as $r) {
            $vehicleId = null;
            if ($r['vehicle_index'] !== null && isset($vehicles[$r['vehicle_index']])) {
                $vehicleId = $vehicles[$r['vehicle_index']]->id;
            }

            $roomTime = Carbon::now()->subMinutes($r['minutes_ago']);

            $room = WebChatRoom::create([
                'session_token' => (string) Str::uuid(),
                'guest_name' => $r['guest_name'],
                'guest_phone' => $r['guest_phone'],
                'vehicle_id' => $vehicleId,
                'status' => $r['status'],
                'admin_id' => $r['admin_id'],
                'sales_order_id' => null,
                'ip_address' => '127.0.0.1',
                'user_agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
                'last_message_at' => $roomTime,
                'created_at' => $roomTime,
                'updated_at' => $roomTime,
            ]);

            foreach ($r['messages'] as $m) {
                $msgTime = Carbon::now()->subMinutes($m['offset_min']);
                WebChatMessage::create([
                    'room_id' => $room->id,
                    'sender_type' => $m['sender_type'],
                    'sender_id' => $m['sender_id'] ?? null,
                    'message' => $m['message'],
                    'is_read' => $m['is_read'],
                    'created_at' => $msgTime,
                    'updated_at' => $msgTime,
                ]);
            }
        }
    }
}
