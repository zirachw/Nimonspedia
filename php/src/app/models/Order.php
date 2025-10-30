<?php

class Order extends Model
{
    protected string $table = 'orders';

    public function create(array $data): int
    {
        if (!isset($data['status'])) {
            $data['status'] = 'waiting_approval';
        }

        $data['created_at'] = date('Y-m-d H:i:s');
        $data['updated_at'] = date('Y-m-d H:i:s');

        return $this->insert($data);
    }

    public function updateStatus(int $orderId, string $status): bool
    {
        return $this->update($orderId, [
            'status' => $status,
            'updated_at' => date('Y-m-d H:i:s')
        ]);
    }

    public function getByStore(int $storeId, ?string $status = null): array
    {
        $sql = "SELECT o.*, u.full_name as buyer_name, u.email as buyer_email
                FROM {$this->table} o
                JOIN users u ON o.user_id = u.id
                WHERE o.store_id = ?";
        
        $params = [$storeId];

        if ($status !== null) {
            $sql .= " AND o.status = ?";
            $params[] = $status;
        }

        $sql .= " ORDER BY o.created_at DESC";

        return $this->query($sql, $params);
    }

    public function getByUser(int $userId, ?string $status = null): array
    {
        $sql = "SELECT o.*, s.name as store_name
                FROM {$this->table} o
                JOIN stores s ON o.store_id = s.id
                WHERE o.user_id = ?";
        
        $params = [$userId];

        if ($status !== null) {
            $sql .= " AND o.status = ?";
            $params[] = $status;
        }

        $sql .= " ORDER BY o.created_at DESC";

        return $this->query($sql, $params);
    }

    public function getWithDetails(int $orderId): ?array
    {
        $sql = "SELECT o.*, u.full_name as buyer_name, u.email as buyer_email,
                       u.address as buyer_address, s.name as store_name
                FROM {$this->table} o
                JOIN users u ON o.user_id = u.id
                JOIN stores s ON o.store_id = s.id
                WHERE o.id = ?";
        
        $order = $this->queryOne($sql, [$orderId]);

        if (!$order) {
            return null;
        }

        // Get order items
        $sql = "SELECT oi.*, p.name as product_name, p.image_path
                FROM order_items oi
                JOIN products p ON oi.product_id = p.id
                WHERE oi.order_id = ?";
        $order['items'] = $this->query($sql, [$orderId]);

        return $order;
    }

    public function getStoreOrderStats(int $storeId): array
    {
        $sql = "SELECT 
                    status,
                    COUNT(*) as count,
                    COALESCE(SUM(total_amount), 0) as total_amount
                FROM {$this->table}
                WHERE store_id = ?
                GROUP BY status";
        
        $results = $this->query($sql, [$storeId]);
        
        $stats = [
            'waiting_approval' => ['count' => 0, 'total_amount' => 0],
            'approved' => ['count' => 0, 'total_amount' => 0],
            'rejected' => ['count' => 0, 'total_amount' => 0],
            'on_delivery' => ['count' => 0, 'total_amount' => 0],
            'received' => ['count' => 0, 'total_amount' => 0],
        ];

        foreach ($results as $result) {
            $stats[$result['status']] = [
                'count' => (int) $result['count'],
                'total_amount' => (float) $result['total_amount']
            ];
        }

        return $stats;
    }

    public function getTotalProductsSold(int $storeId): int
    {
        $sql = "SELECT COALESCE(SUM(oi.quantity), 0) as total_quantity
                FROM order_items oi
                JOIN orders o ON oi.order_id = o.id
                WHERE o.store_id = ? AND o.status = 'received'";
        
        $result = $this->queryOne($sql, [$storeId]);
        return (int) ($result['total_quantity'] ?? 0);
    }
}
