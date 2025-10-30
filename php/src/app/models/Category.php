<?php

class Category extends Model
{
    protected string $table = 'categories';

    public function getAll(): array
    {
        return $this->query("SELECT * FROM {$this->table} ORDER BY name ASC");
    }

    public function getById(int $id): ?array
    {
        return $this->find($id);
    }

    public function findByName(string $name): ?array
    {
        $stmt = $this->db->prepare("SELECT * FROM {$this->table} WHERE name = :name");
        $stmt->execute(['name' => $name]);
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        return $result ?: null;
    }

    // public function createCategory(string $name): int
    // {
    //     $stmt = $this->db->prepare("INSERT INTO {$this->table} (name) VALUES (:name)");
    //     $stmt->execute(['name' => $name]);
    //     return (int)$this->db->lastInsertId();
    // }

    public function findOrCreate(string $name): array
    {
        $existing = $this->findByName($name);
        if ($existing) {
            return $existing;
        }

        $id = $this->createCategory($name);
        return $this->find($id);
    }

    public function attachToProduct(int $productId, int $categoryId): bool
    {
        try {
            $stmt = $this->db->prepare("INSERT INTO category_items (product_id, category_id) VALUES (:product_id, :category_id) ON CONFLICT DO NOTHING");
            $stmt->execute([
                'product_id' => $productId,
                'category_id' => $categoryId
            ]);
            return true;
        } catch (PDOException $e) {
            return false;
        }
    }

    public function detachFromProduct(int $productId, int $categoryId): bool
    {
        $stmt = $this->db->prepare("DELETE FROM category_items WHERE product_id = :product_id AND category_id = :category_id");
        $stmt->execute([
            'product_id' => $productId,
            'category_id' => $categoryId
        ]);
        return true;
    }

    public function getCategoriesForProduct(int $productId): array
    {
        return $this->query(
            "SELECT c.* FROM categories c 
             INNER JOIN category_items ci ON c.id = ci.category_id 
             WHERE ci.product_id = :product_id 
             ORDER BY c.name ASC",
            ['product_id' => $productId]
        );
    }

    public function syncProductCategories(int $productId, array $categoryIds): void
    {
        // Remove all existing categories for this product
        $stmt = $this->db->prepare("DELETE FROM category_items WHERE product_id = :product_id");
        $stmt->execute(['product_id' => $productId]);

        // Remove duplicates from input
        $categoryIds = array_unique($categoryIds);

        // Add new categories
        foreach ($categoryIds as $categoryId) {
            if (!empty($categoryId)) {
                $this->attachToProduct($productId, (int)$categoryId);
            }
        }
    }

    public function getProductCount(int $categoryId): int
    {
        $stmt = $this->db->prepare("SELECT COUNT(*) as count FROM category_items WHERE category_id = :category_id");
        $stmt->execute(['category_id' => $categoryId]);
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        return (int)($result['count'] ?? 0);
    }
}
