<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class WorkLog extends Model
{
    protected $fillable = [
        'task_id',
        'employee_id',
        'description',
        'hours_worked',
        'attachment_path',
    ];

    protected function casts(): array
    {
        return [
            'hours_worked' => 'decimal:2',
        ];
    }

    public function task(): BelongsTo
    {
        return $this->belongsTo(Task::class);
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'employee_id');
    }

    public function replies(): HasMany
    {
        return $this->hasMany(LogReply::class);
    }
}
