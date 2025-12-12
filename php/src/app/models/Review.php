<?php

class Review extends Model
{
    protected string $table = 'product_reviews';

    public function create(array $data): int
    {
        $query = "INSERT INTO {$this->table}
                  (product_id, user_id, order_id, rating, comment)
                  VALUES (:product_id, :user_id, :order_id, :rating, :comment)
                  RETURNING id";

        $stmt = $this->db->prepare($query);
        $stmt->execute([
            ':product_id' => $data['product_id'],
            ':user_id' => $data['user_id'],
            ':order_id' => $data['order_id'],
            ':rating' => $data['rating'],
            ':comment' => $data['comment'] ?? null
        ]);

        return $stmt->fetchColumn();
    }

    public function addPhoto(int $reviewId, string $photoPath, int $displayOrder): void
    {
        $query = "INSERT INTO review_photos (review_id, photo_path, display_order)
                  VALUES (:review_id, :photo_path, :display_order)";

        $stmt = $this->db->prepare($query);
        $stmt->execute([
            ':review_id' => $reviewId,
            ':photo_path' => $photoPath,
            ':display_order' => $displayOrder
        ]);
    }

    public function getByProductId(int $productId, int $limit = 10, int $offset = 0): array
    {
        $query = "SELECT pr.*, u.full_name as user_name
                  FROM {$this->table} pr
                  JOIN users u ON pr.user_id = u.id
                  WHERE pr.product_id = :product_id
                  AND pr.is_visible = true
                  ORDER BY pr.created_at DESC
                  LIMIT :limit OFFSET :offset";

        $stmt = $this->db->prepare($query);
        $stmt->bindValue(':product_id', $productId, PDO::PARAM_INT);
        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
        $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
        $stmt->execute();

        return $stmt->fetchAll();
    }

    public function getPhotosByReviewId(int $reviewId): array
    {
        $query = "SELECT * FROM review_photos
                  WHERE review_id = :review_id
                  ORDER BY display_order ASC";

        $stmt = $this->db->prepare($query);
        $stmt->execute([':review_id' => $reviewId]);

        return $stmt->fetchAll();
    }

    public function getAverageRating(int $productId): ?array
    {
        $query = "SELECT
                  AVG(rating) as average_rating,
                  COUNT(*) as total_reviews,
                  SUM(CASE WHEN rating = 5 THEN 1 ELSE 0 END) as five_star,
                  SUM(CASE WHEN rating = 4 THEN 1 ELSE 0 END) as four_star,
                  SUM(CASE WHEN rating = 3 THEN 1 ELSE 0 END) as three_star,
                  SUM(CASE WHEN rating = 2 THEN 1 ELSE 0 END) as two_star,
                  SUM(CASE WHEN rating = 1 THEN 1 ELSE 0 END) as one_star
                  FROM {$this->table}
                  WHERE product_id = :product_id AND is_visible = true";

        $stmt = $this->db->prepare($query);
        $stmt->execute([':product_id' => $productId]);

        return $stmt->fetch();
    }

    public function countByProductId(int $productId): int
    {
        $query = "SELECT COUNT(*) FROM {$this->table}
                  WHERE product_id = :product_id AND is_visible = true";

        $stmt = $this->db->prepare($query);
        $stmt->execute([':product_id' => $productId]);

        return (int)$stmt->fetchColumn();
    }

    public function canUserReview(int $userId, int $productId, int $orderId): bool
    {
        $query = "SELECT COUNT(*) FROM {$this->table}
                  WHERE user_id = :user_id
                  AND product_id = :product_id
                  AND order_id = :order_id";

        $stmt = $this->db->prepare($query);
        $stmt->execute([
            ':user_id' => $userId,
            ':product_id' => $productId,
            ':order_id' => $orderId
        ]);

        return $stmt->fetchColumn() == 0;
    }

    public function addSellerResponse(int $reviewId, string $response): bool
    {
        $query = "UPDATE {$this->table}
                  SET seller_response = :response, updated_at = CURRENT_TIMESTAMP
                  WHERE id = :review_id";

        $stmt = $this->db->prepare($query);
        return $stmt->execute([
            ':review_id' => $reviewId,
            ':response' => $response
        ]);
    }

    public function addAdminResponse(int $reviewId, string $response): bool
    {
        $query = "UPDATE {$this->table}
                  SET admin_response = :response,
                      is_moderated = true,
                      updated_at = CURRENT_TIMESTAMP
                  WHERE id = :review_id";

        $stmt = $this->db->prepare($query);
        return $stmt->execute([
            ':review_id' => $reviewId,
            ':response' => $response
        ]);
    }

    public function hideReview(int $reviewId): bool
    {
        $query = "UPDATE {$this->table}
                  SET is_visible = false,
                      is_moderated = true,
                      updated_at = CURRENT_TIMESTAMP
                  WHERE id = :review_id";

        $stmt = $this->db->prepare($query);
        return $stmt->execute([':review_id' => $reviewId]);
    }

    public function showReview(int $reviewId): bool
    {
        $query = "UPDATE {$this->table}
                  SET is_visible = true, updated_at = CURRENT_TIMESTAMP
                  WHERE id = :review_id";

        $stmt = $this->db->prepare($query);
        return $stmt->execute([':review_id' => $reviewId]);
    }

    public function getAllReviewsForAdmin(int $limit = 10, int $offset = 0, string $search = ''): array
    {
        $query = "SELECT pr.*,
                  u.full_name as user_name,
                  p.name as product_name,
                  p.id as product_id
                  FROM {$this->table} pr
                  JOIN users u ON pr.user_id = u.id
                  JOIN order_items oi ON pr.order_id = oi.order_id
                  JOIN products p ON oi.product_id = p.id
                  WHERE 1=1";

        $params = [];

        if (!empty($search)) {
            $query .= " AND (u.full_name LIKE :search OR p.name LIKE :search OR pr.comment LIKE :search)";
            $params[':search'] = '%' . $search . '%';
        }

        $query .= " ORDER BY pr.created_at DESC
                    LIMIT :limit OFFSET :offset";

        $stmt = $this->db->prepare($query);
        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
        $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);

        foreach ($params as $key => $value) {
            $stmt->bindValue($key, $value);
        }

        $stmt->execute();
        return $stmt->fetchAll();
    }

    public function countAllReviewsForAdmin(string $search = ''): int
    {
        $query = "SELECT COUNT(*)
                  FROM {$this->table} pr
                  JOIN users u ON pr.user_id = u.id
                  JOIN order_items oi ON pr.order_id = oi.order_id
                  JOIN products p ON oi.product_id = p.id
                  WHERE 1=1";

        $params = [];

        if (!empty($search)) {
            $query .= " AND (u.full_name LIKE :search OR p.name LIKE :search OR pr.comment LIKE :search)";
            $params[':search'] = '%' . $search . '%';
        }

        $stmt = $this->db->prepare($query);

        foreach ($params as $key => $value) {
            $stmt->bindValue($key, $value);
        }

        $stmt->execute();
        return (int)$stmt->fetchColumn();
    }

    public function getReviewWithStoreId(int $reviewId): ?array
    {
        $query = "SELECT pr.id, oi.product_id, p.store_id
                  FROM {$this->table} pr
                  JOIN order_items oi ON pr.order_id = oi.order_id
                  JOIN products p ON oi.product_id = p.id
                  WHERE pr.id = :review_id";

        $stmt = $this->db->prepare($query);
        $stmt->execute([':review_id' => $reviewId]);

        $result = $stmt->fetch();
        return $result ?: null;
    }
}
