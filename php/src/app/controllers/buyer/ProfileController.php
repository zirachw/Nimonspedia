<?php

class ProfileController extends Controller
{
    private User $userModel;

    public function __construct()
    {
        $this->userModel = new User();
    }

    public function index(): void
    {
        $userId = $_SESSION['user_id'];
        $user = $this->userModel->find($userId);

        if (!$user) {
            http_response_code(404);
            $this->view('errors/404', ['message' => 'User not found']);
            return;
        }
        $this->view('buyer/profile', [
            'user' => $user
        ]);
    }

    public function update(): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            $this->json(['success' => false, 'error' => 'Method not allowed'], 405);
            return;
        }
        $userId = $_SESSION['user_id'];
        $fullName = trim($_POST['full_name'] ?? '');
        $address = trim($_POST['address'] ?? '');
        $errors = [];

        if (empty($fullName)) {
            $errors[] = 'Nama tidak boleh kosong';
        }
        if (empty($address)) {
            $errors[] = 'Alamat tidak boleh kosong';
        }
        if (!empty($errors)) {
            $this->json(['success' => false, 'error' => implode(', ', $errors)], 400);
            return;
        }
        $success = $this->userModel->update($userId, [
            'full_name' => $fullName,
            'address' => $address,
            'updated_at' => date('Y-m-d H:i:s')
        ]);
        if ($success) {
            $_SESSION['full_name'] = $fullName;

            $this->json([
                'success' => true,
                'message' => 'Profil berhasil diperbarui'
            ]);
        } else {
            $this->json(['success' => false, 'error' => 'Gagal memperbarui profil'], 500);
        }
    }

    public function updatePassword(): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            $this->json(['success' => false, 'error' => 'Method not allowed'], 405);
            return;
        }

        $userId = $_SESSION['user_id'];
        $oldPassword = $_POST['old_password'] ?? '';
        $newPassword = $_POST['new_password'] ?? '';
        $confirmPassword = $_POST['confirm_password'] ?? '';
        $errors = [];

        if (empty($oldPassword)) {
            $errors[] = 'Password lama tidak boleh kosong';
        }
        if (empty($newPassword)) {
            $errors[] = 'Password baru tidak boleh kosong';
        }
        if (empty($confirmPassword)) {
            $errors[] = 'Konfirmasi password tidak boleh kosong';
        }
        if (!empty($newPassword)) {
            if (strlen($newPassword) < 8) {
                $errors[] = 'Password minimal 8 karakter';
            }
            if (!preg_match('/[A-Z]/', $newPassword)) {
                $errors[] = 'Password harus mengandung huruf besar';
            }
            if (!preg_match('/[a-z]/', $newPassword)) {
                $errors[] = 'Password harus mengandung huruf kecil';
            }
            if (!preg_match('/[0-9]/', $newPassword)) {
                $errors[] = 'Password harus mengandung angka';
            }
            if (!preg_match('/[^A-Za-z0-9]/', $newPassword)) {
                $errors[] = 'Password harus mengandung simbol';
            }
        }
        if ($newPassword !== $confirmPassword) {
            $errors[] = 'Password baru dan konfirmasi tidak cocok';
        }
        if (!empty($errors)) {
            $this->json(['success' => false, 'error' => implode(', ', $errors)], 400);
            return;
        }
        $user = $this->userModel->find($userId);
        if (!$user) {
            $this->json(['success' => false, 'error' => 'User tidak ditemukan'], 404);
            return;
        }
        if (!password_verify($oldPassword, $user['password'])) {
            $this->json(['success' => false, 'error' => 'Password lama tidak sesuai'], 400);
            return;
        }
        $hashedPassword = password_hash($newPassword, PASSWORD_DEFAULT);
        $success = $this->userModel->update($userId, [
            'password' => $hashedPassword,
            'updated_at' => date('Y-m-d H:i:s')
        ]);
        if ($success) {
            $this->json([
                'success' => true,
                'message' => 'Password berhasil diperbarui'
            ]);
        } else {
            $this->json(['success' => false, 'error' => 'Gagal memperbarui password'], 500);
        }
    }

    public function topup(): void
    {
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
}
