<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            if (!Schema::hasColumn('payments', 'proof_image_path')) {
                $table->string('proof_image_path', 255)->nullable()->after('reference_proof');
            }
        });

        Schema::table('refunds', function (Blueprint $table) {
            if (!Schema::hasColumn('refunds', 'reference_proof')) {
                $table->string('reference_proof', 255)->nullable()->after('reason');
            }
            if (!Schema::hasColumn('refunds', 'proof_image_path')) {
                $table->string('proof_image_path', 255)->nullable()->after('reference_proof');
            }
        });
    }

    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            if (Schema::hasColumn('payments', 'proof_image_path')) {
                $table->dropColumn('proof_image_path');
            }
        });

        Schema::table('refunds', function (Blueprint $table) {
            $cols = array_filter(['reference_proof', 'proof_image_path'], fn ($c) => Schema::hasColumn('refunds', $c));
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });
    }
};
