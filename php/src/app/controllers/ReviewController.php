<?php

class ReviewController extends Controller
{
    private Review $reviewModel;
    private Order $orderModel;
    private Product $productModel;

    public function __construct()
    {
        $this->reviewModel = new Review();
        $this->orderModel = new Order();
        $this->productModel = new Product();
    }

    public function create(): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            $this->json(['success' => false, 'error' => 'Method not allowed']);
            return;
        }

        $userId = $_SESSION['user_id'];
        $productId = (int)($_POST['product_id'] ?? 0);
        $orderId = (int)($_POST['order_id'] ?? 0);
        $rating = (int)($_POST['rating'] ?? 0);
        $comment = trim($_POST['comment'] ?? '');

        if (!$productId || !$orderId) {
            $this->json(['success' => false, 'error' => 'Product ID and Order ID are required']);
            return;
        }

        if ($rating < 1 || $rating > 5) {
            $this->json(['success' => false, 'error' => 'Rating must be between 1 and 5']);
            return;
        }

        if (empty($comment)) {
            $this->json(['success' => false, 'error' => 'Review comment is required']);
            return;
        }

        if (strlen($comment) > 500) {
            $this->json(['success' => false, 'error' => 'Comment must not exceed 500 characters']);
            return;
        }

        $order = $this->orderModel->find($orderId);
        if (!$order || $order['user_id'] != $userId) {
            $this->json(['success' => false, 'error' => 'Order not found or unauthorized']);
            return;
        }

        if ($order['status'] !== 'received') {
            $this->json(['success' => false, 'error' => 'Can only review received orders']);
            return;
        }

        if (!$this->reviewModel->canUserReview($userId, $productId, $orderId)) {
            $this->json(['success' => false, 'error' => 'You have already reviewed this product']);
            return;
        }

        try {
            $reviewId = $this->reviewModel->create([
                'product_id' => $productId,
                'user_id' => $userId,
                'order_id' => $orderId,
                'rating' => $rating,
                'comment' => $comment
            ]);

            if (isset($_FILES['photos']) && is_array($_FILES['photos']['name'])) {
                $photoCount = min(3, count($_FILES['photos']['name']));

                for ($i = 0; $i < $photoCount; $i++) {
                    if ($_FILES['photos']['error'][$i] === UPLOAD_ERR_OK) {
                        try {
                            $file = [
                                'name' => $_FILES['photos']['name'][$i],
                                'type' => $_FILES['photos']['type'][$i],
                                'tmp_name' => $_FILES['photos']['tmp_name'][$i],
                                'error' => $_FILES['photos']['error'][$i],
                                'size' => $_FILES['photos']['size'][$i]
                            ];
                            $photoPath = uploadImage($file, 'reviews', 'review_');
                            $this->reviewModel->addPhoto($reviewId, $photoPath, $i + 1);
                        } catch (Exception $e) {
                            error_log("Failed to upload photo at index $i for review $reviewId: " . $e->getMessage());
                        }
                    }
                }
            }

            $this->json(['success' => true, 'message' => 'Review submitted successfully', 'review_id' => $reviewId]);
        } catch (Exception $e) {
            error_log("Review creation error: " . $e->getMessage());
            $this->json(['success' => false, 'error' => 'Failed to submit review']);
        }
    }

    public function getByProduct(int $productId): void
    {
        $page = isset($_GET['page']) ? max(1, (int)$_GET['page']) : 1;
        $perPage = 10;
        $offset = ($page - 1) * $perPage;

        $reviews = $this->reviewModel->getByProductId($productId, $perPage, $offset);
        $totalReviews = $this->reviewModel->countByProductId($productId);
        $totalPages = max(1, ceil($totalReviews / $perPage));

        foreach ($reviews as &$review) {
            $review['photos'] = $this->reviewModel->getPhotosByReviewId($review['id']);
        }

        $this->json([
            'success' => true,
            'reviews' => $reviews,
            'pagination' => [
                'currentPage' => $page,
                'totalPages' => $totalPages,
                'totalReviews' => $totalReviews
            ]
        ]);
    }

    public function getRatingStats(int $productId): void
    {
        $stats = $this->reviewModel->getAverageRating($productId);

        $this->json([
            'success' => true,
            'stats' => $stats
        ]);
    }

    public function addSellerResponse(int $reviewId): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            $this->json(['success' => false, 'error' => 'Method not allowed']);
            return;
        }

        $response = $_POST['response'] ?? '';

        if (empty(trim($response))) {
            http_response_code(400);
            $this->json(['success' => false, 'error' => 'Response is required']);
            return;
        }

        if (strlen($response) > 500) {
            http_response_code(400);
            $this->json(['success' => false, 'error' => 'Response must not exceed 500 characters']);
            return;
        }

        $sellerId = $_SESSION['user_id'];

        $review = $this->reviewModel->getReviewWithStoreId($reviewId);

        if (!$review) {
            http_response_code(404);
            $this->json(['success' => false, 'error' => 'Review not found']);
            return;
        }

        if ($review['store_id'] != $sellerId) {
            http_response_code(403);
            $this->json(['success' => false, 'error' => 'You can only respond to reviews of your own products']);
            return;
        }

        $success = $this->reviewModel->addSellerResponse($reviewId, trim($response));

        if ($success) {
            $this->json([
                'success' => true,
                'message' => 'Response submitted successfully'
            ]);
        } else {
            http_response_code(500);
            $this->json(['success' => false, 'error' => 'Failed to submit response']);
        }
    }
}
