<?php
$title = 'Transaction List - Nimonspedia';
$styles = ['pages/order', 'pages/orders-buyer', 'components/pagination', 'components/empty-state'];
$additionalJS = ['js/ajax.js', '/js/orders.js'];
require_once __DIR__ . '/../components/head.php';
require_once __DIR__ . '/../components/navbar.php';
?>

<main class="main-content">
        <h1 class="page-title">Transaction List</h1>
        <div class="status-tabs">
            <button class="status-tab <?= empty($currentStatus) ? 'active' : '' ?>" data-status="">
                All Orders
            </button>
            <button class="status-tab <?= $currentStatus === 'waiting_approval' ? 'active' : '' ?>" data-status="waiting_approval">
                Waiting Approval
            </button>
            <button class="status-tab <?= $currentStatus === 'approved' ? 'active' : '' ?>" data-status="approved">
                Approved
            </button>
            <button class="status-tab <?= $currentStatus === 'on_delivery' ? 'active' : '' ?>" data-status="on_delivery">
                On Delivery
            </button>
            <button class="status-tab <?= $currentStatus === 'received' ? 'active' : '' ?>" data-status="received">
                Received
            </button>
            <button class="status-tab <?= $currentStatus === 'rejected' ? 'active' : '' ?>" data-status="rejected">
                Rejected
            </button>
        </div>

        <?php if (!empty($orders)): ?>
        <div class="results-info">
            <p>Showing <span id="results-count"><?= count($orders) ?></span> of <span id="total-count"><?= $totalOrders ?></span> orders</p>
            <label for="items-per-page" class="sr-only">Items per page</label>
            <select id="items-per-page" aria-label="Items per page">
                <option value="5" <?= ($currentLimit ?? 5) == 5 ? 'selected' : '' ?>>5 per page</option>
                <option value="10" <?= ($currentLimit ?? 5) == 10 ? 'selected' : '' ?>>10 per page</option>
            </select>
        </div>
        <?php endif; ?>

        <div class="orders-list" id="orders-list">
            <?php if (empty($orders)): ?>
                <div class="empty-state white-box">
                    <div class="empty-icon">🛍️</div>
                    <?php
                    $emptyMessages = [
                        'waiting_approval' => ['title' => 'No orders waiting approval', 'desc' => 'Check back soon to see your pending orders'],
                        'approved' => ['title' => 'No approved orders', 'desc' => 'Your approved orders will show up here'],
                        'on_delivery' => ['title' => 'No orders in delivery', 'desc' => 'Track your shipments here once they\'re on the way'],
                        'received' => ['title' => 'No completed orders', 'desc' => 'Your order history will appear here'],
                        'rejected' => ['title' => 'No rejected orders', 'desc' => 'Rejected transactions will be listed here']
                    ];
                    $currentStatus = $currentStatus ?? null;
                    $message = $emptyMessages[$currentStatus] ?? ['title' => 'Your order list is empty', 'desc' => 'Discover amazing products and start shopping!'];
                    ?>
                    <h3><?= $message['title'] ?></h3>
                    <p><?= $message['desc'] ?></p>
                    <?php if (empty($currentStatus)): ?>
                        <a href="/" class="btn btn-primary">Browse Products</a>
                    <?php endif; ?>
                </div>
            <?php else: ?>
                <?php foreach ($orders as $order): ?>
                    <div class="order-card white-box" data-order-id="<?= $order['id'] ?>">
                        <div class="order-header">
                            <div class="order-info">
                                <span class="order-icon">🛒</span>
                                <div class="order-meta">
                                    <p class="order-store"><?= $order['store_name'] ?></p>
                                    <p>Order ID: <?= $order['id'] ?></p>
                                </div>
                            </div>
                            <div class="order-status-container">
                                <p class="status-badge status-<?= strtolower(str_replace('_', '-', $order['status'])) ?>">
                                    <?= ucwords(str_replace('_', ' ', $order['status'])) ?>
                                    <p><?= date('d M Y', strtotime($order['created_at'])) ?></p>
                                </p>
                            </div>
                        </div>
                        <div class="order-preview">
                            <p><?= $order['item_count'] ?> Product(s)</p>
                        </div>
                        <div class="order-footer">
                            <div class="order-total">
                                <p class="total-label">Total Price</p>
                                <span class="total-value">Rp<?= number_format($order['total_amount'], 0, ',', '.') ?></span>
                            </div>
                            <button class="btn btn-link view-detail-btn" data-order-id="<?= $order['id'] ?>">
                                View Transaction Details
                            </button>
                        </div>
                    </div>
                <?php endforeach; ?>
            <?php endif; ?>
        </div>

        <?php if (isset($totalPages) && $totalPages > 1): ?>
            <div id="pagination-container">
            <?php
            $pagination = [
                'page' => $currentPage ?? 1,
                'totalPages' => $totalPages
            ];
            require_once __DIR__ . '/../components/pagination.php';
            ?>
            </div>
        <?php endif; ?>
</main>

<?php require_once __DIR__ . '/../components/footer.php'; ?>
