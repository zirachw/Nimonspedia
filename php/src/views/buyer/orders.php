<?php
$title = 'Daftar Transaksi - Nimonspedia';
$styles = ['pages/orders', 'components/modal', 'components/card'];
$additionalJS = ['/js/toast.js', '/js/orders.js'];
require_once __DIR__ . '/../components/head.php';
require_once __DIR__ . '/../components/navbar.php';
?>

<main class="main-content">
        <h1 class="page-title">Daftar Transaksi</h1>
        <div class="status-tabs">
            <button class="status-tab <?= empty($currentStatus) ? 'active' : '' ?>" data-status="">
                Semua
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

        <div class="results-info">
            <p>Showing <span id="results-count"><?= count($orders) ?></span> of <span id="total-count"><?= $totalOrders ?></span> orders</p>
            <select id="items-per-page">
                <option value="5" <?= ($currentLimit ?? 5) == 5 ? 'selected' : '' ?>>5 per page</option>
                <option value="10" <?= ($currentLimit ?? 5) == 10 ? 'selected' : '' ?>>10 per page</option>
            </select>
        </div>

        <div class="orders-list" id="orders-list">
            <?php if (empty($orders)): ?>
                <div class="empty-state">
                    <div class="empty-icon">📦</div>
                    <h3>Belum ada transaksi</h3>
                    <p>Yuk, mulai belanja sekarang!</p>
                    <a href="/" class="btn btn-primary">Mulai Belanja</a>
                </div>
            <?php else: ?>
                <?php foreach ($orders as $order): ?>
                    <div class="order-card" data-order-id="<?= $order['id'] ?>">
                        <div class="order-header">
                            <div class="order-info">
                                <span class="order-icon">🛒</span>
                                <div class="order-meta">
                                    <span class="order-store"><?= htmlspecialchars($order['store_name']) ?></span>
                                    <span class="order-date"><?= date('d M Y', strtotime($order['created_at'])) ?></span>
                                </div>
                            </div>
                            <div class="order-status-container">
                                <span class="status-badge status-<?= strtolower(str_replace('_', '-', $order['status'])) ?>">
                                    <?= ucwords(str_replace('_', ' ', $order['status'])) ?>
                                </span>
                                <span class="order-id">INV/<?= date('Ymd', strtotime($order['created_at'])) ?>/<?= str_pad($order['id'], 10, '0', STR_PAD_LEFT) ?></span>
                            </div>
                        </div>
                        <div class="order-preview">
                            <span class="order-product-count"><?= $order['item_count'] ?> Produk</span>
                        </div>
                        <div class="order-footer">
                            <div class="order-total">
                                <span class="total-label">Total Harga</span>
                                <span class="total-value">Rp<?= number_format($order['total_amount'], 0, ',', '.') ?></span>
                            </div>
                            <div class="order-actions">
                                <?php if ($order['status'] === 'on_delivery'): ?>
                                    <button class="btn btn-primary confirm-btn" data-order-id="<?= $order['id'] ?>">
                                        Konfirmasi Diterima
                                    </button>
                                <?php endif; ?>
                                <button class="btn btn-link view-detail-btn" data-order-id="<?= $order['id'] ?>">
                                    Lihat Detail Transaksi
                                </button>
                            </div>
                        </div>

                        <?php if ($order['status'] === 'rejected'): ?>
                            <div class="rejection-info">
                                <div class="rejection-icon">⚠️</div>
                                <div class="rejection-details">
                                    <strong>Dana Dikembalikan:</strong> Rp<?= number_format($order['total_amount'], 0, ',', '.') ?>
                                    <br>
                                    <span class="rejection-reason">Pesanan ditolak oleh penjual</span>
                                </div>
                            </div>
                        <?php endif; ?>
                    </div>
                <?php endforeach; ?>
            <?php endif; ?>
        </div>

        <?php if (isset($totalPages) && $totalPages > 1): ?>
        <div class="pagination" id="pagination-container">
            <?php
            $currentPage = $currentPage ?? 1;
            $maxVisible = 5;
            $startPage = max(1, $currentPage - floor($maxVisible / 2));
            $endPage = min($totalPages, $startPage + $maxVisible - 1);

            if ($endPage - $startPage < $maxVisible - 1) {
                $startPage = max(1, $endPage - $maxVisible + 1);
            }
            ?>

            <?php if ($currentPage > 1): ?>
                <button class="pagination-btn" data-page="1" title="First">«</button>
                <button class="pagination-btn" data-page="<?= $currentPage - 1 ?>" title="Previous">‹</button>
            <?php endif; ?>

            <?php for ($i = $startPage; $i <= $endPage; $i++): ?>
                <button class="pagination-btn <?= $i === $currentPage ? 'active' : '' ?>" data-page="<?= $i ?>">
                    <?= $i ?>
                </button>
            <?php endfor; ?>

            <?php if ($currentPage < $totalPages): ?>
                <button class="pagination-btn" data-page="<?= $currentPage + 1 ?>" title="Next">›</button>
                <button class="pagination-btn" data-page="<?= $totalPages ?>" title="Last">»</button>
            <?php endif; ?>
        </div>
        <?php endif; ?>
</main>

<div class="modal" id="order-detail-modal">
    <div class="modal-content modal-large">
        <div class="modal-header">
            <h3>Detail Transaksi</h3>
            <button class="modal-close" id="close-detail-modal">&times;</button>
        </div>
        <div class="modal-body" id="order-detail-content">
            <div class="loading">Memuat detail...</div>
        </div>
    </div>
</div>

<div class="modal" id="confirm-modal">
    <div class="modal-content">
        <div class="modal-header">
            <h3>Konfirmasi Penerimaan</h3>
            <button class="modal-close" id="close-confirm-modal">&times;</button>
        </div>
        <div class="modal-body">
            <p>Apakah Anda yakin telah menerima pesanan ini?</p>
            <p class="modal-note">Dana akan diteruskan ke penjual setelah konfirmasi.</p>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" id="cancel-confirm">Batal</button>
            <button class="btn btn-primary" id="confirm-received">Ya, Sudah Diterima</button>
        </div>
    </div>
</div>

<div class="modal" id="cancel-modal">
    <div class="modal-content">
        <div class="modal-header">
            <h3>Batalkan Pesanan</h3>
            <button class="modal-close" id="close-cancel-modal">&times;</button>
        </div>
        <div class="modal-body">
            <p>Apakah Anda yakin ingin membatalkan pesanan ini?</p>
            <p class="modal-note">Dana akan dikembalikan ke saldo Anda.</p>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" id="cancel-cancel">Batal</button>
            <button class="btn btn-danger" id="confirm-cancel">Ya, Batalkan</button>
        </div>
    </div>
</div>

<?php if (isset($_GET['success']) && $_GET['success'] == '1'): ?>
<script>
    document.addEventListener('DOMContentLoaded', function() {
        showToast('Checkout berhasil! Pesanan Anda sedang menunggu persetujuan penjual.', 'success');
    });
</script>
<?php endif; ?>

<?php require_once __DIR__ . '/../components/footer.php'; ?>
