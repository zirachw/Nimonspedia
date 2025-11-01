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

    public function countByUserId(int $userId, array $filters = []): int
    {
        $sql = "SELECT COUNT(DISTINCT o.id) as total
                FROM {$this->table} o
                WHERE o.user_id = ?";

        $params = [$userId];
        if (!empty($filters['status'])) {
            $sql .= " AND o.status = ?";
            $params[] = $filters['status'];
        }

        $result = $this->queryOne($sql, $params);
        return (int)($result['total'] ?? 0);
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

    public function createOrder(int $userId, int $storeId, float $totalAmount, ?string $shippingAddress = null): int
    {
        return $this->insert([
            'user_id' => $userId,
            'store_id' => $storeId,
            'total_amount' => $totalAmount,
            'status' => 'waiting_approval',
            'shipping_address' => $shippingAddress,
            'created_at' => date('Y-m-d H:i:s')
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

    public function create(array $data): int
    {
        if (!isset($data['status'])) {
            $data['status'] = 'waiting_approval';
        }

        $data['created_at'] = date('Y-m-d H:i:s');

        return $this->insert($data);
    }

    public function updateStatus(int $orderId, string $status): bool
    {
        return $this->update($orderId, [
            'status' => $status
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
                       COALESCE(o.shipping_address, u.address) as buyer_address, s.name as store_name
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

    public function countByStore(int $storeId, ?string $status = null, ?string $search = null): int
    {
        $sql = "SELECT COUNT(*) as count FROM {$this->table} o
                JOIN users u ON o.user_id = u.id
                WHERE o.store_id = ?";
        $params = [$storeId];

        if ($status !== null) {
            $sql .= " AND o.status = ?";
            $params[] = $status;
        }

        if ($search !== null && $search !== '') {
            $sql .= " AND (CAST(o.id AS TEXT) ILIKE ? OR u.full_name ILIKE ?)";
            $searchParam = '%' . $search . '%';
            $params[] = $searchParam;
            $params[] = $searchParam;
        }

        $result = $this->queryOne($sql, $params);
        return (int) ($result['count'] ?? 0);
    }

    public function getByStoreWithPagination(int $storeId, ?string $status = null, int $limit = 10, int $offset = 0, ?string $search = null): array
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

        if ($search !== null && $search !== '') {
            $sql .= " AND (CAST(o.id AS TEXT) ILIKE ? OR u.full_name ILIKE ?)";
            $searchParam = '%' . $search . '%';
            $params[] = $searchParam;
            $params[] = $searchParam;
        }

        $sql .= " ORDER BY o.created_at DESC LIMIT ? OFFSET ?";
        $params[] = $limit;
        $params[] = $offset;

        return $this->query($sql, $params);
    }

    public function getOrderItems(int $orderId): array
    {
        $sql = "SELECT oi.*, p.name as product_name, p.image_path
                FROM order_items oi
                JOIN products p ON oi.product_id = p.id
                WHERE oi.order_id = ?";
        
        return $this->query($sql, [$orderId]);
    }
}