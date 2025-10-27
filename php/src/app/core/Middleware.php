<?php

class Middleware
{
    public static function handle(string $requiredRole): void
    {
        if (!isset($_SESSION['user_id'])) {
            header('Location: /login');
            exit;
        }

        if (isset($_SESSION['last_active']) && time() - $_SESSION['last_active'] > 3600) {
            session_unset();
            session_destroy();
            header('Location: /login');
            exit;
        }

        $_SESSION['last_active'] = time();

        if (!isset($_SESSION['last_regeneration']) || time() - $_SESSION['last_regeneration'] > 600) {
            session_regenerate_id(true);
            $_SESSION['last_regeneration'] = time();
        }

        if ($requiredRole && isset($_SESSION['user_role']) && $_SESSION['user_role'] !== $requiredRole) {
            $redirectMap = [
                'BUYER' => '/',
                'SELLER' => '/seller/dashboard'
            ];
            header('Location: ' . ($redirectMap[$_SESSION['user_role']] ?? '/'));
            exit;
        }
    }
}
