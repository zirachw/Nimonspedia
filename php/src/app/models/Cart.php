<?php

class Cart extends Model
{
    protected string $table = 'cart_items';

    public function getByUserId(int $userId): array
    {
        $sql = "SELECT c.*,
                       p.name,
                       p.price,
                       p.stock,
                       p.image_path,
                       s.name as store_name,
                       s.id as store_id
                FROM {$this->table} c
                JOIN products p ON c.product_id = p.id
                JOIN stores s ON p.store_id = s.id
                WHERE c.user_id = ? AND p.deleted_at IS NULL
                ORDER BY c.created_at DESC";
        return $this->query($sql, [$userId]);
    }

    public function getByUserIdWithDeleted(int $userId): array
    {
        $sql = "SELECT c.*,
                       p.name,
                       p.price,
                       p.stock,
                       p.image_path,
                       p.deleted_at,
                       s.name as store_name,
                       s.id as store_id
                FROM {$this->table} c
                JOIN products p ON c.product_id = p.id
                JOIN stores s ON p.store_id = s.id
                WHERE c.user_id = ?
                ORDER BY c.created_at DESC";
        return $this->query($sql, [$userId]);
    }

    public function getByUserAndProduct(int $userId, int $productId): ?array
    {
        $sql = "SELECT c.*, p.name, p.price, p.stock
                FROM {$this->table} c
                JOIN products p ON c.product_id = p.id
                WHERE c.user_id = ? AND c.product_id = ? AND p.deleted_at IS NULL";
        return $this->queryOne($sql, [$userId, $productId]);
    }

    public function addItem(int $userId, int $productId, int $quantity = 1): bool
    {
        $existing = $this->where(['user_id' => $userId, 'product_id' => $productId]);

        if (!empty($existing)) {
            $newQuantity = $existing[0]['quantity'] + $quantity;
            return $this->update($existing[0]['id'], [
                'quantity' => $newQuantity,
                'updated_at' => date('Y-m-d H:i:s')
            ]);
        } else {
            return $this->insert([
                'user_id' => $userId,
                'product_id' => $productId,
                'quantity' => $quantity,
                'created_at' => date('Y-m-d H:i:s'),
                'updated_at' => date('Y-m-d H:i:s')
            ]) > 0;
        }
    }

    public function updateQuantity(int $cartId, int $quantity): bool
    {
        if ($quantity <= 0) {
            return $this->delete($cartId);
        }
        return $this->update($cartId, [
            'quantity' => $quantity,
            'updated_at' => date('Y-m-d H:i:s')
        ]);
    }

    public function clearByUserId(int $userId): bool
    {
        $sql = "DELETE FROM {$this->table} WHERE user_id = ?";
        $stmt = $this->db->prepare($sql);
        return $stmt->execute([$userId]);
    }

    public function getTotal(int $userId): float
    {
        $sql = "SELECT COALESCE(SUM(c.quantity * p.price), 0) as total
                FROM {$this->table} c
                JOIN products p ON c.product_id = p.id
                WHERE c.user_id = ? AND p.deleted_at IS NULL";
        $result = $this->queryOne($sql, [$userId]);
        return (float)($result['total'] ?? 0);
    }
    public function getDistinctProductCount(int $userId): int
    {
        $sql = "SELECT COUNT(DISTINCT c.product_id) as distinct_count
                FROM {$this->table} c
                JOIN products p ON c.product_id = p.id
                WHERE c.user_id = ? AND p.deleted_at IS NULL";
        $result = $this->queryOne($sql, [$userId]);
        return (int)($result['distinct_count'] ?? 0);
    }
    public function getItemCount(int $userId): int
    {
        $sql = "SELECT COALESCE(SUM(c.quantity), 0) as count
                FROM {$this->table} c
                JOIN products p ON c.product_id = p.id
                WHERE c.user_id = ? AND p.deleted_at IS NULL";
        $result = $this->queryOne($sql, [$userId]);
        return (int)($result['count'] ?? 0);
    }

    public function belongsToUser(int $cartId, int $userId): bool
    {
        $item = $this->find($cartId);
        return $item && $item['user_id'] === $userId;
    }

    public function getByUserIdGroupedByStore(int $userId, array $cartItemIds = []): array
    {
        $items = $this->getByUserId($userId);

        if (!empty($cartItemIds)) {
            $items = array_filter($items, function($item) use ($cartItemIds) {
                return in_array($item['id'], $cartItemIds);
            });
        }

        $grouped = [];

        foreach ($items as $item) {
            $storeId = $item['store_id'];
            if (!isset($grouped[$storeId])) {
                $grouped[$storeId] = [
                    'store_id' => $storeId,
                    'store_name' => $item['store_name'],
                    'items' => [],
                    'subtotal' => 0
                ];
            }
            $grouped[$storeId]['items'][] = $item;
            $grouped[$storeId]['subtotal'] += $item['quantity'] * $item['price'];
        }

        return array_values($grouped);
    }
}
