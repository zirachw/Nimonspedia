<?php

class ProfileController extends Controller
{
    private User $userModel;
    private ?Store $storeModel = null;

    public function __construct()
    {
        $this->userModel = new User();

        if (isset($_SESSION['user_role']) && $_SESSION['user_role'] === 'SELLER') {
            $this->storeModel = new Store();
        }
    }

    private function isSeller(): bool
    {
        return isset($_SESSION['user_role']) && $_SESSION['user_role'] === 'SELLER';
    }

    private function getSellerStore(): ?array
    {
        if (!$this->isSeller() || !$this->storeModel) {
            return null;
        }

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

        if (!$user) {
            $this->redirect('/login');
            return;
        }

        unset($user['password']);

        $viewData = [
            'user' => $user,
            'session' => $_SESSION
        ];

        if ($this->isSeller()) {
            $viewData['store'] = $this->getSellerStore();
        }

        $this->view('profile', $viewData);
    }

    public function update(): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            $this->redirect($this->isSeller() ? '/seller/profile' : '/profile');
            return;
        }

        $userId = $_SESSION['user_id'] ?? null;

        if (!$userId) {
            $this->redirect('/login');
            return;
        }

        $fullName = trim($_POST['full_name'] ?? '');
        $address = trim($_POST['address'] ?? '');
        $errors = [];

        if (empty($fullName)) {
            $errors[] = 'Full name is required';
        }
        if (empty($address)) {
            $errors[] = 'Address is required';
        }

        if (!empty($errors)) {
            $_SESSION['error'] = implode(', ', $errors);
            $this->redirect($this->isSeller() ? '/seller/profile' : '/profile');
            return;
        }

        // Update user data
        $success = $this->userModel->update($userId, [
            'full_name' => $fullName,
            'address' => $address,
            'updated_at' => date('Y-m-d H:i:s')
        ]);

        if ($success) {
            $_SESSION['full_name'] = $fullName;
            $_SESSION['success'] = 'Profile updated successfully';
        } else {
            $_SESSION['error'] = 'Failed to update profile';
        }

        $this->redirect($this->isSeller() ? '/seller/profile' : '/profile');
    }

    public function updatePassword(): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            $this->redirect($this->isSeller() ? '/seller/profile' : '/profile');
            return;
        }

        $userId = $_SESSION['user_id'] ?? null;

        if (!$userId) {
            $this->redirect('/login');
            return;
        }

        // Handle both buyer field names (old_password) and seller field names (current_password)
        $oldPassword = $_POST['old_password'] ?? $_POST['current_password'] ?? '';
        $newPassword = $_POST['new_password'] ?? '';
        $confirmPassword = $_POST['confirm_password'] ?? '';
        $errors = [];

        // Validation
        if (empty($oldPassword)) {
            $errors[] = 'Current password is required';
        }
        if (empty($newPassword)) {
            $errors[] = 'New password is required';
        }
        if (empty($confirmPassword)) {
            $errors[] = 'Password confirmation is required';
        }

        // Strong password validation
        if (!empty($newPassword)) {
            if (strlen($newPassword) < 8) {
                $errors[] = 'Password must be at least 8 characters';
            }
            if (!preg_match('/[A-Z]/', $newPassword)) {
                $errors[] = 'Password must contain at least one uppercase letter';
            }
            if (!preg_match('/[a-z]/', $newPassword)) {
                $errors[] = 'Password must contain at least one lowercase letter';
            }
            if (!preg_match('/[0-9]/', $newPassword)) {
                $errors[] = 'Password must contain at least one number';
            }
            if (!preg_match('/[^A-Za-z0-9]/', $newPassword)) {
                $errors[] = 'Password must contain at least one special character';
            }
        }

        if ($newPassword !== $confirmPassword) {
            $errors[] = 'Password confirmation does not match';
        }

        if (!empty($errors)) {
            $_SESSION['error'] = implode(', ', $errors);
            $this->redirect($this->isSeller() ? '/seller/profile' : '/profile');
            return;
        }

        // Verify current password
        $user = $this->userModel->find($userId);
        if (!$user) {
            $_SESSION['error'] = 'User not found';
            $this->redirect($this->isSeller() ? '/seller/profile' : '/profile');
            return;
        }

        if (!password_verify($oldPassword, $user['password'])) {
            $_SESSION['error'] = 'Current password is incorrect';
            $this->redirect($this->isSeller() ? '/seller/profile' : '/profile');
            return;
        }

        // Update password
        $hashedPassword = password_hash($newPassword, PASSWORD_DEFAULT);
        $success = $this->userModel->update($userId, [
            'password' => $hashedPassword,
            'updated_at' => date('Y-m-d H:i:s')
        ]);

        if ($success) {
            $_SESSION['success'] = 'Password updated successfully';
        } else {
            $_SESSION['error'] = 'Failed to update password';
        }

        $this->redirect($this->isSeller() ? '/seller/profile' : '/profile');
    }

    public function topup(): void
    {
        // Only buyers can top-up
        if ($this->isSeller()) {
            $this->json(['success' => false, 'error' => 'Sellers cannot top-up balance'], 403);
            return;
        }

        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            $this->json(['success' => false, 'error' => 'Method not allowed'], 405);
            return;
        }

        $userId = $_SESSION['user_id'];
        $amount = floatval($_POST['amount'] ?? 0);

        if ($amount <= 0) {
            $this->json(['success' => false, 'error' => 'Jumlah harus lebih dari 0'], 400);
            return;
        }

        if ($amount > 10000000) {
            $this->json(['success' => false, 'error' => 'Maksimal top-up Rp10.000.000'], 400);
            return;
        }

        $user = $this->userModel->find($userId);
        if (!$user) {
            $this->json(['success' => false, 'error' => 'User tidak ditemukan'], 404);
            return;
        }

        $newBalance = $user['balance'] + $amount;
        $success = $this->userModel->update($userId, [
            'balance' => $newBalance,
            'updated_at' => date('Y-m-d H:i:s')
        ]);

        if ($success) {
            $this->json([
                'success' => true,
                'message' => 'Top-up berhasil',
                'newBalance' => $newBalance
            ]);
        } else {
            $this->json(['success' => false, 'error' => 'Gagal melakukan top-up'], 500);
        }
    }

    public function updateStore(): void
    {
        // Only sellers can update store
        if (!$this->isSeller()) {
            $this->redirect('/');
            return;
        }

        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            $this->redirect('/seller/profile');
            return;
        }

        $userId = $_SESSION['user_id'] ?? null;
        if (!$userId) {
            $this->redirect('/login');
            return;
        }

        $store = $this->getSellerStore();
        if (!$store) {
            $_SESSION['error'] = 'Store not found';
            $this->redirect('/seller/profile');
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
            $_SESSION['error'] = implode(', ', $errors);
            $this->redirect('/seller/profile');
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
                $oldLogoPath = __DIR__ . '/../../public' . $store['logo'];
                if (file_exists($oldLogoPath)) {
                    unlink($oldLogoPath);
                }
            }
            $updateData['logo'] = null;
        }
        // Handle logo upload
        else if (isset($_FILES['store_logo']) && $_FILES['store_logo']['error'] === UPLOAD_ERR_OK) {
            $uploadDir = __DIR__ . '/../../public/uploads/logos/';
            if (!file_exists($uploadDir)) {
                mkdir($uploadDir, 0777, true);
            }

            $extension = pathinfo($_FILES['store_logo']['name'], PATHINFO_EXTENSION);
            $filename = uniqid('logo_') . '.' . $extension;
            $targetPath = $uploadDir . $filename;

            if (move_uploaded_file($_FILES['store_logo']['tmp_name'], $targetPath)) {
                // Delete old logo if exists
                if (!empty($store['logo'])) {
                    $oldLogoPath = __DIR__ . '/../../public' . $store['logo'];
                    if (file_exists($oldLogoPath)) {
                        unlink($oldLogoPath);
                    }
                }
                $updateData['logo'] = '/uploads/logos/' . $filename;
            }
        }

        $success = $this->storeModel->update($store['id'], $updateData);

        if ($success) {
            $_SESSION['success'] = 'Store updated successfully';
        } else {
            $_SESSION['error'] = 'Failed to update store';
        }

        $this->redirect('/seller/profile');
    }
}
