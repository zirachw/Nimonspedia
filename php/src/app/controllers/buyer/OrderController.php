<?php

class OrderController extends Controller
{
    private Order $orderModel;
    private OrderItem $orderItemModel;
    private Cart $cartModel;
    private Product $productModel;
    private User $userModel;

    public function __construct()
    {
        $this->orderModel = new Order();
        $this->orderItemModel = new OrderItem();
        $this->cartModel = new Cart();
        $this->productModel = new Product();
        $this->userModel = new User();
    }

    public function index(): void
    {
        $userId = $_SESSION['user_id'];
        $status = $_GET['status'] ?? null;
        $page = isset($_GET['page']) ? max(1, (int)$_GET['page']) : 1;
        $perPage = isset($_GET['limit']) ? max(5, min(10, (int)$_GET['limit'])) : 5;

        $filters = [];
        if ($status) {
            $filters['status'] = $status;
        }

        $totalOrders = $this->orderModel->countByUserId($userId, $filters);
        $totalPages = max(1, ceil($totalOrders / $perPage));

        $page = min($page, $totalPages);

        $filters['limit'] = $perPage;
        $filters['offset'] = ($page - 1) * $perPage;

        $orders = $this->orderModel->getByUserId($userId, $filters);
        $statistics = $this->orderModel->getBuyerStatistics($userId);
        $user = $this->userModel->find($userId);

        if ($this->isAjax()) {
            $this->json([
                'success' => true,
                'orders' => $orders,
                'statistics' => $statistics,
                'pagination' => [
                    'currentPage' => $page,
                    'totalPages' => $totalPages,
                    'totalOrders' => $totalOrders,
                    'perPage' => $perPage
                ]
            ]);
            return;
        }

        $this->view('buyer/orders', [
            'orders' => $orders,
            'statistics' => $statistics,
            'user' => $user,
            'currentStatus' => $status,
            'currentPage' => $page,
            'totalPages' => $totalPages,
            'totalOrders' => $totalOrders,
            'currentLimit' => $perPage
        ]);
    }

    public function detail($orderId): void
    {
        $userId = $_SESSION['user_id'];
        $orderId = (int)$orderId;

        if (!$this->orderModel->belongsToUser($orderId, $userId)) {
            http_response_code(403);
            $this->view('errors/403', ['message' => 'Unauthorized access to order']);
            return;
        }
        $order = $this->orderModel->getById($orderId);
        if (!$order) {
            http_response_code(404);
            $this->view('errors/404', ['message' => 'Order not found']);
            return;
        }

        $orderItems = $this->orderItemModel->getByOrderId($orderId);
        $user = $this->userModel->find($userId);

        if ($this->isAjax()) {
            $this->json([
                'success' => true,
                'order' => $order,
                'items' => $orderItems
            ]);
            return;
        }
        $this->view('buyer/order-detail', [
            'order' => $order,
            'orderItems' => $orderItems,
            'user' => $user
        ]);
    }

    public function checkout(): void
    {
        $userId = $_SESSION['user_id'];
        $user = $this->userModel->find($userId);

        $selectedCartItems = $_SESSION['selected_cart_items'] ?? [];
        $cartItemsGrouped = [];
        $grandTotal = 0;

        if (!empty($selectedCartItems)) {
            $cartItemsGrouped = $this->cartModel->getByUserIdGroupedByStore($userId, $selectedCartItems);

            foreach ($cartItemsGrouped as $group) {
                $grandTotal += $group['subtotal'];
            }
        }

        $this->view('buyer/checkout', [
            'cartItemsGrouped' => $cartItemsGrouped,
            'grandTotal' => $grandTotal,
            'user' => $user
        ]);
    }


    private function validateProduct(array $item, int $productId): array
    {
        $product = $this->productModel->getById($productId);

        if (!$product) {
            return [
                'valid' => false,
                'product_id' => $productId,
                'cart_item_id' => $item['id'] ?? null,
                'product_name' => $item['name'] ?? 'Unknown Product',
                'error' => 'Product not found or has been deleted',
                'error_type' => 'not_found'
            ];
        }

        if ($product['stock'] < $item['quantity']) {
            return [
                'valid' => false,
                'product_id' => $productId,
                'cart_item_id' => $item['id'] ?? null,
                'product_name' => $product['name'],
                'requested' => $item['quantity'],
                'available' => $product['stock'],
                'error' => "Insufficient stock. Available: {$product['stock']}",
                'error_type' => 'insufficient_stock'
            ];
        }

        return ['valid' => true, 'product' => $product];
    }


