<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('inquiries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('lead_id')->constrained('leads')->cascadeOnDelete();
            $table->string('subject', 150)->nullable();
            $table->text('inquiry_notes');
            $table->enum('source', [
                'WALK_IN',
                'WEBSITE_CATALOG',
                'AI_ASSISTANT',
                'PHONE_INQUIRY',
                'WHATSAPP_INQUIRY',
                'EXHIBITION_EVENT',
                'CORPORATE_OUTBOUND',
                'SOCIAL_MEDIA',
                'REFERRAL'
            ])->default('WEBSITE_CATALOG');
            $table->boolean('is_answered')->default(false)->index();
            $table->dateTime('answered_at')->nullable();
            $table->foreignId('answered_by_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index('lead_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('inquiries');
    }
};

