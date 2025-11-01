<?php

class OrderController extends Controller
{
    private Order $orderModel;
    private OrderItem $orderItemModel;
    private Cart $cartModel;
    private Product $productModel;
    private User $userModel;
    private Store $storeModel;

    public function __construct()
    {
        $this->orderModel = new Order();
        $this->orderItemModel = new OrderItem();
        $this->cartModel = new Cart();
        $this->productModel = new Product();
        $this->userModel = new User();
        $this->storeModel = new Store();
    }

    public function index(): void
    {
        $userId = $_SESSION['user_id'];
        $status = $_GET['status'] ?? null;
        $page = isset($_GET['page']) ? max(1, (int)$_GET['page']) : 1;
        $perPage = 10;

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

        if ($this->isAjax() || isset($_GET['ajax'])) {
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
            'totalOrders' => $totalOrders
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

        if (empty($selectedCartItems)) {
            $this->redirect('/cart');
            return;
        }

        $cartItemsGrouped = $this->cartModel->getByUserIdGroupedByStore($userId, $selectedCartItems);

        if (empty($cartItemsGrouped)) {
            $this->redirect('/cart');
            return;
        }
        $grandTotal = 0;
        foreach ($cartItemsGrouped as $group) {
            $grandTotal += $group['subtotal'];
        }
        $this->view('buyer/checkout', [
            'cartItemsGrouped' => $cartItemsGrouped,
            'grandTotal' => $grandTotal,
            'user' => $user
        ]);
    }

    public function processCheckout(): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            $this->json(['success' => false, 'error' => 'Method not allowed'], 405);
            return;
        }

        $userId = $_SESSION['user_id'];
        $user = $this->userModel->find($userId);

        $selectedCartItems = $_SESSION['selected_cart_items'] ?? [];

        if (empty($selectedCartItems)) {
            $this->json(['success' => false, 'error' => 'No items selected for checkout'], 400);
            return;
        }

        $cartItemsGrouped = $this->cartModel->getByUserIdGroupedByStore($userId, $selectedCartItems);
        if (empty($cartItemsGrouped)) {
            $this->json(['success' => false, 'error' => 'Selected items not found'], 400);
            return;
        }

        $grandTotal = 0;
        foreach ($cartItemsGrouped as $group) {
            $grandTotal += $group['subtotal'];
        }

        if ($user['balance'] < $grandTotal) {
            $this->json([
                'success' => false,
                'error' => 'Insufficient balance. Please top up your account.',
                'required' => $grandTotal,
                'current' => $user['balance']
            ], 400);
            return;
        }

        try {
            $createdOrders = [];
            foreach ($cartItemsGrouped as $storeGroup) {
                $storeId = $storeGroup['store_id'];
                $storeTotal = $storeGroup['subtotal'];
                $orderId = $this->orderModel->createOrder($userId, $storeId, $storeTotal, $user['address']);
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
                    if (!$product) {
                        throw new Exception("Product {$item['product_id']} not found");
                    }

                    $newStock = $product['stock'] - $item['quantity'];
                    if ($newStock < 0) {
                        throw new Exception("Insufficient stock for product: {$product['name']}");
                    }

                    $this->productModel->update($item['product_id'], [
                        'stock' => $newStock
                    ]);
                }

                $this->orderItemModel->createMultipleItems($orderId, $orderItems);

                $createdOrders[] = $orderId;
            }
            $newBalance = $user['balance'] - $grandTotal;
            $this->userModel->update($userId, [
                'balance' => $newBalance
            ]);

            foreach ($selectedCartItems as $cartItemId) {
                $this->cartModel->delete($cartItemId);
            }

            unset($_SESSION['selected_cart_items']);

            $this->json([
                'success' => true,
                'message' => 'Orders created successfully',
                'orderIds' => $createdOrders,
                'totalAmount' => $grandTotal,
                'newBalance' => $newBalance
            ]);

        } catch (Exception $e) {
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

        // Update order status to received and set received_at timestamp
        $success = $this->orderModel->update($orderId, [
            'status' => 'received',
            'received_at' => date('Y-m-d H:i:s')
        ]);

        if ($success) {
            $store = $this->storeModel->find($order['store_id']);
            if ($store) {
                $updated = $this->storeModel->updateBalance($order['store_id'], $order['total_amount']);
                if (!$updated) {
                    throw new Exception("Failed to update store ({$order['store_id']}) balance after order received.");
                } else {
                    $_SESSION['store_balance'] = $this->storeModel->find($order['store_id'])['balance'];
                }
            }

            $this->json([
                'success' => true,
                'message' => 'Order confirmed as received'
            ]);
        } else {
            $this->json(['success' => false, 'error' => 'Failed to update order status'], 500);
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
