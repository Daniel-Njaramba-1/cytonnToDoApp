<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\TaskController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Public routes 
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

// Protected routes
Route::middleware('auth:sanctum')->group(function () {
    
    // Auth
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/user', function (Request $request) {
        return $request->user();
    });

    // Tasks
    Route::get('/tasks', [TaskController::class, 'getTasks']);
    Route::get('/tasks/{id}', [TaskController::class, 'getTaskById']);
    Route::post('/tasks', [TaskController::class, 'createTask']);
    Route::patch('/tasks/{id}/status', [TaskController::class, 'updateTaskStatus']);
    Route::delete('/tasks/{id}', [TaskController::class, 'deleteTask']);

    // Reports
    Route::get('/reports', [ReportController::class, 'getReportByDate']);
});
