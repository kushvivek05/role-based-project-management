<?php

namespace App\Enums;

enum RoleName: string
{
    case Admin = 'admin';
    case ProjectManager = 'project_manager';
    case Employee = 'employee';
}
