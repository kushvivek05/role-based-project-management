<?php

use Illuminate\Support\Facades\Artisan;

Artisan::command('about-api', function (): void {
    $this->info('Role-Based Project & Task Management API');
});
