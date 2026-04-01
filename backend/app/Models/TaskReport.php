<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TaskReport extends Model
{
    use HasFactory;

    protected $primaryKey = 'id';
    protected $table = 'task_reports';

    public $timestamps = true;

    protected $fillable = [
        'user_id',
        'report_date',
        'tasks_completed',
        'completion_rate',
        'summary',
    ];

    protected $casts = [
        'summary' => 'array',
        'report_date' => 'date',
        'completion_rate' => 'float',
        'tasks_completed' => 'integer',
    ];
}
