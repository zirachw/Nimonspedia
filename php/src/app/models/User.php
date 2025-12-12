<?php

class User extends Model
{
    protected string $table = 'users';

    public function create(array $data): int
    {
        if (isset($data['password'])) {
            $data['password'] = password_hash($data['password'], PASSWORD_DEFAULT);
        }

        if (!isset($data['balance'])) {
            $data['balance'] = 0;
        }

        $data['created_at'] = date('Y-m-d H:i:s');

        return $this->insert($data);
    }

    public function findByEmail(string $email): ?array
    {
        return $this->findBy('email', $email);
    }

    public function verifyCredentials(string $email, string $password): ?array
    {
        $sql = "SELECT * FROM {$this->table} WHERE email = ? LIMIT 1";
        $user = $this->queryOne($sql, [$email]);

        if (!$user) {
            return null;
        }

        if (!password_verify($password, $user['password'])) {
            return null;
        }

        unset($user['password']);
        return $user;
    }

    public function updatePassword(int $userId, string $newPassword): bool
    {
        $hashedPassword = password_hash($newPassword, PASSWORD_DEFAULT);
        return $this->update($userId, ['password' => $hashedPassword]);
    }

    public function updateBalance(int $userId, float $amount): bool
    {
        $sql = "UPDATE {$this->table} SET balance = balance + ? WHERE id = ?";
        $stmt = $this->db->prepare($sql);
        return $stmt->execute([$amount, $userId]);
    }

    public function updateBalanceAndGetNew(int $userId, float $amount): ?float
    {
        $sql = "UPDATE {$this->table} SET balance = balance + ?, updated_at = ? WHERE id = ? RETURNING balance";
        $stmt = $this->db->prepare($sql);
        $stmt->execute([$amount, date('Y-m-d H:i:s'), $userId]);
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        return $result ? (float) $result['balance'] : null;
    }

    public function emailExists(string $email): bool
    {
        return $this->exists(['email' => $email]);
    }

    public function getProfile(int $userId): ?array
    {
        $user = $this->find($userId);
        if ($user) {
            unset($user['password']);
        }
        return $user;
    }

    public function updateProfile(int $userId, array $data): bool
    {
        unset($data['password']);
        $data['updated_at'] = date('Y-m-d H:i:s');
        return $this->update($userId, $data);
    }
}

