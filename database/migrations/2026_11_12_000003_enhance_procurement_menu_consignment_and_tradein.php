<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('vehicle_inbound_procurements', function (Blueprint $table) {
            if (! Schema::hasColumn('vehicle_inbound_procurements', 'admin_status')) {
                $table->string('admin_status', 30)->default('DRAFT')->after('stage');
            }
            if (! Schema::hasColumn('vehicle_inbound_procurements', 'inspection_status')) {
                $table->string('inspection_status', 30)->default('PENDING')->after('admin_status');
            }
            if (! Schema::hasColumn('vehicle_inbound_procurements', 'approval_status')) {
                $table->string('approval_status', 30)->default('PENDING')->after('inspection_status');
            }
            if (! Schema::hasColumn('vehicle_inbound_procurements', 'has_discrepancy')) {
                $table->boolean('has_discrepancy')->default(false)->after('approval_status');
            }
            if (! Schema::hasColumn('vehicle_inbound_procurements', 'arrival_discrepancy_notes')) {
                $table->text('arrival_discrepancy_notes')->nullable()->after('has_discrepancy');
            }
            if (! Schema::hasColumn('vehicle_inbound_procurements', 'trade_in_record_id')) {
                $table->unsignedBigInteger('trade_in_record_id')->nullable()->after('created_vehicle_id');
            }
        });

        // Backfill existing records so old stage values map cleanly to independent menu statuses
        DB::table('vehicle_inbound_procurements')->where('stage', 'APPROVED')->update([
            'admin_status' => 'COMPLETE',
            'inspection_status' => 'COMPLETED',
            'approval_status' => 'APPROVED',
        ]);
        DB::table('vehicle_inbound_procurements')->where('stage', 'REJECTED')->update([
            'approval_status' => 'REJECTED',
        ]);
        DB::table('vehicle_inbound_procurements')->where('stage', 'INSPECTION_COMPLETE')->update([
            'inspection_status' => 'COMPLETED',
        ]);
        DB::table('vehicle_inbound_procurements')->whereIn('stage', ['PRE_ADMIN_VERIFIED', 'PENDING_APPROVAL'])->update([
            'admin_status' => 'COMPLETE',
        ]);

        if (! Schema::hasTable('consignment_contracts')) {
            Schema::create('consignment_contracts', function (Blueprint $table) {
                $table->id();
                $table->foreignId('procurement_id')->constrained('vehicle_inbound_procurements')->cascadeOnDelete();
                $table->foreignId('vehicle_id')->nullable()->constrained('vehicles')->nullOnDelete();
                $table->string('consignor_name', 150);
                $table->string('consignor_phone', 30);
                $table->string('consignor_id_number', 50)->nullable();
                $table->string('consignor_bank_account', 150)->nullable();
                $table->decimal('agreed_owner_payout', 15, 2)->default(0);
                $table->string('commission_type', 20)->default('PERCENTAGE'); // PERCENTAGE | FIXED
                $table->decimal('commission_value', 15, 2)->default(0);
                $table->date('contract_start_date')->nullable();
                $table->date('contract_end_date')->nullable();
                $table->string('status', 30)->default('ACTIVE'); // ACTIVE | SOLD_PENDING_PAYOUT | SETTLED | RETURNED
                $table->timestamps();
            });
        }

        Schema::table('vehicles', function (Blueprint $table) {
            if (! Schema::hasColumn('vehicles', 'ownership_type')) {
                $table->string('ownership_type', 30)->default('DEALER_OWNED')->after('is_trade_in_stock');
            }
        });

        DB::table('vehicles')->where('is_trade_in_stock', true)->update([
            'ownership_type' => 'TRADE_IN',
        ]);

        Schema::table('trade_in_records', function (Blueprint $table) {
            if (! Schema::hasColumn('trade_in_records', 'variant_id')) {
                $table->unsignedBigInteger('variant_id')->nullable()->after('inbound_procurement_id');
            }
            if (! Schema::hasColumn('trade_in_records', 'vin')) {
                $table->string('vin', 50)->nullable()->after('license_plate');
            }
            if (! Schema::hasColumn('trade_in_records', 'engine_number')) {
                $table->string('engine_number', 50)->nullable()->after('vin');
            }
            if (! Schema::hasColumn('trade_in_records', 'color')) {
                $table->string('color', 50)->nullable()->after('engine_number');
            }
        });
    }

    public function down(): void
    {
        Schema::table('trade_in_records', function (Blueprint $table) {
            foreach (['variant_id', 'vin', 'engine_number', 'color'] as $col) {
                if (Schema::hasColumn('trade_in_records', $col)) {
                    $table->dropColumn($col);
                }
            }
        });

        Schema::table('vehicles', function (Blueprint $table) {
            if (Schema::hasColumn('vehicles', 'ownership_type')) {
                $table->dropColumn('ownership_type');
            }
        });

        Schema::dropIfExists('consignment_contracts');

        Schema::table('vehicle_inbound_procurements', function (Blueprint $table) {
            foreach (['admin_status', 'inspection_status', 'approval_status', 'has_discrepancy', 'arrival_discrepancy_notes', 'trade_in_record_id'] as $col) {
                if (Schema::hasColumn('vehicle_inbound_procurements', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};

