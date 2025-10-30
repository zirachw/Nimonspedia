<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Seller Dashboard - <?= htmlspecialchars($data['store']['name']) ?></title>
    <link rel="stylesheet" href="/css/base/reset.css">
    <link rel="stylesheet" href="/css/base/variables.css">
    <link rel="stylesheet" href="/css/base/typography.css">
    <link rel="stylesheet" href="/css/components/navbar.css">
    <link rel="stylesheet" href="/css/layouts/container.css">
    <link rel="stylesheet" href="/css/pages/seller-common.css">
    <link rel="stylesheet" href="/css/pages/seller-dashboard.css">
</head>
<body>
    <?php include __DIR__ . '/../components/navbar.php'; ?>

    <div class="container">
        <div class="dashboard-header">
            <h1>Dashboard</h1>
        </div>

        <!-- Store Profile Card -->
        <div class="store-profile-card">
            <div class="store-header">
                <?php if (!empty($data['store']['logo'])): ?>
                    <img
                        src="<?= htmlspecialchars($data['store']['logo']) ?>"
                        alt="<?= htmlspecialchars($data['store']['name']) ?>"
                        class="store-logo"
                    >
                <?php else: ?>
                    <div class="store-logo-placeholder">
                        <?= strtoupper(substr($data['store']['name'], 0, 1)) ?>
                    </div>
                <?php endif; ?>
            </div>
            <div class="store-info">
                <h1><?= htmlspecialchars($data['store']['name']) ?></h1>
                <?php if (!empty($data['store']['description'])): ?>
                    <div class="store-description">
                        <?= nl2br(htmlspecialchars($data['store']['description'])) ?>
                    </div>
                <?php endif; ?>
                <div class="store-balance">
                    <span class="balance-label">Store Balance:</span>
                    <span class="balance-amount">Rp <?= number_format($data['store']['balance'], 0, ',', '.') ?></span>
                </div>
            </div>
        </div>

        <!-- Statistics Section -->
        <div class="statistics-section">
            <!-- Shop Performance Card -->
            <div class="performance-header">
                <h2>🏪 Shop Performance</h2>
                </div>
            <div class="performance-card">
                <div class="performance-grid">
                    <div class="performance-item">
                        <div class="performance-icon">💵</div>
                        <div class="performance-details">
                            <p class="performance-label">Total Income</p>
                            <h3 class="performance-value">Rp <?= number_format($data['orderStats']['received']['total_amount'], 0, ',', '.') ?></h3>
                        </div>
                    </div>
                    <div class="performance-item">
                        <div class="performance-icon">📦</div>
                        <div class="performance-details">
                            <p class="performance-label">Total Products</p>
                            <h3 class="performance-value"><?= $data['totalProducts'] ?></h3>
                        </div>
                    </div>
                    <div class="performance-item">
                        <div class="performance-icon">⚠️</div>
                        <div class="performance-details">
                            <p class="performance-label">Low Stock Products</p>
                            <h3 class="performance-value warning-text"><?= $data['lowStockProducts'] ?></h3>
                        </div>
                    </div>
                    <div class="performance-item">
                        <div class="performance-icon">✅</div>
                        <div class="performance-details">
                            <p class="performance-label">Products Sold</p>
                            <h3 class="performance-value success-text"><?= $data['totalProductsSold'] ?></h3>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Orders Summary -->
            <div class="orders-summary">
                <h2>📊 Orders Summary</h2>
                <div class="stats-grid">
                    <div class="stat-card pending">
                        <div class="stat-icon">⏳</div>
                        <div class="stat-info">
                            <h3><?= $data['orderStats']['waiting_approval']['count'] ?></h3>
                            <p>Waiting Approval</p>
                        </div>
                    </div>

                    <div class="stat-card success">
                        <div class="stat-icon">✅</div>
                        <div class="stat-info">
                            <h3><?= $data['orderStats']['approved']['count'] ?></h3>
                            <p>Approved Orders</p>
                        </div>
                    </div>

                    <div class="stat-card info">
                        <div class="stat-icon">🚚</div>
                        <div class="stat-info">
                            <h3><?= $data['orderStats']['on_delivery']['count'] ?></h3>
                            <p>On Delivery</p>
                        </div>
                    </div>

                    <div class="stat-card completed">
                        <div class="stat-icon">🎉</div>
                        <div class="stat-info">
                            <h3><?= $data['orderStats']['received']['count'] ?></h3>
                            <p>Completed</p>
                        </div>
                    </div>

                    <div class="stat-card rejected">
                        <div class="stat-icon">❌</div>
                        <div class="stat-info">
                            <h3><?= $data['orderStats']['rejected']['count'] ?></h3>
                            <p>Rejected</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- Quick Action Buttons -->
        <div class="quick-actions">
            <h2>Quick Actions</h2>
            <div class="action-buttons-grid">
                <a href="/seller/products" class="action-btn action-btn-primary">
                    <div class="action-btn-icon">📦</div>
                    <div class="action-btn-content">
                        <h3>Kelola Produk</h3>
                        <p>Manage your product inventory</p>
                    </div>
                </a>
                <a href="/seller/orders" class="action-btn action-btn-info">
                    <div class="action-btn-icon">📋</div>
                    <div class="action-btn-content">
                        <h3>Lihat Orders</h3>
                        <p>View and manage orders</p>
                    </div>
                </a>
                <a href="/seller/products/create" class="action-btn action-btn-success">
                    <div class="action-btn-icon">➕</div>
                    <div class="action-btn-content">
                        <h3>Tambah Produk Baru</h3>
                        <p>Add a new product to your store</p>
                    </div>
                </a>
            </div>
        </div>

        <!-- Recent Orders -->
        <div class="recent-orders">
            <div class="section-header">
                <h2>Recent Orders</h2>
                <a href="/seller/orders" class="btn-link">View All →</a>
            </div>

            <?php if (empty($data['recentOrders'])): ?>
                <div class="empty-state">
                    <p>No orders yet</p>
                </div>
            <?php else: ?>
                <div class="orders-table">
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
                                    <td><?= htmlspecialchars($order['buyer_name']) ?></td>
                                    <td>Rp <?= number_format($order['total_amount'], 0, ',', '.') ?></td>
                                    <td>
                                        <span class="status-badge status-<?= $order['status'] ?>">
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
    </div>

    <script src="/js/toast.js"></script>
</body>
</html>
