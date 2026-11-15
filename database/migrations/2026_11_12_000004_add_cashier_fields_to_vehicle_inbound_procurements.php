<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('vehicle_inbound_procurements', function (Blueprint $table) {
            if (! Schema::hasColumn('vehicle_inbound_procurements', 'do_reference_number')) {
                $table->string('do_reference_number', 100)->nullable()->after('ticket_number');
            }
            if (! Schema::hasColumn('vehicle_inbound_procurements', 'payment_status')) {
                $table->string('payment_status', 30)->default('UNPAID')->after('target_selling_price');
            }
            if (! Schema::hasColumn('vehicle_inbound_procurements', 'dp_amount')) {
                $table->decimal('dp_amount', 15, 2)->default(0)->after('payment_status');
            }
            if (! Schema::hasColumn('vehicle_inbound_procurements', 'vendor_bank_account')) {
                $table->string('vendor_bank_account', 150)->nullable()->after('vendor_contact_phone');
            }
        });
    }

    public function down(): void
    {
        Schema::table('vehicle_inbound_procurements', function (Blueprint $table) {
            foreach (['do_reference_number', 'payment_status', 'dp_amount', 'vendor_bank_account'] as $col) {
                if (Schema::hasColumn('vehicle_inbound_procurements', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};

