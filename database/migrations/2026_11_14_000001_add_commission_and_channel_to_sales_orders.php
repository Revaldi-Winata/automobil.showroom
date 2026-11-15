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
        Schema::table('sales_orders', function (Blueprint $table) {
            $table->string('channel_source', 40)->default('OFFLINE_WALKIN')->after('sales_id');
            $table->foreignId('online_sales_id')->nullable()->after('channel_source')->constrained('users')->nullOnDelete();
            $table->foreignId('offline_sales_id')->nullable()->after('online_sales_id')->constrained('users')->nullOnDelete();

            $table->decimal('commission_rate', 5, 2)->default(1.00)->after('outstanding_balance');
            $table->decimal('commission_total', 15, 2)->default(0)->after('commission_rate');
            $table->decimal('commission_online_percent', 5, 2)->default(0)->after('commission_total');
            $table->decimal('commission_offline_percent', 5, 2)->default(100)->after('commission_online_percent');
            $table->decimal('commission_online_amount', 15, 2)->default(0)->after('commission_offline_percent');
            $table->decimal('commission_offline_amount', 15, 2)->default(0)->after('commission_online_amount');
            $table->string('commission_status', 30)->default('PENDING')->after('commission_offline_amount');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('sales_orders', function (Blueprint $table) {
            $table->dropForeign(['online_sales_id']);
            $table->dropForeign(['offline_sales_id']);
            $table->dropColumn([
                'channel_source',
                'online_sales_id',
                'offline_sales_id',
                'commission_rate',
                'commission_total',
                'commission_online_percent',
                'commission_offline_percent',
                'commission_online_amount',
                'commission_offline_amount',
                'commission_status',
            ]);
        });
    }
};
