<?php

namespace App\Mail;

use App\Models\Notification;
use App\Models\Task;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class DeadlineNotificationMail extends Mailable
{
    use Queueable;
    use SerializesModels;

    public function __construct(
        public readonly User $user,
        public readonly Task $task,
        public readonly Notification $notification,
    ) {}

    public function build(): self
    {
        return $this
            ->subject($this->notification->subject)
            ->text('emails.deadline-notification');
    }
}
