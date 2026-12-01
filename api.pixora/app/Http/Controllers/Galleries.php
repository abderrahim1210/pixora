<?php

namespace App\Http\Controllers;

use App\Models\Gallery;
use App\Models\Photo;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class Galleries extends Controller
{
    public function AddGallery(Request $request)
    {
        // $gallery = Gallery::find($request->id);

        $user = Auth::user();

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'User not found'
            ]);
        }

        $request->validate([
            'title' => ['required', 'string'],
            'description' => ['nullable', 'string'],
            // 'user_id' => ['required', 'exist:users,id']
        ]);

        $title = $request->title;
        $description = $request->description;

        Gallery::create([
            'title' => $title,
            'description' => $description,
            'user_id' => $user->id
        ]);
        return response()->json([
            'success' => true,
            'message' => 'Gallery added successfully'
        ]);
    }

    public function GetGallery($id)
    {

        $gallery = Gallery::with(['user:id,username', 'photos' => function ($q) {
            $q->select('photos.id', 'filename', 'title', 'width', 'height', 'size');
        }])->where('id', $id)->first();

        if (!$gallery) {
            return response()->json([
                'success' => false,
                'message' => 'Gallery not found'
            ]);
        }

        return response()->json([
            'success' => true,
            'gallery' => $gallery
        ]);
    }

    public function DeleteGallery($id)
    {
        $user = Auth::id();
        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'User not found'
            ]);
        }

        $gallery = Gallery::with(['photos'])->where('id', $id)->orWhere('user_id', $user)->first();

        if (!$gallery) {
            return response()->json([
                'success' => false,
                'message' => 'Gallery not found'
            ]);
        }

        $gallery->photos()->detach();
        $gallery->delete();

        return response()->json([
            'success' => true,
            'message' => 'Gallery deleted successfully'
        ]);
    }


    public function add_photo(Request $request, $id): JsonResponse
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'You must login first'], 401);
        }

        $photo = Photo::find($id);
        if (!$photo) {
            return response()->json(['success' => false, 'message' => 'Photo not found'], 404);
        }

        if ($photo->user_id !== $user->id) {
            return response()->json(['success' => false, 'message' => 'Not allowed'], 403);
        }

        $data = $request->validate([
            'gallery_ids'   => 'present|array',
            'gallery_ids.*' => 'integer',
        ]);

        $validIds = Gallery::where('user_id', $user->id)
            ->whereIn('id', $data['gallery_ids'])
            ->pluck('id');

        $photo->galleries()->sync($validIds);

        return response()->json([
            'success'   => true,
            'message'   => 'Galleries updated',
            'galleries' => $photo->galleries()->select('galleries.id', 'galleries.title')->get(),
        ]);
    }
}
