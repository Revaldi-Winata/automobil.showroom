<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('customers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->unique()->constrained('users')->nullOnDelete();
            $table->string('identity_number', 50)->nullable()->unique();
            $table->string('full_name', 150)->index();
            $table->string('phone', 30)->index();
            $table->string('email', 191)->nullable();
            $table->text('address')->nullable();
            $table->string('city', 100)->nullable();
            $table->string('occupation', 100)->nullable();
            $table->enum('classification', ['INDIVIDUAL_REGULAR', 'INDIVIDUAL_VIP', 'CORPORATE'])->default('INDIVIDUAL_REGULAR');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('customers');
    }
};

