<?php

class Product extends Model
{
    protected string $table = 'products';

    private function applyFilters(string &$query, array $filters, array &$params): void
    {
        if (!empty($filters['store_id'])) {
            $query .= " AND p.store_id = :store_id";
            $params[':store_id'] = $filters['store_id'];
        }

        if (!empty($filters['category_ids']) && is_array($filters['category_ids'])) {
            $placeholders = [];
            foreach ($filters['category_ids'] as $index => $categoryId) {
                $paramKey = ":category_id_{$index}";
                $placeholders[] = $paramKey;
                $params[$paramKey] = $categoryId;
            }
            $query .= " AND ci.category_id IN (" . implode(', ', $placeholders) . ")";
        }

        if (isset($filters['min_price'])) {
            $query .= " AND p.price >= :min_price";
            $params[':min_price'] = $filters['min_price'];
        }

        if (isset($filters['max_price'])) {
            $query .= " AND p.price <= :max_price";
            $params[':max_price'] = $filters['max_price'];
        }
    }

    private function applyPagination(string &$query, array $pagination, array &$params): void
    {
        if (!empty($pagination['limit'])) {
            $query .= " LIMIT :limit OFFSET :offset";
            $params[':limit'] = $pagination['limit'];
            $params[':offset'] = $pagination['offset'] ?? 0;
        }
    }

    private function executeWithBinding(string $query, array $params): array
    {
        $stmt = $this->db->prepare($query);
        foreach ($params as $key => $value) {
            if (in_array($key, [':limit', ':offset', ':store_id', ':min_price', ':max_price']) || str_starts_with($key, ':category_id_')) {
                $stmt->bindValue($key, $value, PDO::PARAM_INT);
            } else {
                $stmt->bindValue($key, $value);
            }
        }
        $stmt->execute();
        return $stmt->fetchAll();
    }

    public function getAll($filters = [], $pagination = [])
    {
        $query = "SELECT p.*, s.name as store_name, s.id as store_id,
                  STRING_AGG(c.name, ', ') as categories
                  FROM products p
                  LEFT JOIN stores s ON p.store_id = s.id
                  LEFT JOIN category_items ci ON p.id = ci.product_id
                  LEFT JOIN categories c ON ci.category_id = c.id
                  WHERE p.deleted_at IS NULL";

        $params = [];

        if (!empty($filters['search'])) {
            $query .= " AND LOWER(p.name) LIKE LOWER(:search)";
            $params[':search'] = "%{$filters['search']}%";
        }

        $this->applyFilters($query, $filters, $params);
        $query .= " GROUP BY p.id, s.name, s.id ORDER BY p.created_at DESC";
        $this->applyPagination($query, $pagination, $params);

        return $this->executeWithBinding($query, $params);
    }

    public function searchWithSynonyms($keywords, $filters = [], $pagination = [])
    {
        $searchConditions = [];
        $params = [];

        foreach ($keywords as $index => $keyword) {
            $paramKey = ":search{$index}";
            $searchConditions[] = "LOWER(p.name) LIKE LOWER($paramKey)";
            $params[$paramKey] = "%{$keyword}%";
        }

        $query = "SELECT DISTINCT p.*, s.name as store_name, s.id as store_id,
                  STRING_AGG(c.name, ', ') as categories
                  FROM products p
                  LEFT JOIN stores s ON p.store_id = s.id
                  LEFT JOIN category_items ci ON p.id = ci.product_id
                  LEFT JOIN categories c ON ci.category_id = c.id
                  WHERE p.deleted_at IS NULL
                  AND (" . implode(' OR ', $searchConditions) . ")";

        $this->applyFilters($query, $filters, $params);
        $query .= " GROUP BY p.id, s.name, s.id ORDER BY p.created_at DESC";
        $this->applyPagination($query, $pagination, $params);

        return $this->executeWithBinding($query, $params);
    }

