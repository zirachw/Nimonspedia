<?php
$title = 'Checkout - Nimonspedia';
$styles = ['layouts/container', 'pages/checkout'];
$additionalJS = ['/js/toast.js', '/js/checkout.js'];
require_once __DIR__ . '/../components/head.php';
require_once __DIR__ . '/../components/navbar.php';
?>

<main class="main-content">
    <div class="container">
        <h1 class="page-title">Checkout</h1>
        <div class="checkout-layout">
            <div class="checkout-main">
                <div class="checkout-section">
                    <div class="section-header">
                        <h2 class="section-title">ALAMAT PENGIRIMAN</h2>
                        <button class="btn-link" id="edit-address-btn">Ganti</button>
                    </div>
                    <div class="address-info" id="address-display">
                        <div class="address-name">
                            <span class="address-icon">📍</span>
                            <strong><?= htmlspecialchars($user['full_name']) ?></strong>
                        </div>
                        <p class="address-text"><?= htmlspecialchars($user['address']) ?></p>
                    </div>
                    <div class="address-edit-form" id="address-edit-form" style="display: none;">
                        <div class="form-group">
                            <label for="edit-full-name">Nama Lengkap</label>
                            <input type="text" id="edit-full-name" class="form-input" value="<?= htmlspecialchars($user['full_name']) ?>">
                        </div>
                        <div class="form-group">
                            <label for="edit-address">Alamat Lengkap</label>
                            <textarea id="edit-address" class="form-input" rows="3"><?= htmlspecialchars($user['address']) ?></textarea>
                        </div>
                        <div class="form-actions">
                            <button class="btn btn-secondary" id="cancel-edit-btn">Batal</button>
                            <button class="btn btn-primary" id="save-address-btn">Simpan</button>
                        </div>
                    </div>
                </div>
                <?php foreach ($cartItemsGrouped as $storeGroup): ?>
                    <div class="checkout-section store-section">
                        <div class="store-header">
                            <h3 class="store-name"><?= htmlspecialchars($storeGroup['store_name']) ?></h3>
                        </div>
                        <?php foreach ($storeGroup['items'] as $item): ?>
                            <div class="checkout-item" data-product-id="<?= $item['product_id'] ?>">
                                <div class="item-image">
                                    <img src="<?= htmlspecialchars($item['image_path'] ?? '/images/placeholder.png') ?>"
                                         alt="<?= htmlspecialchars($item['name']) ?>">
                                </div>
                                <div class="item-details">
                                    <h4 class="item-name"><?= htmlspecialchars($item['name']) ?></h4>
                                    <p class="item-quantity">Jumlah: <?= $item['quantity'] ?></p>
                                </div>
                                <div class="item-pricing">
                                    <p class="item-price">Rp<?= number_format($item['price'], 0, ',', '.') ?></p>
                                    <p class="item-subtotal">Rp<?= number_format($item['price'] * $item['quantity'], 0, ',', '.') ?></p>
                                </div>
                            </div>
                        <?php endforeach; ?>
                        <div class="store-total">
                            <span class="store-total-label">Total per toko:</span>
                            <span class="store-total-value">Rp<?= number_format($storeGroup['subtotal'], 0, ',', '.') ?></span>
                        </div>
                    </div>
                <?php endforeach; ?>
                <div class="checkout-section">
                    <div class="note-info">
                        📝 Kasih Catatan
                    </div>
                </div>
            </div>
            <div class="checkout-sidebar">
                <div class="payment-summary">
                    <h2 class="summary-title">Ringkasan Pembayaran</h2>
                    <div class="balance-section">
                        <div class="balance-row">
                            <span class="balance-label">Saldo Saat Ini:</span>
                            <span class="balance-value" id="current-balance">Rp<?= number_format($user['balance'], 0, ',', '.') ?></span>
                        </div>
                        <div class="balance-row">
                            <span class="balance-label">Total Tagihan:</span>
                            <span class="balance-value total-amount">Rp<?= number_format($grandTotal, 0, ',', '.') ?></span>
                        </div>
                        <hr class="balance-divider">
                        <div class="balance-row balance-after">
                            <span class="balance-label">Saldo Setelah Checkout:</span>
                            <span class="balance-value" id="balance-after">
                                Rp<?= number_format($user['balance'] - $grandTotal, 0, ',', '.') ?>
                            </span>
                        </div>
                        <?php if ($user['balance'] < $grandTotal): ?>
                            <div class="balance-warning">
                                ⚠️ Saldo tidak mencukupi!
                                <a href="#" class="topup-link" onclick="openTopupModal(); return false;">Top-up Balance</a>
                            </div>
                        <?php endif; ?>
                    </div>
                    <hr class="summary-divider">
                    <div class="order-summary">
                        <?php
                        $totalItems = 0;
                        foreach ($cartItemsGrouped as $group) {
                            $totalItems += count($group['items']);
                        }
                        ?>
                        <div class="summary-row">
                            <span class="summary-label">Total Harga (<?= $totalItems ?> Barang):</span>
                            <span class="summary-value">Rp<?= number_format($grandTotal, 0, ',', '.') ?></span>
                        </div>
                        <div class="summary-row">
                            <span class="summary-label">Total Ongkos Kirim:</span>
                            <span class="summary-value">Rp0</span>
                        </div>
                        <hr class="summary-divider">
                        <div class="summary-row summary-total">
                            <span class="summary-label">Total Tagihan:</span>
                            <span class="summary-value total-amount">Rp<?= number_format($grandTotal, 0, ',', '.') ?></span>
                        </div>
                    </div>
                    <button
                        class="btn btn-primary btn-checkout"
                        id="checkout-btn"
                        <?= $user['balance'] < $grandTotal ? 'disabled' : '' ?>
                    >
                        Bayar Sekarang
                    </button>

                    <p class="checkout-note">
                        Dengan melanjutkan pembayaran, kamu menyetujui S&K Asuransi Pengiriman & Proteksi.
                    </p>
                </div>
            </div>
        </div>
    </div>
</main>

<div class="modal" id="checkout-modal">
    <div class="modal-content">
        <div class="modal-header">
            <h3>Konfirmasi Checkout</h3>
            <button class="modal-close" id="close-modal">&times;</button>
        </div>
        <div class="modal-body">
            <p>Apakah Anda yakin ingin melanjutkan checkout?</p>
            <div class="modal-summary">
                <div class="modal-summary-row">
                    <span>Total Tagihan:</span>
                    <strong>Rp<?= number_format($grandTotal, 0, ',', '.') ?></strong>
                </div>
                <div class="modal-summary-row">
                    <span>Saldo Anda:</span>
                    <strong>Rp<?= number_format($user['balance'], 0, ',', '.') ?></strong>
                </div>
                <div class="modal-summary-row highlight">
                    <span>Saldo Setelah Checkout:</span>
                    <strong>Rp<?= number_format($user['balance'] - $grandTotal, 0, ',', '.') ?></strong>
                </div>
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" id="cancel-checkout">Batal</button>
            <button class="btn btn-primary" id="confirm-checkout">Ya, Lanjutkan</button>
        </div>
    </div>
</div>

<script>
    const checkoutData = {
        userId: <?= $user['id'] ?>,
        currentBalance: <?= $user['balance'] ?>,
        grandTotal: <?= $grandTotal ?>,
        userFullName: <?= json_encode($user['full_name']) ?>,
        userAddress: <?= json_encode($user['address']) ?>
    };
</script>

<?php require_once __DIR__ . '/../components/footer.php'; ?>
