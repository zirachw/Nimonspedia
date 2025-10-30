<?php

class OrderItem extends Model
{
    protected string $table = 'order_items';

    public function getByOrderId(int $orderId): array
    {
        $sql = "SELECT oi.*,
                       p.name as product_name,
                       p.image_path as product_image,
                       p.description as product_description
                FROM {$this->table} oi
                JOIN products p ON oi.product_id = p.id
                WHERE oi.order_id = ?
                ORDER BY oi.id ASC";

        return $this->query($sql, [$orderId]);
    }

    public function createItem(int $orderId, int $productId, int $quantity, float $price): int
    {
        $subtotal = $quantity * $price;

        return $this->insert([
            'order_id' => $orderId,
            'product_id' => $productId,
            'quantity' => $quantity,
            'price' => $price,
            'subtotal' => $subtotal
        ]);
    }

    public function createMultipleItems(int $orderId, array $items): bool
    {
        try {
            foreach ($items as $item) {
                $this->createItem(
                    $orderId,
                    $item['product_id'],
                    $item['quantity'],
                    $item['price']
                );
            }
            return true;
        } catch (Exception $e) {
            error_log("Error creating order items: " . $e->getMessage());
            return false;
        }
    }

    public function create(array $data): int
    {
        if (!isset($data['subtotal'])) {
            $data['subtotal'] = $data['price'] * $data['quantity'];
        }

        return $this->insert($data);
    }

    public function createBatch(array $items): bool
    {
        try {
            $this->db->beginTransaction();

            foreach ($items as $item) {
                $this->create($item);
            }

            $this->db->commit();
            return true;
        } catch (Exception $e) {
            $this->db->rollBack();
            return false;
        }
    }

    public function getById(int $itemId): ?array
    {
        $sql = "SELECT oi.*,
                       p.name as product_name,
                       p.image_path as product_image
                FROM {$this->table} oi
                JOIN products p ON oi.product_id = p.id
                WHERE oi.id = ?";

        return $this->queryOne($sql, [$itemId]);
    }

    public function getItemCount(int $orderId): int
    {
        $sql = "SELECT COUNT(*) as count FROM {$this->table} WHERE order_id = ?";
        $result = $this->queryOne($sql, [$orderId]);
        return (int)($result['count'] ?? 0);
    }

    public function getTotalQuantity(int $orderId): int
    {
        $sql = "SELECT COALESCE(SUM(quantity), 0) as total FROM {$this->table} WHERE order_id = ?";
        $result = $this->queryOne($sql, [$orderId]);
        return (int)($result['total'] ?? 0);
    }

    public function calculateOrderTotal(int $orderId): float
    {
        $sql = "SELECT COALESCE(SUM(subtotal), 0) as total FROM {$this->table} WHERE order_id = ?";
        $result = $this->queryOne($sql, [$orderId]);
        return (float)($result['total'] ?? 0);
    }
    
    public function deleteByOrderId(int $orderId): bool
    {
        $sql = "DELETE FROM {$this->table} WHERE order_id = ?";
        $stmt = $this->db->prepare($sql);
        return $stmt->execute([$orderId]);
    }

    public function getByOrder(int $orderId): array
    {
        return $this->where(['order_id' => $orderId]);
    }

    public function getWithProductDetails(int $orderId): array
    {
        $sql = "SELECT oi.*, p.name as product_name, p.image_path
                FROM {$this->table} oi
                JOIN products p ON oi.product_id = p.id
                WHERE oi.order_id = ?";
        return $this->query($sql, [$orderId]);
    }
}