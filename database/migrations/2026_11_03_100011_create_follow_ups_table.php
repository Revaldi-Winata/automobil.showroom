<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('follow_ups', function (Blueprint $table) {
            $table->id();
            $table->foreignId('lead_id')->constrained('leads')->cascadeOnDelete();
            $table->foreignId('sales_staff_id')->nullable()->constrained('users')->nullOnDelete();
            $table->enum('method', ['WHATSAPP_CHAT', 'PHONE_CALL', 'SHOWROOM_VISIT', 'TEST_DRIVE_SESSION', 'EMAIL_OFFER'])->default('WHATSAPP_CHAT');
            $table->dateTime('scheduled_date');
            $table->dateTime('actual_date')->nullable();
            $table->text('notes');
            $table->string('outcome_status', 100)->nullable();
            $table->boolean('is_completed')->default(false)->index();
            $table->timestamps();

            $table->index('lead_id');
            $table->index('sales_staff_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('follow_ups');
    }
};

