<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('work_orders', function (Blueprint $table) {
            $table->unsignedBigInteger('vehicle_id')->nullable()->change();
            $table->string('service_type', 40)->default('GENERAL_SERVICE_EXTERNAL')->after('order_number')->index();
            $table->string('external_vehicle_name', 150)->nullable()->after('vehicle_id');
            $table->string('external_license_plate', 30)->nullable()->after('external_vehicle_name')->index();
            $table->foreignId('mechanic_id')->nullable()->after('assigned_mechanic_id')->constrained('mechanics')->nullOnDelete();
        });

        Schema::table('spare_part_stock_histories', function (Blueprint $table) {
            $table->string('type', 50)->change();
        });
    }

    public function down(): void
    {
        Schema::table('work_orders', function (Blueprint $table) {
            $table->dropForeign(['mechanic_id']);
            $table->dropColumn([
                'service_type',
                'external_vehicle_name',
                'external_license_plate',
                'mechanic_id',
            ]);
        });
    }
};
