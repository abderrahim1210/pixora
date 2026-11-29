<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules;

class RegisteredUserController extends Controller
{
    /**
     * Handle an incoming registration request.
     *
     * @throws \Illuminate\Validation\ValidationException
     */
    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'username' => ['required', 'string', 'max:255'],
            'email'    => ['required', 'string', 'lowercase', 'email', 'max:255', 'unique:' . User::class],
            'password' => ['required', 'confirmed', Rules\Password::defaults()],
        ]);

        $user = User::create([
            'username'     => strtolower(str_replace(' ', '', $request->username)) . '_' . uniqid(),
            'email'        => $request->email,
            'password'     => Hash::make($request->string('password')),
            'display_name' => $request->display_name,
            'country'      => $request->country,
            'phone_number' => $request->phone_number,
            'gender'       => $request->gender,
            'birth_date'   => $request->birth_date,
        ]);

        event(new Registered($user));

        Auth::login($user);

        // Regenerate the session ID after login to prevent session fixation.
        if ($request->hasSession()) {
            $request->session()->regenerate();
        }

        return response()->json([
            'success' => true,
            'message' => 'User registered successfully',
            'user'    => $user,
            'token'   => $user->createToken('signup')->plainTextToken,
        ], 201);
    }
}
