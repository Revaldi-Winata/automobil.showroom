<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // 1. Update refunds table: add processed_by_id and refunded_at, keep updated_at
        Schema::table('refunds', function (Blueprint $table) {
            if (!Schema::hasColumn('refunds', 'processed_by_id')) {
                $table->foreignId('processed_by_id')->nullable()->after('reason')->constrained('users')->nullOnDelete();
            }
            if (!Schema::hasColumn('refunds', 'refunded_at')) {
                $table->timestamp('refunded_at')->nullable()->after('processed_by_id');
            }
            if (!Schema::hasColumn('refunds', 'updated_at')) {
                $table->timestamp('updated_at')->nullable()->after('created_at');
            }
        });

        // Populate existing refunds refunded_at with processed_at or created_at if null
        $nowFunc = DB::getDriverName() === 'sqlite' ? "datetime('now')" : 'NOW()';
        DB::table('refunds')->whereNull('refunded_at')->update([
            'refunded_at' => DB::raw("COALESCE(processed_at, created_at, {$nowFunc})"),
        ]);

        // 2. Update financing_applications table status enum to match SoT
        // Enum: SUBMITTED, SURVEY_IN_PROGRESS, APPROVED, REJECTED, DISBURSED
        // We use ALTER TABLE statement for MySQL
        if (DB::getDriverName() === 'mysql') {
            DB::statement("ALTER TABLE financing_applications MODIFY COLUMN status ENUM('SUBMITTED', 'SURVEY_IN_PROGRESS', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'CANCELLED', 'DISBURSED') NOT NULL DEFAULT 'SUBMITTED'");
        }

        // Migrate any legacy UNDER_REVIEW to SURVEY_IN_PROGRESS
        DB::table('financing_applications')->where('status', 'UNDER_REVIEW')->update([
            'status' => 'SURVEY_IN_PROGRESS',
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('refunds', function (Blueprint $table) {
            if (Schema::hasColumn('refunds', 'processed_by_id')) {
                $table->dropForeign(['processed_by_id']);
                $table->dropColumn('processed_by_id');
            }
            if (Schema::hasColumn('refunds', 'refunded_at')) {
                $table->dropColumn('refunded_at');
            }
            if (Schema::hasColumn('refunds', 'updated_at')) {
                $table->dropColumn('updated_at');
            }
        });

        DB::statement("ALTER TABLE financing_applications MODIFY COLUMN status ENUM('SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'CANCELLED') NOT NULL DEFAULT 'SUBMITTED'");
    }
};

