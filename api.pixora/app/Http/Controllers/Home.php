<?php

namespace App\Http\Controllers;

use App\Models\Gallery;
use App\Models\Photo;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Nette\Utils\Json;

class Home extends Controller
{
    public function getAllPhotos(): JsonResponse
    {
        $current_user = Auth::guard('sanctum')->user();
        $users = Cache::remember(
            'home:users',
            600,
            fn() =>
            User::select('id', 'username', 'photo_profile')
                ->where('role', 'user')
                ->where('status', 'active')
                ->get()
        );

        $galleries = Cache::remember(
            'home:galleries',
            600,
            fn() =>
            Gallery::with([
                'user:id,username',
                'photos' => fn($q) => $q->select('photos.id', 'filename')->limit(4),
            ])->limit(40)->get()
        );

        $candidates = Cache::remember(
            'home:candidates',
            300,
            fn() =>
            Photo::select('id', 'title', 'filename', 'is_featured', 'user_id', 'category_id', 'created_at')
                ->withCount('likes')
                ->where('visibility', 'public')
                ->latest()
                ->limit(300)
                ->get()
        );

        $followedIds = collect();
        $likedCategories = collect();
        $likedIds = collect();

        if ($current_user) {
            $followedIds = DB::table('follows')
                ->where('follower_id', $current_user->id)
                ->pluck('following_id');

            $likedCategories = DB::table('likes')
                ->join('photos', 'photos.id', '=', 'likes.photo_id')
                ->where('likes.user_id', $current_user->id)
                ->whereNotNull('photos.category_id')
                ->groupBy('photos.category_id')
                ->orderByRaw('COUNT(*) DESC')
                ->limit(3)
                ->pluck('photos.category_id');

            $likedIds = DB::table('likes')
                ->where('user_id', $current_user->id)
                ->whereIn('photo_id', $candidates->pluck('id'))
                ->pluck('photo_id')
                ->flip();
        }

        $items = $candidates->map(function ($p) use ($likedIds) {
            $c = clone $p;
            $c->is_liked = $likedIds->has($c->id);
            return $c;
        });

        $photos = $items
            ->filter(fn($p) => $followedIds->isEmpty()
                || $followedIds->contains($p->user_id)
                || $p->created_at->gte(now()->subDays(30)))
            ->sortByDesc(fn($p) => [
                $followedIds->contains($p->user_id) ? 1 : 0,
                $p->created_at->timestamp,
            ])
            ->take(20)
            ->values();

        $feedIds = $photos->pluck('id');
        $pool = $items->whereNotIn('id', $feedIds);

        if ($pool->count() < 12) {
            $pool = $items;
        }

        $distinctUsers = max(1, $pool->pluck('user_id')->unique()->count());
        $cap = max(2, (int) ceil(40 / $distinctUsers));

        $explorePhotos = $pool
            ->map(function ($p) use ($followedIds, $likedCategories) {
                $ageHours = abs($p->created_at->diffInHours(now()));
                $score = ($p->likes_count + 1) / pow($ageHours + 2, 1.5);

                if ($likedCategories->contains($p->category_id)) $score += 0.1;
                if ($followedIds->contains($p->user_id))        $score += 0.2;

                $p->score = $score;
                return $p;
            })
            ->sortByDesc('score')
            ->groupBy('user_id')
            ->flatMap(fn($g) => $g->take($cap))
            ->sortByDesc('score')
            ->take(100)
            ->shuffle()
            ->take(40)
            ->values();

        return response()->json([
            'success' => true,
            'photos' => $photos,
            'explore_photos' => $explorePhotos,
            'current_user' => $current_user,
            'users' => $users,
            'galleries' => $galleries,
        ]);
    }
}
