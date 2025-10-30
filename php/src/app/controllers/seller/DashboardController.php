<?php

class DashboardController extends Controller
{
    private Store $storeModel;
    private Order $orderModel;
    private Product $productModel;

    public function __construct()
    {
        $this->storeModel = new Store();
        $this->orderModel = new Order();
        $this->productModel = new Product();
    }

    public function index(): void
    {
        $userId = $_SESSION['user_id'] ?? null;

        if (!$userId) {
            $this->redirect('/login');
            return;
        }

        // Get seller's store
        $store = $this->storeModel->findByUserId($userId);

        if (!$store) {
            // No store found, redirect to create store
            $this->redirect('/seller/store/create');
            return;
        }

        // Get order statistics
        $orderStats = $this->orderModel->getStoreOrderStats($store['id']);

        // Sync store balance with total income from received orders
        $totalIncome = $orderStats['received']['total_amount'];
        if ($store['balance'] != $totalIncome) {
            $this->storeModel->update($store['id'], ['balance' => $totalIncome]);
            $store['balance'] = $totalIncome;
        }

        // Get recent orders
        $recentOrders = $this->orderModel->getByStore($store['id']);
        $recentOrders = array_slice($recentOrders, 0, 10);

        // Get products count
        $products = $this->productModel->findByStore($store['id']);
        $totalProducts = count($products);
        $lowStockProducts = array_filter($products, fn($p) => $p['stock'] < 10);

        // Get total products sold
        $totalProductsSold = $this->orderModel->getTotalProductsSold($store['id']);

        $data = [
            'store' => $store,
            'orderStats' => $orderStats,
            'recentOrders' => $recentOrders,
            'totalProducts' => $totalProducts,
            'lowStockProducts' => count($lowStockProducts),
            'totalProductsSold' => $totalProductsSold,
            'user' => $_SESSION
        ];

        $this->view('seller/dashboard', $data);
    }
}
