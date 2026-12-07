<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('leasing_providers')) {
            Schema::create('leasing_providers', function (Blueprint $table) {
                $table->id();
                $table->string('name', 100)->unique();
                $table->string('code', 30)->nullable()->unique();
                $table->decimal('default_interest_rate', 5, 2)->default(4.50);
                $table->boolean('is_active')->default(true);
                $table->timestamps();
            });
        }

        // Seed 5 default leasing providers
        $now = now();
        $defaultProviders = [
            ['name' => 'BCA Finance', 'code' => 'BCAF', 'default_interest_rate' => 4.50, 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
            ['name' => 'Mandiri Tunas Finance', 'code' => 'MTF', 'default_interest_rate' => 4.75, 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
            ['name' => 'Maybank Finance', 'code' => 'MBF', 'default_interest_rate' => 4.85, 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
            ['name' => 'CIMB Niaga Auto Finance', 'code' => 'CNAF', 'default_interest_rate' => 4.90, 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
            ['name' => 'Adira Finance', 'code' => 'ADIRA', 'default_interest_rate' => 5.25, 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
        ];

        foreach ($defaultProviders as $provider) {
            DB::table('leasing_providers')->insertOrIgnore($provider);
        }

        if (Schema::hasTable('financing_applications') && !Schema::hasColumn('financing_applications', 'leasing_provider_id')) {
            Schema::table('financing_applications', function (Blueprint $table) {
                $table->foreignId('leasing_provider_id')
                    ->nullable()
                    ->after('sales_order_id')
                    ->constrained('leasing_providers')
                    ->nullOnDelete();
            });
        }

        if (DB::getDriverName() === 'mysql' && Schema::hasTable('financing_applications')) {
            DB::statement("ALTER TABLE financing_applications MODIFY COLUMN status ENUM('SUBMITTED', 'SURVEY_IN_PROGRESS', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'CANCELLED', 'DISBURSED') NOT NULL DEFAULT 'SUBMITTED'");
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('financing_applications') && Schema::hasColumn('financing_applications', 'leasing_provider_id')) {
            Schema::table('financing_applications', function (Blueprint $table) {
                $table->dropForeign(['leasing_provider_id']);
                $table->dropColumn('leasing_provider_id');
            });
        }

        Schema::dropIfExists('leasing_providers');
    }
};
