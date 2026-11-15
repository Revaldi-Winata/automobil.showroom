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
        Schema::table('test_drives', function (Blueprint $table) {
            $table->string('booking_source', 30)->default('CUSTOMER_SELF')->after('status');
            $table->unsignedBigInteger('claimed_by_id')->nullable()->after('assigned_sales_id');
            $table->timestamp('claimed_at')->nullable()->after('claimed_by_id');
            $table->integer('start_odometer')->nullable()->after('driver_license_no');
            $table->integer('end_odometer')->nullable()->after('start_odometer');
            $table->text('pre_inspection_notes')->nullable()->after('end_odometer');
            $table->string('post_condition_status', 30)->nullable()->after('pre_inspection_notes');
            $table->text('incident_notes')->nullable()->after('post_condition_status');
            $table->boolean('has_conflict_alert')->default(false)->after('incident_notes');

            $table->foreign('claimed_by_id')->references('id')->on('users')->nullOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('test_drives', function (Blueprint $table) {
            $table->dropForeign(['claimed_by_id']);
            $table->dropColumn([
                'booking_source',
                'claimed_by_id',
                'claimed_at',
                'start_odometer',
                'end_odometer',
                'pre_inspection_notes',
                'post_condition_status',
                'incident_notes',
                'has_conflict_alert',
            ]);
        });
    }
};

