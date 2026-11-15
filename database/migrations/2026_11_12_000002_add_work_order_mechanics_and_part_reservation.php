<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('work_order_mechanics')) {
            Schema::create('work_order_mechanics', function (Blueprint $table) {
                $table->id();
                $table->foreignId('work_order_id')->constrained('work_orders')->cascadeOnDelete();
                $table->foreignId('mechanic_id')->constrained('mechanics')->cascadeOnDelete();
                $table->timestamps();

                $table->unique(['work_order_id', 'mechanic_id']);
            });

            // Backfill mekanik utama yang sudah ada pada work_orders ke tabel pivot
            $existingOrders = DB::table('work_orders')
                ->whereNotNull('mechanic_id')
                ->get(['id', 'mechanic_id']);

            foreach ($existingOrders as $wo) {
                DB::table('work_order_mechanics')->insertOrIgnore([
                    'work_order_id' => $wo->id,
                    'mechanic_id' => $wo->mechanic_id,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }

        if (Schema::hasTable('work_order_parts') && !Schema::hasColumn('work_order_parts', 'stock_deducted')) {
            Schema::table('work_order_parts', function (Blueprint $table) {
                $table->boolean('stock_deducted')->default(false)->after('subtotal');
            });

            // Tandai part pada SPK yang sudah berjalan atau selesai sebagai sudah terpotong
            DB::table('work_order_parts')
                ->whereIn('work_order_id', function ($q) {
                    $q->select('id')
                        ->from('work_orders')
                        ->whereIn('status', ['IN_PROGRESS', 'COMPLETED', 'CLOSED']);
                })
                ->update(['stock_deducted' => true]);
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('work_order_parts') && Schema::hasColumn('work_order_parts', 'stock_deducted')) {
            Schema::table('work_order_parts', function (Blueprint $table) {
                $table->dropColumn('stock_deducted');
            });
        }

        Schema::dropIfExists('work_order_mechanics');
    }
};

