<?php

class RegisterController extends Controller
{
    private User $userModel;
    private Store $storeModel;

    public function __construct()
    {
        $this->userModel = new User();
        $this->storeModel = new Store();
    }

    public function index(): void
    {
        if (isset($_SESSION['user_id'])) {
            $this->redirectToDashboard();
            return;
        }

        $this->view('auth/register');
    }

    public function register(): void
    {
        try {
            $full_name = $_POST['full_name'];
            $email = $_POST['email'];
            $password = $_POST['password'];
            $address = $_POST['address'];
            $role = $_POST['role'];

            if ($this->userModel->exists(['email' => $email])) {
                throw new Exception('Email already exists');
            }

            $logoPath = null;
            if ($role === 'SELLER' && isset($_FILES['store_logo']) && $_FILES['store_logo']['error'] === UPLOAD_ERR_OK) {
                $logoPath = uploadImage($_FILES['store_logo'], 'logos', 'store_');
            }

            $userId = $this->userModel->create([
                'full_name' => $full_name,
                'email' => $email,
                'password' => $password,
                'address' => $address,
                'role' => $role,
                'balance' => 0
            ]);

            if ($role === 'SELLER') {
                $storeName = $_POST['store_name'];
                $storeDescription = sanitizeRichText($_POST['store_description']);

                $this->storeModel->create([
                    'user_id' => $userId,
                    'name' => $storeName,
                    'description' => $storeDescription,
                    'logo' => $logoPath,
                    'balance' => 0
                ]);
            }

            $user = $this->userModel->find($userId);
            $_SESSION['user_id'] = $user['id'];
            $_SESSION['user_role'] = $user['role'];
            $_SESSION['last_active'] = time();

            session_regenerate_id(true);

            $this->json([
                'success' => true,
                'message' => 'Registration successful',
                'redirect' => $this->getDashboardUrl($user['role'])
            ]);

        } catch (PDOException $e) {
            error_log("Database error in register: " . $e->getMessage());
            $this->json([
                'success' => false,
                'message' => 'Internal server error. Please try again later.'
            ], 500);
        } catch (Exception $e) {
            $this->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 400);
        }
    }

    private function getDashboardUrl(string $role): string
    {
        return $role === 'SELLER' ? '/seller/dashboard' : '/';
    }

    private function redirectToDashboard(): void
    {
        $role = $_SESSION['user_role'] ?? 'BUYER';
        $this->redirect($this->getDashboardUrl($role));
    }
}