    public function process(): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            $this->json(['success' => false, 'error' => 'Method not allowed'], 405);
            return;
        }

        $userId = $_SESSION['user_id'];
        $user = $this->userModel->find($userId);
        $selectedCartItems = $_SESSION['selected_cart_items'] ?? [];

        // Get address from request body (in case it was updated during checkout)
        $requestData = json_decode(file_get_contents('php://input'), true);
        $shippingAddress = $requestData['address'] ?? $user['address'];

        if (empty($selectedCartItems)) {
            $this->json(['success' => false, 'error' => 'No items selected for checkout'], 400);
            return;
        }

        $allCartItems = $this->cartModel->getByUserIdWithDeleted($userId);
        $cartItemsMap = [];
        foreach ($allCartItems as $item) {
            $cartItemsMap[$item['id']] = $item;
        }

        $invalidProducts = [];
        $grandTotal = 0;
        
        foreach ($selectedCartItems as $cartId) {
            if (!isset($cartItemsMap[$cartId])) {
                $invalidProducts[] = [
                    'cart_item_id' => $cartId,
                    'product_id' => null,
                    'product_name' => 'Unknown Product',
                    'error' => 'Product has been removed from cart',
                    'error_type' => 'not_found'
                ];
                continue;
            }

            $item = $cartItemsMap[$cartId];
            
            if ($item['deleted_at'] !== null) {
                $invalidProducts[] = [
                    'cart_item_id' => $item['id'],
                    'product_id' => $item['product_id'],
                    'product_name' => $item['name'],
                    'error' => 'Product has been deleted by seller',
                    'error_type' => 'not_found'
                ];
                continue;
            }
            
            $validation = $this->validateProduct($item, $item['product_id']);
            
            if (!$validation['valid']) {
                $invalidProducts[] = $validation;
            } else {
                $grandTotal += $item['quantity'] * $item['price'];
            }
        }

        if (!empty($invalidProducts)) {
            $this->json([
                'success' => false,
                'error' => 'Some products are no longer available',
                'invalidProducts' => $invalidProducts
            ], 400);
            return;
        }

        $cartItemsGrouped = $this->cartModel->getByUserIdGroupedByStore($userId, $selectedCartItems);

        if ($user['balance'] < $grandTotal) {
            $this->json([
                'success' => false,
                'error' => 'Insufficient balance. Please top up your account.',
                'insufficientBalance' => true,
                'required' => $grandTotal,
                'current' => $user['balance']
            ], 400);
            return;
        }

        try {
            $this->orderModel->beginTransaction();

            $createdOrders = [];
            foreach ($cartItemsGrouped as $storeGroup) {
                $storeId = $storeGroup['store_id'];
                $storeTotal = $storeGroup['subtotal'];
                $orderId = $this->orderModel->createOrder($userId, $storeId, $storeTotal, $shippingAddress);
                if (!$orderId) {
                    throw new Exception("Failed to create order for store {$storeId}");
                }

                $orderItems = [];
                foreach ($storeGroup['items'] as $item) {
                    $orderItems[] = [
                        'product_id' => $item['product_id'],
                        'quantity' => $item['quantity'],
                        'price' => $item['price']
                    ];

                    $product = $this->productModel->getById($item['product_id']);
                    $newStock = $product['stock'] - $item['quantity'];

                    $updated = $this->productModel->update($item['product_id'], [
                        'stock' => $newStock
                    ]);

                    if (!$updated) {
                        throw new Exception("Failed to update stock for product {$item['product_id']}");
                    }
                }

                $itemsCreated = $this->orderItemModel->createMultipleItems($orderId, $orderItems);
                if (!$itemsCreated) {
                    throw new Exception("Failed to create order items for order {$orderId}");
                }

                $createdOrders[] = $orderId;
            }

            $newBalance = $user['balance'] - $grandTotal;
            $balanceUpdated = $this->userModel->update($userId, [
                'balance' => $newBalance
            ]);

            if (!$balanceUpdated) {
                throw new Exception("Failed to update user balance");
            }

            foreach ($selectedCartItems as $cartItemId) {
                $this->cartModel->delete($cartItemId);
            }
            unset($_SESSION['selected_cart_items']);

            $_SESSION['user_balance'] = $newBalance;

            $this->orderModel->commit();

            $this->json([
                'success' => true,
                'message' => 'Orders created successfully',
                'orderIds' => $createdOrders,
                'totalAmount' => $grandTotal,
                'newBalance' => $newBalance
            ]);

        } catch (Exception $e) {
            $this->orderModel->rollBack();
            error_log("Checkout error: " . $e->getMessage());
            $this->json([
                'success' => false,
                'error' => 'Failed to process checkout: ' . $e->getMessage()
            ], 500);
        }
    }

    public function confirmReceived($orderId): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            $this->json(['success' => false, 'error' => 'Method not allowed'], 405);
            return;
        }

        $userId = $_SESSION['user_id'];
        $orderId = (int)$orderId;
        if (!$this->orderModel->belongsToUser($orderId, $userId)) {
            http_response_code(403);
            $this->json(['success' => false, 'error' => 'Unauthorized'], 403);
            return;
        }

        $order = $this->orderModel->find($orderId);
        if (!$order) {
            $this->json(['success' => false, 'error' => 'Order not found'], 404);
            return;
        }
        if ($order['status'] !== 'on_delivery') {
            $this->json([
                'success' => false,
                'error' => 'Only orders on delivery can be confirmed'
            ], 400);
            return;
        }

        try {
            $success = $this->orderModel->update($orderId, [
                'status' => 'received',
                'received_at' => date('Y-m-d H:i:s')
            ]);

            if ($success) {
                $this->json([
                    'success' => true,
                    'message' => 'Order confirmed as received'
                ]);
            } else {
                $this->json(['success' => false, 'error' => 'Failed to update order status'], 500);
            }
        } catch (Exception $e) {
            error_log("Error confirming receipt: " . $e->getMessage());
            $this->json([
                'success' => false,
                'error' => 'Failed to confirm receipt: ' . $e->getMessage()
            ], 500);
        }
    }

    public function cancel($orderId): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            $this->json(['success' => false, 'error' => 'Method not allowed'], 405);
            return;
        }

        $userId = $_SESSION['user_id'];
        $orderId = (int)$orderId;
        if (!$this->orderModel->belongsToUser($orderId, $userId)) {
            http_response_code(403);
            $this->json(['success' => false, 'error' => 'Unauthorized'], 403);
            return;
        }

        $order = $this->orderModel->find($orderId);
        if (!$order) {
            $this->json(['success' => false, 'error' => 'Order not found'], 404);
            return;
        }

        if (!in_array($order['status'], ['waiting_approval', 'approved'])) {
            $this->json([
                'success' => false,
                'error' => 'Order cannot be cancelled at this stage'
            ], 400);
            return;
        }

        try {
            $orderItems = $this->orderItemModel->getByOrderId($orderId);
            foreach ($orderItems as $item) {
                $product = $this->productModel->getById($item['product_id']);
                if ($product) {
                    $newStock = $product['stock'] + $item['quantity'];
                    $this->productModel->update($item['product_id'], [
                        'stock' => $newStock
                    ]);
                }
            }

            $user = $this->userModel->find($userId);
            $newBalance = $user['balance'] + $order['total_amount'];
            $this->userModel->update($userId, [
                'balance' => $newBalance
            ]);
            $this->orderModel->updateStatus($orderId, 'rejected');
            $this->json([
                'success' => true,
                'message' => 'Order cancelled and refunded',
                'refundAmount' => $order['total_amount'],
                'newBalance' => $newBalance
            ]);

        } catch (Exception $e) {
            error_log("Cancel order error: " . $e->getMessage());
            $this->json([
                'success' => false,
                'error' => 'Failed to cancel order'
            ], 500);
        }
    }
}
