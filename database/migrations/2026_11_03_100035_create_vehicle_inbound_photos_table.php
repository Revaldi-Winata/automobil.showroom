<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vehicle_inbound_photos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('procurement_id')->constrained('vehicle_inbound_procurements')->cascadeOnDelete();
            $table->longText('photo_url');
            $table->string('file_name', 150);
            $table->integer('file_size');
            $table->string('mime_type', 50);
            $table->boolean('is_primary')->default(false);
            $table->string('photo_angle', 50)->nullable(); // FRONT, REAR, INTERIOR, ENGINE, VIN_STAMP
            $table->foreignId('uploaded_by_id')->constrained('users');
            $table->timestamp('created_at')->useCurrent();

            $table->index('procurement_id');
            $table->index('uploaded_by_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('vehicle_inbound_photos');
    }
};

