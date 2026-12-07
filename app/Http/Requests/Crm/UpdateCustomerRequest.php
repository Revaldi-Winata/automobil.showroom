<?php

namespace App\Http\Requests\Crm;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateCustomerRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $customerId = (int) $this->route('id');

        return [
            'fullName' => ['sometimes', 'required', 'string', 'max:150'],
            'phone' => [
                'sometimes',
                'required',
                'string',
                'min:8',
                'max:30',
                'regex:/^[0-9]+$/',
                Rule::unique('customers', 'phone')->ignore($customerId),
            ],
            'email' => ['sometimes', 'nullable', 'email', 'max:191'],
            'address' => ['sometimes', 'nullable', 'string'],
            'city' => ['sometimes', 'nullable', 'string', 'max:100'],
            'occupation' => ['sometimes', 'nullable', 'string', 'max:100'],
            'classification' => ['sometimes', 'nullable', 'in:INDIVIDUAL_REGULAR,INDIVIDUAL_VIP,CORPORATE'],
        ];
    }

    public function messages(): array
    {
        return [
            'fullName.required' => 'Nama lengkap wajib diisi.',
            'fullName.max' => 'Nama lengkap maksimal 150 karakter.',
            'phone.required' => 'Nomor WhatsApp / telepon wajib diisi.',
            'phone.min' => 'Nomor WhatsApp / telepon minimal 8 digit.',
            'phone.max' => 'Nomor WhatsApp / telepon maksimal 30 digit.',
            'phone.regex' => 'Nomor WhatsApp / telepon hanya boleh berisi angka.',
            'phone.unique' => 'Nomor WhatsApp / telepon sudah terdaftar pada pelanggan lain.',
            'email.email' => 'Format alamat email tidak valid.',
            'email.max' => 'Alamat email maksimal 191 karakter.',
            'city.max' => 'Kota / kabupaten maksimal 100 karakter.',
            'occupation.max' => 'Profesi / pekerjaan maksimal 100 karakter.',
            'classification.in' => 'Klasifikasi pelanggan tidak valid.',
        ];
    }
}
