<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('trade_in_records', function (Blueprint $table) {
            $table->foreignId('inbound_procurement_id')
                ->nullable()
                ->after('sales_order_id')
                ->constrained('vehicle_inbound_procurements')
                ->nullOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('trade_in_records', function (Blueprint $table) {
            $table->dropForeign(['inbound_procurement_id']);
            $table->dropColumn('inbound_procurement_id');
        });
    }
};

