<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vehicle_administrative_audits', function (Blueprint $table) {
            $table->id();
            $table->foreignId('procurement_id')->constrained('vehicle_inbound_procurements')->cascadeOnDelete();
            $table->enum('check_stage', ['STAGE_1_PRE_ARRIVAL', 'STAGE_2_POST_ARRIVE']);
            $table->enum('result', ['PASSED', 'CONDITIONAL_HOLD', 'FAILED_REJECTED'])->default('PASSED');
            $table->foreignId('verified_by_id')->constrained('users');
            $table->text('notes');
            $table->text('document_urls')->nullable();
            $table->timestamp('checked_at')->useCurrent();

            $table->index('procurement_id');
            $table->index('verified_by_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('vehicle_administrative_audits');
    }
};

