<?php

class SellerAuctionController extends Controller
{
    private Product $productModel;
    private Store $storeModel;
    private $db;

    public function __construct()
    {
        $this->productModel = new Product();
        $this->storeModel = new Store();
        $this->db = Database::getInstance();
    }

    public function create()
    {
        $userId = $_SESSION['user_id'] ?? null;

        if (!$userId) {
            $this->redirect('/login');
            return;
        }

        $store = $this->storeModel->findByUserId($userId);

        if (!$store) {
            $this->redirect('/seller/store/create');
            return;
        }

        $products = $this->productModel->findByStore($store['id']);

        $this->view('seller/create-auction', [
            'store' => $store,
            'products' => $products
        ]);
    }

    public function store()
    {
        header('Content-Type: application/json');

        try {
            // Middleware already validated SELLER role, just get user_id
            $userId = $_SESSION['user_id'];

            // Get JSON input
            $input = file_get_contents('php://input');
            $data = json_decode($input, true);

            if (!$data) {
                http_response_code(400);
                echo json_encode([
                    'success' => false,
                    'error' => 'Invalid JSON data'
                ]);
                return;
            }

            // Validate required fields
            $productId = $data['product_id'] ?? null;
            $quantity = $data['quantity'] ?? null;
            $startingPrice = $data['starting_price'] ?? null;
            $minIncrement = $data['min_increment'] ?? null;
            $duration = $data['duration'] ?? null;
            $scheduledStartTime = $data['start_time'] ?? null;

            if (!$productId || !$quantity || !$startingPrice || !$minIncrement || !$duration) {
                http_response_code(400);
                echo json_encode([
                    'success' => false,
                    'error' => 'Missing required fields (product_id, quantity, starting_price, min_increment, duration)'
                ]);
                return;
            }

            // Validate scheduled start time if provided
            if ($scheduledStartTime) {
                $scheduledDateTime = strtotime($scheduledStartTime);
                $now = time();
                
                if ($scheduledDateTime === false) {
                    http_response_code(400);
                    echo json_encode([
                        'success' => false,
                        'error' => 'Invalid start time format'
                    ]);
                    return;
                }
                
                if ($scheduledDateTime <= $now) {
                    http_response_code(400);
                    echo json_encode([
                        'success' => false,
                        'error' => 'Scheduled start time must be in the future'
                    ]);
                    return;
                }
            }

            // Check if seller already has an active or scheduled auction
            $stmt = $this->db->prepare(
                "SELECT id FROM auctions WHERE seller_id = :seller_id AND status IN ('active', 'scheduled') LIMIT 1"
            );
            $stmt->execute(['seller_id' => $userId]);
            $existingAuction = $stmt->fetch();

            if ($existingAuction) {
                http_response_code(400);
                echo json_encode([
                    'success' => false,
                    'error' => 'You already have an active or scheduled auction. Only 1 auction allowed per seller at a time.'
                ]);
                return;
            }

            // Verify product belongs to seller and has enough stock
            $stmt = $this->db->prepare(
                "SELECT p.stock, p.store_id, s.user_id
                 FROM products p
                 JOIN stores s ON p.store_id = s.id
                 WHERE p.id = :product_id AND s.user_id = :user_id"
            );
            $stmt->execute(['product_id' => $productId, 'user_id' => $userId]);
            $product = $stmt->fetch();

            if (!$product) {
                http_response_code(404);
                echo json_encode([
                    'success' => false,
                    'error' => 'Product not found or you don\'t own this product'
                ]);
                return;
            }

            if ($product['stock'] < $quantity) {
                http_response_code(400);
                echo json_encode([
                    'success' => false,
                    'error' => "Insufficient stock. Available: {$product['stock']}, Requested: {$quantity}"
                ]);
                return;
            }

            // Calculate start and end times
            if ($scheduledStartTime) {
                $startTime = date('Y-m-d H:i:s', strtotime($scheduledStartTime));
                $endTime = date('Y-m-d H:i:s', strtotime($scheduledStartTime) + ($duration * 60));
                $status = 'scheduled'; // New status for scheduled auctions
            } else {
                $startTime = date('Y-m-d H:i:s');
                $endTime = date('Y-m-d H:i:s', time() + ($duration * 60));
                $status = 'active';
            }

            // Insert auction
            $stmt = $this->db->prepare(
                "INSERT INTO auctions (product_id, seller_id, quantity, starting_price, current_price, min_increment, start_time, end_time, status)
                 VALUES (:product_id, :seller_id, :quantity, :starting_price, :starting_price, :min_increment, :start_time, :end_time, :status)
                 RETURNING id"
            );

            $stmt->execute([
                'product_id' => $productId,
                'seller_id' => $userId,
                'quantity' => $quantity,
                'starting_price' => $startingPrice,
                'min_increment' => $minIncrement,
                'start_time' => $startTime,
                'end_time' => $endTime,
                'status' => $status
            ]);

            $result = $stmt->fetch();

            if (!$result || !isset($result['id'])) {
                throw new Exception('Failed to create auction');
            }

            echo json_encode([
                'success' => true,
                'data' => [
                    'auction_id' => $result['id'],
                    'message' => 'Auction created successfully'
                ]
            ]);

        } catch (Exception $e) {
            error_log('Error creating auction: ' . $e->getMessage());
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'error' => 'Failed to create auction: ' . $e->getMessage()
            ]);
        }
    }
}
