<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TaskLog extends Model
{
    use HasFactory;

    protected $primaryKey = 'id';
    protected $table = 'task_logs';

    public $timestamps = true;

    protected $fillable = [
        'task_id',
        'action',
        'data',
    ];

    protected $casts = [
        'data' => 'array',
    ];
}
