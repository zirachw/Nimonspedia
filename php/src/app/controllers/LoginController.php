<?php

class LoginController extends Controller
{
    private User $userModel;

    public function __construct()
    {
        $this->userModel = new User();
    }

    public function index(): void
    {
        if (isset($_SESSION['user_id'])) {
            $this->redirectToDashboard();
            return;
        }

        $this->view('auth/login', [
            'error' => $_SESSION['flash_error'] ?? null,
            'success' => $_SESSION['flash_success'] ?? null
        ]);

        unset($_SESSION['flash_error'], $_SESSION['flash_success']);
    }

    public function login(): void
    {
        try {
            $email = $_POST['email'];
            $password = $_POST['password'];

            $user = $this->userModel->verifyCredentials($email, $password);

            if (!$user) {
                throw new Exception('Invalid email or password');
            }

            $_SESSION['user_id'] = $user['id'];
            $_SESSION['user_role'] = $user['role'];
            $_SESSION['last_active'] = time();

            session_regenerate_id(true);

            $this->json([
                'success' => true,
                'message' => 'Login successful',
                'redirect' => $this->getDashboardUrl($user['role'])
            ]);

        } catch (PDOException $e) {
            error_log("Database error in login: " . $e->getMessage());
            $this->json([
                'success' => false,
                'message' => 'Internal server error. Please try again later.'
            ], 500);
        } catch (Exception $e) {
            $this->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 401);
        }
    }

    public function logout(): void
    {
        try {
            session_unset();
            session_destroy();
            $this->redirect('/');
        } catch (Exception $e) {
            error_log("Error in logout: " . $e->getMessage());
            $this->json([
                'success' => false,
                'message' => 'Internal server error. Please try again later.'
            ], 500);
        }
    }

    private function getDashboardUrl(string $role): string
    {
        return $role === 'SELLER' ? '/seller/dashboard' : '/';
    }

    private function redirectToDashboard(): void
    {
        $role = $_SESSION['user_role'] ?: 'BUYER';
        $this->redirect($this->getDashboardUrl($role));
    }
}
