<?php

class View
{
    public static function render(string $viewPath, array $data = []): void
    {
        $filePath = __DIR__ . '/../../views/' . $viewPath . '.php';

        if (!file_exists($filePath)) {
            http_response_code(500);
            die("View not found: {$viewPath}");
        }

        extract($data);
        require $filePath;
    }
}
