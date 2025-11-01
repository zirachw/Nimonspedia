<?php
$title = 'Orders - ' . htmlspecialchars($data['store']['name']);
$styles = ['base/typography', 'components/buttons', 'components/card', 'components/empty-state', 'components/pagination', 'components/modal', 'pages/seller-common', 'pages/seller-orders'];
$additionalJS = ['/js/ajax.js', '/js/toast.js', '/js/seller-orders.js'];
require_once __DIR__ . '/../../components/head.php';
require_once __DIR__ . '/../../components/navbar.php';
?>

<main class="main-content">
        <div class="page-header">
            <h1>Order Management</h1>
        </div>

        <!-- Filter and Search Container -->
        <div class="filter-search-container">
            <!-- Filter tabs -->
            <div class="order-filters">
                <a href="/seller/orders" class="filter-tab <?= !isset($data['currentStatus']) ? 'active' : '' ?>">
                    All Orders
                </a>
                <a href="/seller/orders?status=waiting_approval" class="filter-tab <?= ($data['currentStatus'] ?? '') === 'waiting_approval' ? 'active' : '' ?>">
                    Waiting Approval
                </a>
                <a href="/seller/orders?status=approved" class="filter-tab <?= ($data['currentStatus'] ?? '') === 'approved' ? 'active' : '' ?>">
                    Approved
                </a>
                <a href="/seller/orders?status=on_delivery" class="filter-tab <?= ($data['currentStatus'] ?? '') === 'on_delivery' ? 'active' : '' ?>">
                    On Delivery
                </a>
                <a href="/seller/orders?status=received" class="filter-tab <?= ($data['currentStatus'] ?? '') === 'received' ? 'active' : '' ?>">
                    Completed
                </a>
                <a href="/seller/orders?status=rejected" class="filter-tab <?= ($data['currentStatus'] ?? '') === 'rejected' ? 'active' : '' ?>">
                    Rejected
                </a>
            </div>

            <!-- Search filter -->
            <div class="order-search">
                <input
                    type="text"
                    id="order-search-input"
                    placeholder="Search by Order ID or Buyer Name..."
                    value=""
                >
            </div>
        </div>

        <?php if (!empty($data['orders'])): ?>
            <?php
            $currentLimit = $data['limit'] ?? 10;
            $orders = $data['orders'] ?? [];
            $pagination = $data['pagination'];
            $totalOrders = $pagination['total'] ?? count($orders);
            require_once __DIR__ . '/../../components/results-info.php';
            ?>
        <?php endif; ?>

        <?php if (empty($data['orders'])): ?>
            <div class="empty-state">
                <div class="empty-state-icon">📦</div>
                <?php
                $emptyMessages = [
                    'waiting_approval' => 'No orders waiting for approval',
                    'approved' => 'No approved orders yet',
                    'on_delivery' => 'No orders currently on delivery',
                    'received' => 'No completed orders yet',
                    'rejected' => 'No rejected orders'
                ];
                $currentStatus = $data['currentStatus'] ?? null;
                $message = $emptyMessages[$currentStatus] ?? 'No orders found';
                ?>
                <h3><?= $message ?></h3>
                <p>Orders will appear here when customers make purchases</p>
            </div>
        <?php else: ?>
            <div class="orders-table">
                <table>
                    <thead>
                        <tr>
                            <th>Order ID</th>
                            <th>Date</th>
                            <th>Buyer</th>
                            <th>Product List</th>
                            <th>Amount</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        <?php foreach ($data['orders'] as $order): ?>
                            <tr>
                                <td>#<?= $order['id'] ?></td>
                                <td><?= date('d M Y', strtotime($order['created_at'])) ?></td>
                                <td><?= htmlspecialchars($order['buyer_name']) ?></td>
                                <td>
                                    <div class="product-list">
                                        <?php if (!empty($order['items'])): ?>
                                            <?php foreach ($order['items'] as $index => $item): ?>
                                                <?php if ($index < 2): ?>
                                                    <div class="product-item-small">
                                                        <?= htmlspecialchars($item['product_name']) ?> (×<?= $item['quantity'] ?>)
                                                    </div>
                                                <?php endif; ?>
                                            <?php endforeach; ?>
                                            <?php if (count($order['items']) > 2): ?>
                                                <div class="product-more">
                                                    +<?= count($order['items']) - 2 ?> more
                                                </div>
                                            <?php endif; ?>
                                        <?php endif; ?>
                                    </div>
                                </td>
                                <td>Rp <?= number_format($order['total_amount'], 0, ',', '.') ?></td>
                                <td>
                                    <span class="status-badge status-<?= $order['status'] ?>">
                                        <?= ucwords(str_replace('_', ' ', $order['status'])) ?>
                                    </span>
                                </td>
                                <td>
                                    <div class="action-buttons">
                                        <a href="/seller/orders/<?= $order['id'] ?>" class="btn-sm">View</a>
                                        
                                        <?php if ($order['status'] === 'waiting_approval'): ?>
                                            <button class="btn-sm btn-success approve-btn" data-id="<?= $order['id'] ?>">
                                                Approve
                                            </button>
                                            <button class="btn-sm btn-danger reject-btn" data-id="<?= $order['id'] ?>">
                                                Reject
                                            </button>
                                        <?php elseif ($order['status'] === 'approved'): ?>
                                            <button class="btn-sm btn-primary ship-btn" data-id="<?= $order['id'] ?>">
                                                Ship
                                            </button>
                                        <?php endif; ?>
                                    </div>
                                </td>
                            </tr>
                        <?php endforeach; ?>
                    </tbody>
                </table>
            </div>
        <?php endif; ?>

        <!-- Pagination - Only visible when more than 1 page -->
        <?php if (($pagination['totalPages'] ?? 1) > 1): ?>
            <?php require_once __DIR__ . '/../../components/pagination.php'; ?>
        <?php endif; ?>
</main>
<?php require_once __DIR__ . '/../../components/footer.php'; ?>
</body>
</html>
