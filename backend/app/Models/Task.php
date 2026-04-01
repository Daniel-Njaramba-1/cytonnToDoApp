<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Task extends Model
{
    use HasFactory;
    
    protected $primaryKey = 'id';
    protected $table = 'tasks';

    public $timestamps = true;

    protected $fillable = [
        'user_id',
        'title',
        'due_date',
        'priority',
        'status',
    ];

    public function user(): BelongsTo 
    {
        return $this->belongsTo(User::class);
    }

    public function taskLogs(): HasMany 
    {
        return $this->hasMany(TaskLog::class);
    }
}
