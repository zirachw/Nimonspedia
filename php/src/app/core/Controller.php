<?php

abstract class Controller
{
    protected function view(string $view, array $data = []): void
    {
        View::render($view, $data);
    }

    protected function json(array $data, int $status = 200): void
    {
        http_response_code($status);
        header('Content-Type: application/json');
        echo json_encode($data);
        exit;
    }

    protected function redirect(string $url): void
    {
        header('Location: ' . $url);
        exit;
    }

    protected function isAjax(): bool
    {
        return isset($_SERVER['HTTP_X_REQUESTED_WITH']) &&
               $_SERVER['HTTP_X_REQUESTED_WITH'] === 'XMLHttpRequest';
    }

    protected function getDashboardUrl(string $role): string
    {
        return $role === 'SELLER' ? '/seller/dashboard' : '/';
    }

    protected function redirectToDashboard(): void
    {
        $role = $_SESSION['user_role'] ?? 'BUYER';
        $this->redirect($this->getDashboardUrl($role));
    }
}
