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

        $store = $this->storeModel->findByUserId($userId);

        if (!$store) {
            $this->redirect('/seller/store/create');
            return;
        }

        $orderStats = $this->orderModel->getStoreOrderStats($store['id']);

        $totalIncome = $orderStats['received']['total_amount'];
        if ($store['balance'] != $totalIncome) {
            $this->storeModel->update($store['id'], ['balance' => $totalIncome]);
            $store['balance'] = $totalIncome;
        }

        $recentOrders = $this->orderModel->getByStore($store['id']);
        $recentOrders = array_slice($recentOrders, 0, 10);

        $products = $this->productModel->findByStore($store['id']);
        $totalProducts = count($products);
        $lowStockProducts = array_filter($products, fn($p) => $p['stock'] < 10);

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
