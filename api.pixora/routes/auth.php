<?php

use App\Http\Controllers\Auth\AuthenticatedSessionController;
use App\Http\Controllers\Auth\EmailVerificationNotificationController;
use App\Http\Controllers\Auth\NewPasswordController;
use App\Http\Controllers\Auth\PasswordResetLinkController;
use App\Http\Controllers\Auth\RegisteredUserController;
use App\Http\Controllers\Auth\VerifyEmailController;
use Illuminate\Support\Facades\Route;

// No 'guest' middleware on /register: RedirectIfAuthenticated does NOT check
// expectsJson() and would issue a 302 redirect to JSON/XHR clients.
// The controller itself validates uniqueness, so a duplicate registration
// will correctly return a 422 Validation error.
Route::post('/register', [RegisteredUserController::class, 'store'])
    ->name('register');

// '/login' is already inside the 'web' middleware group (web.php loads auth.php
// at the bottom via require). The extra ->middleware('web') was a no-op but
// it's cleaner to remove it.
Route::post('/login', [AuthenticatedSessionController::class, 'store'])
    ->name('login');

Route::post('/forgot-password', [PasswordResetLinkController::class, 'store'])
    ->middleware('guest')
    ->name('password.email');

Route::post('/reset-password', [NewPasswordController::class, 'store'])
    ->middleware('guest')
    ->name('password.store');

Route::get('/verify-email/{id}/{hash}', VerifyEmailController::class)
    ->middleware(['auth', 'signed', 'throttle:6,1'])
    ->name('verification.verify');

Route::post('/email/verification-notification', [EmailVerificationNotificationController::class, 'store'])
    ->middleware(['auth', 'throttle:6,1'])
    ->name('verification.send');

// Use DELETE to match the frontend axios call: api.delete('/logout').
Route::delete('/logout', [AuthenticatedSessionController::class, 'destroy'])
    ->middleware('auth:sanctum')
    ->name('logout');

