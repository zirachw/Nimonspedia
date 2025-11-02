<?php
$title = 'Seller Dashboard - ' . $data['store']['name'];
$styles = ['pages/store-detail', 'pages/dashboard', 'pages/orders-seller'];
$additionalJS = ['/js/toast.js'];
require_once __DIR__ . '/../components/head.php';
require_once __DIR__ . '/../components/navbar.php';
?>

<main class="main-content">
        <h1 class="page-title">Dashboard</h1>

        <div class="store-card white-box">
            <img
                src="<?= $store['logo'] ?? '/assets/logo-placeholder.png' ?>"
                alt="<?= $store['name'] ?>"
                class="store-logo"
                onerror="this.onerror=null; this.src='/assets/logo-placeholder.png';"
            >
            <div class="store-info">
                <h2><?= $store['name'] ?></h2>
            </div>
        </div>

        <div class="store-description">
            <h2>Store Description</h2>
            <div class="description">
                <?php if (!empty($store['description'])): ?>
                    <?= $store['description'] ?>
                <?php else: ?>
                    <p class="no-description">No description available yet.</p>
                <?php endif; ?>
            </div>
        </div>

        <div class="statistics-section">
            <h2 class="page-title">Shop Performance</h2>
            <div class="white-box">
                <div class="performance-grid">
                    <div class="performance-item">
                        <div class="performance-icon">💵</div>
                        <div class="performance-details">
                            <p class="performance-label">Total Income</p>
                            <p class="performance-value">Rp <?= number_format($data['orderStats']['received']['total_amount'], 0, ',', '.') ?></p>
                        </div>
                    </div>
                    <div class="performance-item">
                        <div class="performance-icon">✅</div>
                        <div class="performance-details">
                            <p class="performance-label">Total Products Sold</p>
                            <p class="performance-value success-text"><?= $data['totalProductsSold'] ?></p>
                        </div>
                    </div>
                    <div class="performance-item">
                        <div class="performance-icon">📦</div>
                        <div class="performance-details">
                            <p class="performance-label">Total Products</p>
                            <p class="performance-value"><?= $data['totalProducts'] ?></p>
                        </div>
                    </div>
                    <div class="performance-item">
                        <div class="performance-icon">⚠️</div>
                        <div class="performance-details">
                            <p class="performance-label">Low Stock Products</p>
                            <p class="performance-value warning-text"><?= $data['lowStockProducts'] ?></p>
                        </div>
                    </div>
                </div>
            </div>


            <div class="orders-summary">
                <h2 class="page-title">Orders Summary</h2>
                <div class="stats-grid">
                    <div class="stat-card pending">
                        <div class="stat-icon">⏳</div>
                        <div class="stat-info">
                            <p class="stat-number"><?= $data['orderStats']['waiting_approval']['count'] ?></p>
                            <p>Waiting Approval</p>
                        </div>
                    </div>

                    <div class="stat-card success">
                        <div class="stat-icon">✅</div>
                        <div class="stat-info">
                            <p class="stat-number"><?= $data['orderStats']['approved']['count'] ?></p>
                            <p>Approved Orders</p>
                        </div>
                    </div>

                    <div class="stat-card info">
                        <div class="stat-icon">🚚</div>
                        <div class="stat-info">
                            <p class="stat-number"><?= $data['orderStats']['on_delivery']['count'] ?></p>
                            <p>On Delivery</p>
                        </div>
                    </div>

                    <div class="stat-card completed">
                        <div class="stat-icon">🎉</div>
                        <div class="stat-info">
                            <p class="stat-number"><?= $data['orderStats']['received']['count'] ?></p>
                            <p>Completed</p>
                        </div>
                    </div>

                    <div class="stat-card rejected">
                        <div class="stat-icon">❌</div>
                        <div class="stat-info">
                            <p class="stat-number"><?= $data['orderStats']['rejected']['count'] ?></p>
                            <p>Rejected</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>


        <div class="quick-actions">
            <h2 class="page-title">Quick Actions</h2>
            <div class="action-buttons-grid">
                <a href="/seller/products" class="action-btn action-btn-primary">
                    <div class="action-btn-icon">📦</div>
                    <div class="action-btn-content">
                        <p class="action-btn-title">Products</p>
                        <p>Manage your product inventory</p>
                    </div>
                </a>
                <a href="/seller/orders" class="action-btn action-btn-info">
                    <div class="action-btn-icon">📋</div>
                    <div class="action-btn-content">
                        <p class="action-btn-title">Orders</p>
                        <p>View and manage orders</p>
                    </div>
                </a>
                <a href="/seller/products/create" class="action-btn action-btn-success">
                    <div class="action-btn-icon">➕</div>
                    <div class="action-btn-content">
                        <p class="action-btn-title">Add Product</p>
                        <p>Add a new product to your store</p>
                    </div>
                </a>
                <a href="/seller/dashboard/export" class="action-btn action-btn-warning">
                    <div class="action-btn-icon">📊</div>
                    <div class="action-btn-content">
                        <p class="action-btn-title">Export to Excel</p>
                        <p>Download store performance data</p>
                    </div>
                </a>
            </div>
        </div>

        
        <div class="recent-orders">
            <div class="section-header">
                <h2 class="page-title">Recent Orders</h2>
                <a href="/seller/orders" class="btn-link">View All →</a>
            </div>

            <?php if (empty($data['recentOrders'])): ?>
                <div class="empty-state">
                    <p>No orders yet</p>
                </div>
            <?php else: ?>
                <div class="orders-table white-box">
                    <table>
                        <thead>
                            <tr>
                                <th>Order ID</th>
                                <th>Customer</th>
                                <th>Amount</th>
                                <th>Status</th>
                                <th>Date</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            <?php $limit = 3; ?>
                            <?php $count = 0; ?>
                            <?php foreach ($data['recentOrders'] as $order): ?>
                                <?php if ($count >= $limit) break; ?>
                                <tr>
                                    <td>#<?= $order['id'] ?></td>
                                    <td><?= $order['buyer_name'] ?></td>
                                    <td>Rp <?= number_format($order['total_amount'], 0, ',', '.') ?></td>
                                    <td>
                                        <span class="status-badge status-<?= strtolower(str_replace('_', '-', $order['status'])) ?>">
                                            <?= ucwords(str_replace('_', ' ', $order['status'])) ?>
                                        </span>
                                    </td>
                                    <td><?= date('d M Y', strtotime($order['created_at'])) ?></td>
                                    <td>
                                        <a href="/seller/orders/<?= $order['id'] ?>" class="btn-sm">View</a>
                                    </td>
                                </tr>
                                <?php $count++; ?>
                            <?php endforeach; ?>
                        </tbody>
                    </table>
                </div>
            <?php endif; ?>
        </div>
</main>
</body>

<?php require_once __DIR__ . '/../components/footer.php'; ?>

</html>