<?php
$title = 'Daftar Transaksi - Nimonspedia';
$styles = ['pages/order', 'pages/orders-buyer', 'components/pagination', 'components/empty-state'];
$additionalJS = ['js/ajax.js', '/js/orders.js'];
require_once __DIR__ . '/../components/head.php';
require_once __DIR__ . '/../components/navbar.php';
?>

<main class="main-content">
        <h1 class="page-title">Daftar Transaksi</h1>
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
            <select id="items-per-page">
                <option value="5" <?= ($currentLimit ?? 5) == 5 ? 'selected' : '' ?>>5 per page</option>
                <option value="10" <?= ($currentLimit ?? 5) == 10 ? 'selected' : '' ?>>10 per page</option>
            </select>
        </div>
        <?php endif; ?>

        <div class="orders-list" id="orders-list">
            <?php if (empty($orders)): ?>
                <div class="empty-state white-box">
                    <div class="empty-icon">📦</div>
                    <h3>Belum ada transaksi</h3>
                    <p>Yuk, mulai belanja sekarang!</p>
                    <a href="/" class="btn btn-primary">Mulai Belanja</a>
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
                            <p><?= $order['item_count'] ?> Produk</p>
                        </div>
                        <div class="order-footer">
                            <div class="order-total">
                                <p class="total-label">Total Harga</p>
                                <span class="total-value">Rp<?= number_format($order['total_amount'], 0, ',', '.') ?></span>
                            </div>
                            <button class="btn btn-link view-detail-btn" data-order-id="<?= $order['id'] ?>">
                                Lihat Detail Transaksi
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
