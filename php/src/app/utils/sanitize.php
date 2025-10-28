<?php

function sanitizeInput(string $input): string
{
    return htmlspecialchars(trim($input), ENT_QUOTES, 'UTF-8');
}

function sanitizeHtml(string $html): string
{
    $config = [
        'allowed_tags' => '<p><br><strong><em><u><a><ul><ol><li><h1><h2><h3><blockquote><code><pre>',
        'allowed_attributes' => ['href', 'class']
    ];
    
    return strip_tags($html, $config['allowed_tags']);
}

function sanitizeEmail(string $email): string
{
    return filter_var(trim($email), FILTER_SANITIZE_EMAIL);
}

function sanitizeUrl(string $url): string
{
    return filter_var(trim($url), FILTER_SANITIZE_URL);
}

function sanitizeFileName(string $filename): string
{
    $filename = preg_replace('/[^a-zA-Z0-9._-]/', '_', $filename);
    return substr($filename, 0, 255);
}

function sanitizeArray(array $data): array
{
    $sanitized = [];
    foreach ($data as $key => $value) {
        if (is_array($value)) {
            $sanitized[$key] = sanitizeArray($value);
        } elseif (is_string($value)) {
            $sanitized[$key] = sanitizeInput($value);
        } else {
            $sanitized[$key] = $value;
        }
    }
    return $sanitized;
}

function validatePagination(int $page, int $limit): array
{
    $allowedLimits = [5, 10, 15, 20];

    $page = max(1, $page);
    $limit = in_array($limit, $allowedLimits) ? $limit : 15;
    $offset = ($page - 1) * $limit;

    return ['page' => $page, 'limit' => $limit, 'offset' => $offset];
}

function validateInfiScroll(int $page, int $limit): array
{
    $allowedLimits = [4, 8];
    
    $page = max(1, $page);
    $limit = in_array($limit, $allowedLimits) ? $limit : 4;     
    $offset = ($page - 1) * $limit;

    return ['page' => $page, 'limit' => $limit, 'offset' => $offset];
}

function validatePriceRange(?int $min, ?int $max): array
{
    $min = $min !== null && $min >= 0 ? $min : null;
    $max = $max !== null && $max >= 0 ? $max : null;

    if ($min !== null && $max !== null && $min > $max) {
        $temp = $min;
        $min = $max;
        $max = $temp;
    }

    return ['min' => $min, 'max' => $max];
}

function sanitizeRichText(string $html): string
{
    $allowedTags = '<p><br><strong><em><u><a><ul><ol><li><h1><h2><h3><blockquote><code><pre>';
    $sanitized = strip_tags($html, $allowedTags);
    $sanitized = preg_replace('/<a\s+href=["\']?(javascript:|data:)[^"\']*["\']?/i', '<a href="#"', $sanitized);
    return $sanitized;
}
