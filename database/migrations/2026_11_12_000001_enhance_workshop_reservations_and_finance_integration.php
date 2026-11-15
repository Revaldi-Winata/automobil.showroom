<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Perluas role user menjadi string agar mendukung SPARE_PART_STAFF secara lintas-driver (MySQL & SQLite)
        Schema::table('users', function (Blueprint $table) {
            $table->string('role', 40)->default('CUSTOMER')->change();
        });

        // 2. Tabel Reservasi Servis Online (wajib login akun CUSTOMER; mendukung umum baru & pembeli showroom)
        Schema::create('service_reservations', function (Blueprint $table) {
            $table->id();
            $table->string('reservation_code', 50)->unique();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
            $table->foreignId('vehicle_id')->nullable()->constrained('vehicles')->nullOnDelete();
            $table->string('service_type', 40)->default('GENERAL_SERVICE_EXTERNAL')->index();
            $table->string('customer_name', 150);
            $table->string('customer_phone', 30);
            $table->string('vehicle_name', 150);
            $table->string('license_plate', 30)->index();
            $table->date('preferred_date')->index();
            $table->string('preferred_time', 10)->default('09:00');
            $table->text('complaint');
            $table->boolean('is_aftersales_warranty')->default(false);
            $table->string('status', 30)->default('PENDING')->index(); // PENDING, CHECKED_IN, CANCELLED
            $table->foreignId('work_order_id')->nullable()->constrained('work_orders')->nullOnDelete();
            $table->timestamps();
        });

        // 3. Tabel Penjualan Sparepart Langsung di Kasir Sparepart (OTC)
        Schema::create('spare_part_sales', function (Blueprint $table) {
            $table->id();
            $table->string('receipt_number', 50)->unique();
            $table->string('buyer_name', 150)->default('Pelanggan Umum');
            $table->string('buyer_phone', 30)->nullable();
            $table->foreignId('cashier_id')->nullable()->constrained('users')->nullOnDelete();
            $table->decimal('total_amount', 15, 2)->default(0);
            $table->string('payment_status', 30)->default('PAID')->index();
            $table->string('notes', 255)->nullable();
            $table->timestamps();
        });

        Schema::create('spare_part_sale_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('spare_part_sale_id')->constrained('spare_part_sales')->cascadeOnDelete();
            $table->foreignId('spare_part_id')->constrained('spare_parts')->restrictOnDelete();
            $table->integer('quantity')->default(1);
            $table->decimal('unit_price', 15, 2);
            $table->decimal('subtotal', 15, 2);
            $table->timestamps();
        });

        // 4. Pisahkan status pembayaran dan tanggal konfirmasi pada Work Order
        Schema::table('work_orders', function (Blueprint $table) {
            $table->string('payment_status', 30)->default('UNPAID')->after('status')->index();
            $table->dateTime('confirmed_at')->nullable()->after('completed_at');
        });

        // 5. Segmentasi pembukuan pada tabel payments (1 Rekening Resmi Showroom, 3 Pos Kasir)
        Schema::table('payments', function (Blueprint $table) {
            $table->string('transaction_category', 30)->default('SALES')->after('payment_number')->index();
            $table->foreignId('spare_part_sale_id')->nullable()->after('work_order_id')->constrained('spare_part_sales')->nullOnDelete();
            $table->decimal('cash_received', 15, 2)->nullable()->after('amount');
            $table->decimal('change_amount', 15, 2)->nullable()->after('cash_received');
            $table->string('payment_type', 40)->change();
            $table->string('payment_method', 40)->change();
        });

        // Backfill kategori transaksi pembayaran lama yang terhubung ke Work Order
        DB::table('payments')->whereNotNull('work_order_id')->update([
            'transaction_category' => 'WORKSHOP',
        ]);
    }

    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->dropForeign(['spare_part_sale_id']);
            $table->dropColumn(['transaction_category', 'spare_part_sale_id', 'cash_received', 'change_amount']);
        });

        Schema::table('work_orders', function (Blueprint $table) {
            $table->dropColumn(['payment_status', 'confirmed_at']);
        });

        Schema::dropIfExists('spare_part_sale_items');
        Schema::dropIfExists('spare_part_sales');
        Schema::dropIfExists('service_reservations');
    }
};

