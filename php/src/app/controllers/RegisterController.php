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
                $file = $_FILES['store_logo'];
                
                $allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/gif'];
                if (!in_array($file['type'], $allowedTypes)) {
                    throw new Exception('Invalid image type. Only JPG, PNG, and GIF are allowed');
                }
                
                $maxSize = 2 * 1024 * 1024;
                if ($file['size'] > $maxSize) {
                    throw new Exception('Image size must not exceed 2MB');
                }

                $logoPath = $this->uploadStoreLogo($file);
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
                $storeDescription = $_POST['store_description'];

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

    private function uploadStoreLogo(array $file): string
    {
        $uploadDir = __DIR__ . '/../../public/uploads/logos/';
        
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0755, true);
        }

        $extension = pathinfo($file['name'], PATHINFO_EXTENSION);
        $filename = 'store_' . uniqid() . '_' . time() . '.' . $extension;
        $uploadPath = $uploadDir . $filename;

        if (!move_uploaded_file($file['tmp_name'], $uploadPath)) {
            throw new Exception('Failed to upload store logo');
        }

        return '/uploads/logos/' . $filename;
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