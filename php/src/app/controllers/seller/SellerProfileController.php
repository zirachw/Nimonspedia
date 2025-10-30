<?php

class SellerProfileController extends Controller
{
    private User $userModel;
    private Store $storeModel;

    public function __construct()
    {
        $this->userModel = new User();
        $this->storeModel = new Store();
    }

    private function getSellerStore(): ?array
    {
        $userId = $_SESSION['user_id'] ?? null;
        if (!$userId) {
            return null;
        }
        return $this->storeModel->findByUserId($userId);
    }

    public function index(): void
    {
        $userId = $_SESSION['user_id'] ?? null;

        if (!$userId) {
            $this->redirect('/login');
            return;
        }

        $user = $this->userModel->find($userId);
        $store = $this->getSellerStore();

        if (!$user) {
            $this->redirect('/login');
            return;
        }

        unset($user['password']);

        $this->view('seller/profile', [
            'user' => $user,
            'store' => $store,
            'session' => $_SESSION
        ]);
    }

    public function update(): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            $this->redirect('/seller/profile');
            return;
        }

        $userId = $_SESSION['user_id'] ?? null;

        if (!$userId) {
            $this->json(['success' => false, 'message' => 'Unauthorized'], 401);
            return;
        }

        $fullName = trim($_POST['full_name'] ?? '');
        $address = trim($_POST['address'] ?? '');
        $currentPassword = $_POST['current_password'] ?? '';
        $newPassword = $_POST['new_password'] ?? '';
        $confirmPassword = $_POST['confirm_password'] ?? '';

        // Validate input
        $errors = [];
        if (empty($fullName)) {
            $errors[] = 'Full name is required';
        }
        if (empty($address)) {
            $errors[] = 'Address is required';
        }

        // Validate password change if provided
        if (!empty($newPassword) || !empty($currentPassword)) {
            if (empty($currentPassword)) {
                $errors[] = 'Current password is required to change password';
            } else {
                // Verify current password
                $user = $this->userModel->find($userId);
                if (!password_verify($currentPassword, $user['password'])) {
                    $errors[] = 'Current password is incorrect';
                }
            }

            if (empty($newPassword)) {
                $errors[] = 'New password is required';
            } elseif (strlen($newPassword) < 6) {
                $errors[] = 'New password must be at least 6 characters';
            }

            if ($newPassword !== $confirmPassword) {
                $errors[] = 'Password confirmation does not match';
            }
        }

        if (!empty($errors)) {
            if ($this->isAjax()) {
                $this->json(['success' => false, 'errors' => $errors], 400);
                return;
            }
            $_SESSION['errors'] = $errors;
            $this->redirect('/seller/profile');
            return;
        }

        // Update user data
        $updateData = [
            'full_name' => $fullName,
            'address' => $address
        ];

        $success = $this->userModel->updateProfile($userId, $updateData);

        // Update password if provided
        if (!empty($newPassword) && $success) {
            $success = $this->userModel->updatePassword($userId, $newPassword);
        }

        // Update session
        if ($success) {
            $_SESSION['full_name'] = $fullName;
        }

        if ($this->isAjax()) {
            $this->json([
                'success' => $success,
                'message' => $success ? 'Profile updated successfully' : 'Failed to update profile'
            ]);
            return;
        }

        $_SESSION['success'] = 'Profile updated successfully';
        $this->redirect('/seller/profile');
    }

    public function updateStore(): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            $this->redirect('/seller/profile');
            return;
        }

        $userId = $_SESSION['user_id'] ?? null;
        if (!$userId) {
            $this->json(['success' => false, 'message' => 'Unauthorized'], 401);
            return;
        }

        $store = $this->getSellerStore();
        if (!$store) {
            $this->json(['success' => false, 'message' => 'Store not found'], 404);
            return;
        }

        $storeName = trim($_POST['store_name'] ?? '');
        $storeDescription = trim($_POST['store_description'] ?? '');
        $removeLogo = isset($_POST['remove_logo']) && $_POST['remove_logo'] === '1';

        $errors = [];
        if (empty($storeName)) {
            $errors[] = 'Store name is required';
        }

        if (!empty($errors)) {
            $this->json(['success' => false, 'errors' => $errors], 400);
            return;
        }

        $updateData = [
            'name' => $storeName,
            'description' => $storeDescription,
            'updated_at' => date('Y-m-d H:i:s')
        ];

        // Handle logo removal
        if ($removeLogo) {
            // Delete old logo if exists
            if (!empty($store['logo'])) {
                $oldLogoPath = __DIR__ . '/../../../public' . $store['logo'];
                if (file_exists($oldLogoPath)) {
                    unlink($oldLogoPath);
                }
            }
            $updateData['logo'] = null;
        }
        // Handle logo upload
        else if (isset($_FILES['store_logo']) && $_FILES['store_logo']['error'] === UPLOAD_ERR_OK) {
            $uploadDir = __DIR__ . '/../../../public/uploads/logos/';
            if (!file_exists($uploadDir)) {
                mkdir($uploadDir, 0777, true);
            }

            $extension = pathinfo($_FILES['store_logo']['name'], PATHINFO_EXTENSION);
            $filename = uniqid('logo_') . '.' . $extension;
            $targetPath = $uploadDir . $filename;

            if (move_uploaded_file($_FILES['store_logo']['tmp_name'], $targetPath)) {
                // Delete old logo if exists
                if (!empty($store['logo'])) {
                    $oldLogoPath = __DIR__ . '/../../../public' . $store['logo'];
                    if (file_exists($oldLogoPath)) {
                        unlink($oldLogoPath);
                    }
                }
                $updateData['logo'] = '/uploads/logos/' . $filename;
            }
        }

        $success = $this->storeModel->update($store['id'], $updateData);

        $this->json([
            'success' => $success,
            'message' => $success ? 'Store updated successfully' : 'Failed to update store',
            'logo' => $updateData['logo'] ?? null
        ]);
    }
}
