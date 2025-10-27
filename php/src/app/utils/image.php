<?php

function uploadImage(array $file, string $subdir, string $prefix = ''): string
{
    $allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp', 'image/gif'];
    if (!in_array($file['type'], $allowedTypes)) {
        throw new Exception('Invalid image type. Only JPG, PNG, WEBP, and GIF are allowed');
    }

    $maxSize = 2 * 1024 * 1024;
    if ($file['size'] > $maxSize) {
        throw new Exception('Image size must not exceed 2MB');
    }

    $uploadDir = __DIR__ . '/../../public/uploads/' . trim($subdir, '/') . '/';
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0755, true);
    }

    $extension = pathinfo($file['name'], PATHINFO_EXTENSION);
    $filename = $prefix . uniqid() . '_' . time() . '.' . $extension;
    $uploadPath = $uploadDir . $filename;

    if (!move_uploaded_file($file['tmp_name'], $uploadPath)) {
        throw new Exception('Failed to upload image');
    }

    return '/uploads/' . trim($subdir, '/') . '/' . $filename;
}

function deleteImage(string $imagePath): bool
{
    if (empty($imagePath)) {
        return false;
    }

    $filePath = __DIR__ . '/../../public' . $imagePath;

    if (file_exists($filePath)) {
        return unlink($filePath);
    }

    return false;
}
