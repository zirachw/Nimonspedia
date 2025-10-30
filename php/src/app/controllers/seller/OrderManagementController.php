<?php

class OrderManagementController extends Controller
{
    private Order $orderModel;
    private Store $storeModel;
    private User $userModel;

    public function __construct()
    {
        $this->orderModel = new Order();
        $this->storeModel = new Store();
        $this->userModel = new User();
    }

    private function getSellerStore(): ?array
    {
        $userId = $_SESSION['user_id'] ?? null;
        if (!$userId) {
            return null;
        }
        return $this->storeModel->findByUserId($userId);
    }

    public function index(): void
    {
        $store = $this->getSellerStore();

        if (!$store) {
            $this->redirect('/seller/dashboard');
            return;
        }

        $status = $_GET['status'] ?? null;
        $orders = $this->orderModel->getByStore($store['id'], $status);

        $this->view('seller/orders/index', [
            'orders' => $orders,
            'store' => $store,
            'currentStatus' => $status,
            'user' => $_SESSION
        ]);
    }

    public function show(string $id = null): void
    {
        $orderId = $id ?? $_GET['id'] ?? null;

        if (!$orderId) {
            $this->redirect('/seller/orders');
            return;
        }

        $store = $this->getSellerStore();
        if (!$store) {
            $this->redirect('/seller/dashboard');
            return;
        }

        $order = $this->orderModel->getWithDetails((int)$orderId);

        if (!$order || $order['store_id'] != $store['id']) {
            $_SESSION['error'] = 'Order not found';
            $this->redirect('/seller/orders');
            return;
        }

        $this->view('seller/orders/detail', [
            'order' => $order,
            'store' => $store,
            'user' => $_SESSION
        ]);
    }

    public function approve(string $id = null): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            $this->redirect('/seller/orders');
            return;
        }

        $orderId = $id ?? $_POST['id'] ?? null;

        if (!$orderId) {
            $this->json(['success' => false, 'message' => 'Order ID required'], 400);
            return;
        }

        $store = $this->getSellerStore();
        if (!$store) {
            $this->json(['success' => false, 'message' => 'Store not found'], 404);
            return;
        }

        $order = $this->orderModel->find((int)$orderId);

        if (!$order || $order['store_id'] != $store['id']) {
            $this->json(['success' => false, 'message' => 'Order not found'], 404);
            return;
        }

        if ($order['status'] !== 'waiting_approval') {
            $this->json(['success' => false, 'message' => 'Order cannot be approved'], 400);
            return;
        }

        $success = $this->orderModel->updateStatus((int)$orderId, 'approved');

        $this->json([
            'success' => $success,
            'message' => $success ? 'Order approved successfully' : 'Failed to approve order'
        ]);
    }

    public function reject(string $id = null): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            $this->redirect('/seller/orders');
            return;
        }

        $orderId = $id ?? $_POST['id'] ?? null;

        if (!$orderId) {
            $this->json(['success' => false, 'message' => 'Order ID required'], 400);
            return;
        }

        $store = $this->getSellerStore();
        if (!$store) {
            $this->json(['success' => false, 'message' => 'Store not found'], 404);
            return;
        }

        $order = $this->orderModel->find((int)$orderId);

        if (!$order || $order['store_id'] != $store['id']) {
            $this->json(['success' => false, 'message' => 'Order not found'], 404);
            return;
        }

        if ($order['status'] !== 'waiting_approval') {
            $this->json(['success' => false, 'message' => 'Order cannot be rejected'], 400);
            return;
        }

        try {
            // Begin transaction
            $this->orderModel->beginTransaction();

            // Update order status
            $this->orderModel->updateStatus((int)$orderId, 'rejected');

            // Refund buyer
            $this->userModel->updateBalance($order['user_id'], $order['total_amount']);

            $this->orderModel->commit();

            $this->json([
                'success' => true,
                'message' => 'Order rejected and buyer refunded'
            ]);
        } catch (Exception $e) {
            $this->orderModel->rollBack();
            $this->json([
                'success' => false,
                'message' => 'Failed to reject order: ' . $e->getMessage()
            ], 500);
        }
    }

    public function ship(string $id = null): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            $this->redirect('/seller/orders');
            return;
        }

        $orderId = $id ?? $_POST['id'] ?? null;

        if (!$orderId) {
            $this->json(['success' => false, 'message' => 'Order ID required'], 400);
            return;
        }

        $store = $this->getSellerStore();
        if (!$store) {
            $this->json(['success' => false, 'message' => 'Store not found'], 404);
            return;
        }

        $order = $this->orderModel->find((int)$orderId);

        if (!$order || $order['store_id'] != $store['id']) {
            $this->json(['success' => false, 'message' => 'Order not found'], 404);
            return;
        }

        if ($order['status'] !== 'approved') {
            $this->json(['success' => false, 'message' => 'Only approved orders can be shipped'], 400);
            return;
        }

        try {
            // Begin transaction
            $this->orderModel->beginTransaction();

            // Update order status
            $this->orderModel->updateStatus((int)$orderId, 'on_delivery');

            // Transfer amount to store balance
            $this->storeModel->updateBalance($store['id'], $order['total_amount']);

            $this->orderModel->commit();

            $this->json([
                'success' => true,
                'message' => 'Order marked as shipped'
            ]);
        } catch (Exception $e) {
            $this->orderModel->rollBack();
            $this->json([
                'success' => false,
                'message' => 'Failed to ship order: ' . $e->getMessage()
            ], 500);
        }
    }
}