    public function expandSearchWithSynonyms($keyword)
    {
        $keyword = strtolower(trim($keyword));
        $keywords = [$keyword];

        $stmt = $this->db->prepare("
            SELECT synonyms FROM product_synonyms
            WHERE LOWER(keyword) = :keyword
            OR LOWER(synonyms) LIKE :keyword_like
        ");
        $stmt->execute([
            ':keyword' => $keyword,
            ':keyword_like' => "%{$keyword}%"
        ]);

        while ($row = $stmt->fetch()) {
            $synonyms = array_map('trim', explode(',', strtolower($row['synonyms'])));
            $keywords = array_merge($keywords, $synonyms);
        }

        return array_unique($keywords);
    }

    public function countTotal($filters = [])
    {
        $query = "SELECT COUNT(DISTINCT p.id) as total
                  FROM products p
                  LEFT JOIN category_items ci ON p.id = ci.product_id
                  WHERE p.deleted_at IS NULL";

        $params = [];

        if (!empty($filters['store_id'])) {
            $query .= " AND p.store_id = :store_id";
            $params[':store_id'] = $filters['store_id'];
        }

        if (!empty($filters['search'])) {
            $query .= " AND LOWER(p.name) LIKE LOWER(:search)";
            $params[':search'] = "%{$filters['search']}%";
        }

        if (!empty($filters['category_ids']) && is_array($filters['category_ids'])) {
            $placeholders = [];
            foreach ($filters['category_ids'] as $index => $categoryId) {
                $paramKey = ":category_id_{$index}";
                $placeholders[] = $paramKey;
                $params[$paramKey] = $categoryId;
            }
            $query .= " AND ci.category_id IN (" . implode(', ', $placeholders) . ")";
        }

        if (isset($filters['min_price'])) {
            $query .= " AND p.price >= :min_price";
            $params[':min_price'] = $filters['min_price'];
        }

        if (isset($filters['max_price'])) {
            $query .= " AND p.price <= :max_price";
            $params[':max_price'] = $filters['max_price'];
        }

        $stmt = $this->db->prepare($query);
        $stmt->execute($params);
        return $stmt->fetch()['total'];
    }

    public function findByStore(int $storeId, bool $includeDeleted = false): array
    {
        $query = "SELECT p.*, s.name as store_name, s.id as store_id,
                  STRING_AGG(c.name, ', ') as categories
                  FROM products p
                  LEFT JOIN stores s ON p.store_id = s.id
                  LEFT JOIN category_items ci ON p.id = ci.product_id
                  LEFT JOIN categories c ON ci.category_id = c.id
                  WHERE p.store_id = :store_id";
        
        if (!$includeDeleted) {
            $query .= " AND p.deleted_at IS NULL";
        }
        
        $query .= " GROUP BY p.id, s.name, s.id ORDER BY p.deleted_at IS NULL DESC, p.created_at DESC";
        
        $stmt = $this->db->prepare($query);
        $stmt->execute([':store_id' => $storeId]);
        return $stmt->fetchAll();
    }

    public function findByStoreWithFilters(array $filters): array
    {
        $query = "SELECT p.*, s.name as store_name, s.id as store_id,
                  STRING_AGG(DISTINCT c.name, ', ') as categories
                  FROM products p
                  LEFT JOIN stores s ON p.store_id = s.id
                  LEFT JOIN category_items ci ON p.id = ci.product_id
                  LEFT JOIN categories c ON ci.category_id = c.id
                  WHERE p.store_id = :store_id";
        
        $params = [':store_id' => $filters['store_id']];

        // Include deleted products if specified
        if (empty($filters['include_deleted'])) {
            $query .= " AND p.deleted_at IS NULL";
        }

        // Search filter (case-insensitive, substring)
        if (!empty($filters['search'])) {
            $query .= " AND LOWER(p.name) LIKE LOWER(:search)";
            $params[':search'] = '%' . $filters['search'] . '%';
        }

        // Category filter - multiple categories
        if (!empty($filters['category_ids']) && is_array($filters['category_ids'])) {
            $placeholders = [];
            foreach ($filters['category_ids'] as $index => $categoryId) {
                $paramKey = ":category_id_{$index}";
                $placeholders[] = $paramKey;
                $params[$paramKey] = $categoryId;
            }
            $query .= " AND ci.category_id IN (" . implode(', ', $placeholders) . ")";
        }

        $query .= " GROUP BY p.id, s.name, s.id";

        // Sorting
        $sortBy = $filters['sort_by'] ?? 'created_at';
        $sortOrder = strtoupper($filters['sort_order'] ?? 'DESC');

        // Map sort field names
        $sortField = match($sortBy) {
            'product_name' => 'p.name',
            'price' => 'p.price',
            'stock' => 'p.stock',
            default => 'p.created_at'
        };

        // Ensure deleted products appear last if included
        if (!empty($filters['include_deleted'])) {
            $query .= " ORDER BY p.deleted_at IS NULL DESC, {$sortField} {$sortOrder}";
        } else {
            $query .= " ORDER BY {$sortField} {$sortOrder}";
        }

        $stmt = $this->db->prepare($query);
        
        // Bind parameters
        foreach ($params as $key => $value) {
            if (str_starts_with($key, ':category_id_') || $key === ':store_id') {
                $stmt->bindValue($key, $value, PDO::PARAM_INT);
            } else {
                $stmt->bindValue($key, $value);
            }
        }
        
        $stmt->execute();
        return $stmt->fetchAll();
    }

    public function getById($id)
    {
        $stmt = $this->db->prepare("
            SELECT p.*, s.name as store_name, s.id as store_id, s.description as store_description, s.logo as store_logo,
            STRING_AGG(c.name, ', ') as categories
            FROM products p
            LEFT JOIN stores s ON p.store_id = s.id
            LEFT JOIN category_items ci ON p.id = ci.product_id
            LEFT JOIN categories c ON ci.category_id = c.id
            WHERE p.id = :id AND p.deleted_at IS NULL
            GROUP BY p.id, s.name, s.id, s.description, s.logo
        ");
        $stmt->execute([':id' => $id]);
        return $stmt->fetch();
    }

    public function find(int $id): ?array
    {
        $stmt = $this->db->prepare("
            SELECT * FROM products
            WHERE id = :id AND deleted_at IS NULL
        ");
        $stmt->execute([':id' => $id]);
        $result = $stmt->fetch();
        return $result ?: null;
    }

    public function create($data)
    {
        $stmt = $this->db->prepare("
            INSERT INTO products (store_id, name, description, price, stock, image_path)
            VALUES (:store_id, :name, :description, :price, :stock, :image_path)
            RETURNING id
        ");
        $stmt->execute([
            ':store_id' => $data['store_id'],
            ':name' => $data['name'],
            ':description' => $data['description'],
            ':price' => $data['price'],
            ':stock' => $data['stock'],
            ':image_path' => $data['image_path']
        ]);
        return $stmt->fetch()['id'];
    }

    public function updateProduct($id, $data)
    {
        $fields = [];
        $params = [':id' => $id];

        foreach ($data as $key => $value) {
            $fields[] = "$key = :$key";
            $params[":$key"] = $value;
        }

        $query = "UPDATE products SET " . implode(', ', $fields) . ", updated_at = CURRENT_TIMESTAMP WHERE id = :id";
        $stmt = $this->db->prepare($query);
        return $stmt->execute($params);
    }

    public function delete(int $id): bool
    {
        // Soft delete - override parent method
        $stmt = $this->db->prepare("
            UPDATE products SET deleted_at = CURRENT_TIMESTAMP WHERE id = :id
        ");
        return $stmt->execute([':id' => $id]);
    }

    public function getLowStockProducts($storeId, $threshold = 10)
    {
        $stmt = $this->db->prepare("
            SELECT * FROM products
            WHERE store_id = :store_id AND stock < :threshold AND deleted_at IS NULL
            ORDER BY stock ASC
        ");
        $stmt->execute([
            ':store_id' => $storeId,
            ':threshold' => $threshold
        ]);
        return $stmt->fetchAll();
    }
}

