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

    public function updateAddress(): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            $this->json(['success' => false, 'error' => 'Method not allowed'], 405);
            return;
        }

        $userId = $_SESSION['user_id'] ?? null;

        if (!$userId) {
            $this->json(['success' => false, 'error' => 'Unauthorized'], 401);
            return;
        }

        $data = json_decode(file_get_contents('php://input'), true);
        $address = trim($data['address'] ?? '');

        if (empty($address)) {
            $this->json(['success' => false, 'error' => 'Address cannot be empty'], 400);
            return;
        }

        $success = $this->userModel->update($userId, [
            'address' => $address,
            'updated_at' => date('Y-m-d H:i:s')
        ]);

        if ($success) {
            $this->json([
                'success' => true,
                'message' => 'Address updated successfully',
                'address' => $address
            ]);
        } else {
            $this->json(['success' => false, 'error' => 'Failed to update address'], 500);
        }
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

        $oldPassword = $_POST['old_password'] ?? $_POST['current_password'] ?? '';
        $newPassword = $_POST['new_password'] ?? '';
        $confirmPassword = $_POST['confirm_password'] ?? '';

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
            $this->json(['success' => false, 'error' => 'Amount must be greater than 0'], 400);
            return;
        }

        if ($amount > 10000000) {
            $this->json(['success' => false, 'error' => 'Maximum top-up is Rp10,000,000'], 400);
            return;
        }

        $user = $this->userModel->find($userId);
        if (!$user) {
            $this->json(['success' => false, 'error' => 'User not found'], 404);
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
                'message' => 'Top-up successful',
                'newBalance' => $newBalance
            ]);
        } else {
            $this->json(['success' => false, 'error' => 'Failed to process top-up'], 500);
        }
    }

    public function updateStore(): void
    {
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

        $updateData = [
            'name' => $storeName,
            'description' => $storeDescription,
            'updated_at' => date('Y-m-d H:i:s')
        ];

        if ($removeLogo) {
            if (!empty($store['logo'])) {
                require_once __DIR__ . '/../../utils/image.php';
                deleteImage($store['logo']);
            }
            $updateData['logo'] = null;
        } else if (isset($_FILES['store_logo']) && $_FILES['store_logo']['error'] === UPLOAD_ERR_OK) {
            try {
                require_once __DIR__ . '/../../utils/image.php';
                $logoPath = uploadImage($_FILES['store_logo'], 'logos', 'logo_');
                
                if (!empty($store['logo'])) {
                    deleteImage($store['logo']);
                }
                
                $updateData['logo'] = $logoPath;
            } catch (Exception $e) {
                $_SESSION['error'] = $e->getMessage();
                $this->redirect('/seller/profile');
                return;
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
