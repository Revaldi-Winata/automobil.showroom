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
        Schema::create('web_chat_messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('room_id')->constrained('web_chat_rooms')->cascadeOnDelete();
            $table->enum('sender_type', ['GUEST', 'ADMIN', 'SYSTEM'])->index();
            $table->foreignId('sender_id')->nullable()->constrained('users')->nullOnDelete();
            $table->text('message');
            $table->boolean('is_read')->default(false)->index();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('web_chat_messages');
    }
};
