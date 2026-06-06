<?php

namespace App\Enums;

enum TaskStatus: string
{
    case Todo = 'to_do';
    case InProgress = 'in_progress';
    case InReview = 'in_review';
    case Completed = 'completed';
    case Blocked = 'blocked';
}
