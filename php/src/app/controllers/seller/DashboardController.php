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

    public function export(): void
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
        $totalProductsSold = $this->orderModel->getTotalProductsSold($store['id']);

        $orders = $this->orderModel->getByStore($store['id']);
        foreach ($orders as &$order) {
            $order['items'] = $this->orderModel->getOrderItems($order['id']);
        }

        $sheet1Data = $this->buildPerformanceSheet($store, $orderStats, $totalProductsSold);
        $sheet2Data = $this->buildOrderDetailsSheet($orders);

        $filename = preg_replace('/[^a-zA-Z0-9_-]/', '_', $store['name']) . '_export_' . date('Y-m-d') . '.xlsx';

        $exporter = new ExcelExporter();
        $exporter->addSheet('Store Performance', $sheet1Data);
        $exporter->addSheet('Order Details', $sheet2Data);
        $exporter->generate();
        $exporter->download($filename);

        exit;
    }

    private function buildPerformanceSheet(array $store, array $orderStats, int $totalProductsSold): array
    {
        $data = [];

        $data[] = ['STORE PERFORMANCE SUMMARY', '', ''];
        $data[] = ['', '', ''];
        $data[] = ['Store Name', $store['name'], ''];
        $data[] = ['Current Balance', 'Rp ' . number_format($store['balance'], 2, '.', ','), ''];
        $data[] = ['Total Products Sold', $totalProductsSold, ''];
        $data[] = ['', '', ''];

        $data[] = ['ORDER SUMMARY', '', ''];
        $data[] = ['Status', 'Count', 'Total Amount'];

        $totalOrders = 0;
        $totalRevenue = 0;

        foreach ($orderStats as $status => $stats) {
            $data[] = [
                ucwords(str_replace('_', ' ', $status)),
                $stats['count'],
                $stats['total_amount']
            ];
            $totalOrders += $stats['count'];
            $totalRevenue += $stats['total_amount'];
        }

        $data[] = ['', '', ''];
        $data[] = ['Total Orders', $totalOrders, ''];
        $data[] = ['Total Revenue', $totalRevenue, ''];

        if ($totalOrders > 0) {
            $data[] = ['Average Order Value', round($totalRevenue / $totalOrders, 2), ''];
        }

        return $data;
    }

    private function buildOrderDetailsSheet(array $orders): array
    {
        $data = [];

        $data[] = [
            'Order ID',
            'Date Created',
            'Buyer Name',
            'Status',
            'Product Name',
            'Quantity',
            'Price per Item',
            'Subtotal',
            'Order Total',
            'Created At',
            'Updated At'
        ];

        foreach ($orders as $order) {
            $items = $order['items'] ?? [];

            if (empty($items)) {
                $data[] = [
                    $order['id'],
                    date('Y-m-d H:i:s', strtotime($order['created_at'])),
                    $order['buyer_name'],
                    ucwords(str_replace('_', ' ', $order['status'])),
                    'No items',
                    0,
                    0,
                    0,
                    $order['total_amount'],
                    $order['created_at'],
                    $order['updated_at'] ?? ''
                ];
                continue;
            }

            $isFirstItem = true;
            foreach ($items as $item) {
                $subtotal = $item['quantity'] * $item['price'];

                $data[] = [
                    $isFirstItem ? $order['id'] : '',
                    $isFirstItem ? date('Y-m-d H:i:s', strtotime($order['created_at'])) : '',
                    $isFirstItem ? $order['buyer_name'] : '',
                    $isFirstItem ? ucwords(str_replace('_', ' ', $order['status'])) : '',
                    $item['product_name'],
                    $item['quantity'],
                    $item['price'],
                    $subtotal,
                    $isFirstItem ? $order['total_amount'] : '',
                    $isFirstItem ? $order['created_at'] : '',
                    $isFirstItem ? ($order['updated_at'] ?? '') : ''
                ];

                $isFirstItem = false;
            }
        }

        return $data;
    }
}
