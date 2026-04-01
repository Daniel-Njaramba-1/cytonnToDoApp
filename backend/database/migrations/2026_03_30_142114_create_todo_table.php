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
        Schema::create('tasks', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('user_id');
            $table->string('title');
            $table->date('due_date');
            $table->enum('priority', ['low', 'medium', 'high']);
            $table->enum('status', ['pending', 'in_progress', 'done'])->default('pending');
            $table->timestamps();

            $table->foreign('user_id')->references('id')->on('users')->onDelete('cascade');
            $table->unique(['title', 'due_date'], 'tasks_title_due_date_unique');
        });

        Schema::create('task_logs', function(Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('task_id');
            $table->enum('action', ['created', 'started', 'completed', 'deleted', 'delete_attempt']); // attempting to delete incomplete task
            $table->json('data')->nullable();
            $table->timestamps();

            $table->foreign('task_id')->references('id')->on('tasks')->onDelete('cascade');
        });

        // using a calendar ui, click on a date and get summary
        Schema::create('task_reports', function(Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('user_id');
            $table->date('report_date');
            $table->integer('tasks_completed')->default(0);
            $table->decimal('completion_rate', total:3, places:2)->default(0.00);
            $table->json('summary');
            $table->timestamps();

            $table->foreign('user_id')->references('id')->on('users')->onDelete('cascade');
            $table->unique(['user_id', 'report_date']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('task_reports');
        Schema::dropIfExists('task_logs');
        Schema::dropIfExists('tasks');
    }
};
