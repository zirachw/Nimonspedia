<?php

class Store extends Model
{
    protected string $table = 'stores';

    public function create(array $data): int
    {
        if (!isset($data['balance'])) {
            $data['balance'] = 0;
        }

        $data['created_at'] = date('Y-m-d H:i:s');
        return $this->insert($data);
    }

    public function findByUserId(int $userId): ?array
    {
        return $this->findBy('user_id', $userId);
    }

    public function updateBalance(int $storeId, float $amount): bool
    {
        $sql = "UPDATE {$this->table} SET balance = balance + ? WHERE id = ?";
        $stmt = $this->db->prepare($sql);
        return $stmt->execute([$amount, $storeId]);
    }

    public function getWithOwner(int $storeId): ?array
    {
        $sql = "SELECT s.*, u.full_name, u.email
                FROM {$this->table} s
                JOIN users u ON s.user_id = u.id
                WHERE s.id = ?";
        return $this->queryOne($sql, [$storeId]);
    }
}

