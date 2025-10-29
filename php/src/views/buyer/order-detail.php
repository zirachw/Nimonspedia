<?php
$title = 'Detail Transaksi - Nimonspedia';
$styles = ['layouts/container', 'pages/orders', 'components/modal'];
$additionalJS = ['/js/toast.js', '/js/orders.js'];
require_once __DIR__ . '/../components/head.php';
require_once __DIR__ . '/../components/navbar.php';
?>

<main class="main-content">
    <div class="container">
        <div class="breadcrumb">
            <a href="/orders">Daftar Transaksi</a> &gt;
            <span>Detail Transaksi</span>
        </div>
        <div class="order-detail-page">
            <div class="detail-section">
                <div class="section-header-row">
                    <h2 class="section-title">Detail Transaksi</h2>
                    <span class="status-badge status-<?= strtolower(str_replace('_', '-', $order['status'])) ?>">
                        <?= ucwords(str_replace('_', ' ', $order['status'])) ?>
                    </span>
                </div>
                <div class="order-detail-info">
                    <div class="info-row">
                        <span class="info-label">No. Invoice:</span>
                        <span class="info-value">INV/<?= date('Ymd', strtotime($order['created_at'])) ?>/<?= str_pad($order['id'], 10, '0', STR_PAD_LEFT) ?></span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Tanggal Pembelian:</span>
                        <span class="info-value"><?= date('d M Y H:i', strtotime($order['created_at'])) ?></span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Toko:</span>
                        <span class="info-value"><?= htmlspecialchars($order['store_name']) ?></span>
                    </div>
                </div>
            </div>
            <div class="detail-section">
                <h3 class="section-subtitle">Alamat Pengiriman</h3>
                <div class="address-box">
                    <strong><?= htmlspecialchars($order['buyer_name']) ?></strong>
                    <p><?= htmlspecialchars($order['buyer_address']) ?></p>
                </div>
            </div>
            <div class="detail-section">
                <h3 class="section-subtitle">Daftar Produk</h3>
                <div class="order-items-detail">
                    <?php foreach ($orderItems as $item): ?>
                        <div class="item-detail-row">
                            <div class="item-detail-image">
                                <img src="<?= htmlspecialchars($item['product_image'] ?? '/images/placeholder.png') ?>"
                                     alt="<?= htmlspecialchars($item['product_name']) ?>">
                            </div>
                            <div class="item-detail-info">
                                <h4 class="item-detail-name"><?= htmlspecialchars($item['product_name']) ?></h4>
                                <p class="item-detail-quantity">Jumlah: <?= $item['quantity'] ?> x Rp<?= number_format($item['price'], 0, ',', '.') ?></p>
                            </div>
                            <div class="item-detail-price">
                                <span class="item-subtotal">Rp<?= number_format($item['subtotal'], 0, ',', '.') ?></span>
                            </div>
                        </div>
                    <?php endforeach; ?>
                </div>
            </div>
            <div class="detail-section">
                <h3 class="section-subtitle">Ringkasan Pembayaran</h3>
                <div class="payment-summary-detail">
                    <div class="summary-row">
                        <span>Total Harga Produk:</span>
                        <span>Rp<?= number_format($order['total_amount'], 0, ',', '.') ?></span>
                    </div>
                    <div class="summary-row">
                        <span>Total Ongkos Kirim:</span>
                        <span>Rp0</span>
                    </div>
                    <hr class="summary-divider">
                    <div class="summary-row summary-total">
                        <strong>Total Pembayaran:</strong>
                        <strong class="total-amount">Rp<?= number_format($order['total_amount'], 0, ',', '.') ?></strong>
                    </div>
                </div>
            </div>
            <?php if ($order['status'] === 'on_delivery'): ?>
                <div class="detail-section delivery-info">
                    <div class="delivery-icon">🚚</div>
                    <div>
                        <h3 class="section-subtitle">Pesanan Sedang Dikirim</h3>
                        <p>Estimasi pengiriman: 2-3 hari kerja</p>
                    </div>
                </div>
            <?php endif; ?>
            <?php if ($order['status'] === 'rejected'): ?>
                <div class="detail-section rejection-detail">
                    <h3 class="section-subtitle">Informasi Penolakan</h3>
                    <div class="rejection-box">
                        <div class="rejection-amount">
                            <span class="rejection-label">Dana Dikembalikan:</span>
                            <span class="rejection-value">Rp<?= number_format($order['total_amount'], 0, ',', '.') ?></span>
                        </div>
                        <p class="rejection-reason">
                            <strong>Alasan:</strong> Pesanan ditolak oleh penjual. Dana telah dikembalikan ke saldo Anda.
                        </p>
                    </div>
                </div>
            <?php endif; ?>
            <div class="detail-actions">
                <?php if ($order['status'] === 'on_delivery'): ?>
                    <button class="btn btn-primary btn-large confirm-btn" data-order-id="<?= $order['id'] ?>">
                        Konfirmasi Diterima
                    </button>
                <?php elseif (in_array($order['status'], ['waiting_approval', 'approved'])): ?>
                    <button class="btn btn-danger btn-large cancel-btn" data-order-id="<?= $order['id'] ?>">
                        Batalkan Pesanan
                    </button>
                <?php endif; ?>
                <a href="/orders" class="btn btn-secondary btn-large">Kembali ke Daftar Transaksi</a>
            </div>
        </div>
    </div>
</main>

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

<?php require_once __DIR__ . '/../components/footer.php'; ?>
