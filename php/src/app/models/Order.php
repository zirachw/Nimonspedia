<?php

class Order extends Model
{
    protected string $table = 'orders';

    public function getByUserId(int $userId, array $filters = []): array
    {
        $sql = "SELECT o.*,
                       s.name as store_name,
                       s.logo as store_logo,
                       COUNT(oi.id) as item_count
                FROM {$this->table} o
                JOIN stores s ON o.store_id = s.id
                LEFT JOIN order_items oi ON o.id = oi.order_id
                WHERE o.user_id = ?";

        $params = [$userId];
        if (!empty($filters['status'])) {
            $sql .= " AND o.status = ?";
            $params[] = $filters['status'];
        }
        $sql .= " GROUP BY o.id, s.name, s.logo
                  ORDER BY o.created_at DESC";
        if (isset($filters['limit'])) {
            $sql .= " LIMIT ?";
            $params[] = $filters['limit'];
        }
        if (isset($filters['offset'])) {
            $sql .= " OFFSET ?";
            $params[] = $filters['offset'];
        }

        return $this->query($sql, $params);
    }

    public function getByStoreId(int $storeId, array $filters = []): array
    {
        $sql = "SELECT o.*,
                       u.full_name as buyer_name,
                       u.address as buyer_address,
                       COUNT(oi.id) as item_count
                FROM {$this->table} o
                JOIN users u ON o.user_id = u.id
                LEFT JOIN order_items oi ON o.id = oi.order_id
                WHERE o.store_id = ?";
        $params = [$storeId];
        if (!empty($filters['status'])) {
            $sql .= " AND o.status = ?";
            $params[] = $filters['status'];
        }
        $sql .= " GROUP BY o.id, u.full_name, u.address
                  ORDER BY o.created_at DESC";
        if (isset($filters['limit'])) {
            $sql .= " LIMIT ?";
            $params[] = $filters['limit'];
        }
        if (isset($filters['offset'])) {
            $sql .= " OFFSET ?";
            $params[] = $filters['offset'];
        }

        return $this->query($sql, $params);
    }

    public function getById(int $orderId): ?array
    {
        $sql = "SELECT o.*,
                       u.full_name as buyer_name,
                       u.email as buyer_email,
                       u.address as buyer_address,
                       s.name as store_name,
                       s.logo as store_logo
                FROM {$this->table} o
                JOIN users u ON o.user_id = u.id
                JOIN stores s ON o.store_id = s.id
                WHERE o.id = ?";

        return $this->queryOne($sql, [$orderId]);
    }

    public function createOrder(int $userId, int $storeId, float $totalAmount): int
    {
        return $this->insert([
            'user_id' => $userId,
            'store_id' => $storeId,
            'total_amount' => $totalAmount,
            'status' => 'waiting_approval',
            'created_at' => date('Y-m-d H:i:s'),
            'updated_at' => date('Y-m-d H:i:s')
        ]);
    }

    public function updateStatus(int $orderId, string $status): bool
    {
        $validStatuses = ['waiting_approval', 'approved', 'rejected', 'on_delivery', 'received'];
        if (!in_array($status, $validStatuses)) {
            return false;
        }
        return $this->update($orderId, [
            'status' => $status,
            'updated_at' => date('Y-m-d H:i:s')
        ]);
    }

    public function belongsToUser(int $orderId, int $userId): bool
    {
        $order = $this->find($orderId);
        return $order && $order['user_id'] === $userId;
    }

    public function belongsToStore(int $orderId, int $storeId): bool
    {
        $order = $this->find($orderId);
        return $order && $order['store_id'] === $storeId;
    }

    public function getBuyerStatistics(int $userId): array
    {
        $sql = "SELECT
                    COUNT(*) as total_orders,
                    COUNT(CASE WHEN status = 'waiting_approval' THEN 1 END) as waiting_approval,
                    COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved,
                    COUNT(CASE WHEN status = 'on_delivery' THEN 1 END) as on_delivery,
                    COUNT(CASE WHEN status = 'received' THEN 1 END) as received,
                    COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected,
                    COALESCE(SUM(total_amount), 0) as total_spent
                FROM {$this->table}
                WHERE user_id = ?";

        return $this->queryOne($sql, [$userId]) ?? [];
    }

    public function getSellerStatistics(int $storeId): array
    {
        $sql = "SELECT
                    COUNT(*) as total_orders,
                    COUNT(CASE WHEN status = 'waiting_approval' THEN 1 END) as waiting_approval,
                    COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved,
                    COUNT(CASE WHEN status = 'on_delivery' THEN 1 END) as on_delivery,
                    COUNT(CASE WHEN status = 'received' THEN 1 END) as received,
                    COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected,
                    COALESCE(SUM(total_amount), 0) as total_revenue
                FROM {$this->table}
                WHERE store_id = ?";

        return $this->queryOne($sql, [$storeId]) ?? [];
    }

    public function getRecentOrders(int $userId, int $limit = 5): array
    {
        return $this->getByUserId($userId, ['limit' => $limit]);
    }
}
