<?php

class OrderItem extends Model
{
    protected string $table = 'order_items';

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
