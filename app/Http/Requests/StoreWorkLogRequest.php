<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreWorkLogRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'description' => ['required', 'string', 'max:5000'],
            'hours_worked' => ['required', 'numeric', 'min:0.25', 'max:24'],
            'attachment' => ['nullable', 'file', 'mimes:pdf,png,jpg,jpeg,doc,docx,txt', 'max:5120'],
        ];
    }
}
