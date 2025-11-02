<?php
$title = 'Checkout - Nimonspedia';
$styles = ['pages/checkout'];
$additionalJS = ['/js/ajax.js', '/js/toast.js', '/js/checkout.js'];
require_once __DIR__ . '/../components/head.php';
require_once __DIR__ . '/../components/navbar.php';
?>

<main class="main-content"
      data-user-id="<?= $user['id'] ?>"
      data-current-balance="<?= $user['balance'] ?>"
      data-grand-total="<?= $grandTotal ?>"
      data-user-fullname="<?= htmlspecialchars($user['full_name'], ENT_QUOTES) ?>"
      data-user-address="<?= htmlspecialchars($user['address'], ENT_QUOTES) ?>">
        <h1 class="page-title">Checkout</h1>
        <div class="checkout-layout">
            <div class="checkout-main">
                <div class="white-box">
                    <div class="section-header">
                        <h6 class="section-title">Shipping Address</h6>
                        <button class="btn-link" id="edit-address-btn">Edit</button>
                    </div>
                    <div class="address-info" id="address-display">
                        <div class="address-name">
                            <p class="address-icon">📍</p>
                            <strong><?= $user['full_name'] ?></strong>
                        </div>
                        <p class="address-text"><?= $user['address'] ?></p>
                    </div>
                    <div class="address-edit-form" id="address-edit-form" style="display: none;">
                        <div class="form-group">
                            <label for="edit-full-name">Full Name</label>
                            <input type="text" id="edit-full-name" class="form-input" value="<?= $user['full_name'] ?>">
                        </div>
                        <div class="form-group">
                            <label for="edit-address">Address</label>
                            <textarea id="edit-address" class="form-input" rows="3"><?= $user['address'] ?></textarea>
                        </div>
                        <div class="form-actions">
                            <button class="btn btn-secondary" id="cancel-edit-btn">Cancel</button>
                            <button class="btn btn-primary" id="save-address-btn">Save</button>
                        </div>
                    </div>
                </div>
                <?php foreach ($cartItemsGrouped as $storeGroup): ?>
                    <div class="checkout-section store-section white-box">
                        <h6 class="store-name"><?= $storeGroup['store_name'] ?></h6>
                        <?php foreach ($storeGroup['items'] as $item): ?>
                            <div class="checkout-item" data-cart-id="<?= $item['id'] ?>" data-product-id="<?= $item['product_id'] ?>">
                                <div class="item-image">
                                    <img src="<?= $item['image_path'] ?? '/images/placeholder.png' ?>"
                                         alt="<?= $item['name'] ?>">
                                </div>
                                <div class="item-details">
                                    <p class="item-name"><?= $item['name'] ?></p>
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
            </div>
            <div class="checkout-sidebar sticky-wrapper white-box">
                <h6 class="summary-title">Ringkasan Pembayaran</h6>
                <?php
                $totalItems = 0;
                foreach ($cartItemsGrouped as $group) {
                    $totalItems += count($group['items']);
                }
                $isEmpty = empty($cartItemsGrouped);
                ?>
                <div class="balance-section">
                    <div class="balance-row">
                        <span class="balance-label">Saldo Saat Ini:</span>
                        <span class="balance-value" id="current-balance">Rp<?= number_format($user['balance'], 0, ',', '.') ?></span>
                    </div>
                    <div class="balance-row">
                        <span class="balance-label">Total Harga<?= !$isEmpty ? " ($totalItems Barang)" : '' ?>:</span>
                        <span class="balance-value"><?= !$isEmpty ? 'Rp' . number_format($grandTotal, 0, ',', '.') : '-' ?></span>
                    </div>
                    <?php if (!$isEmpty): ?>
                        <?php if ($user['balance'] >= $grandTotal): ?>
                            <div class="balance-success-box">
                                <div class="balance-success-content">
                                    <span class="success-icon">✓</span>
                                    <div class="success-text">
                                        <span>Saldo Setelah Checkout:</span>
                                        <strong class="balance-after-amount">Rp<?= number_format($user['balance'] - $grandTotal, 0, ',', '.') ?></strong>
                                    </div>
                                </div>
                            </div>
                        <?php else: ?>
                            <div class="balance-warning-box">
                                <div class="balance-warning-content">
                                    <span class="warning-icon">⚠️</span>
                                    <div class="warning-text">
                                        <strong>Saldo tidak mencukupi!</strong>
                                        <a href="#" class="topup-link" onclick="openTopupModal(); return false;">Top-up Balance</a>
                                    </div>
                                </div>
                            </div>
                        <?php endif; ?>
                    <?php endif; ?>
                </div>

                <div class="total-section">
                    <div class="total-row">
                        <span class="total-label">Total Tagihan</span>
                        <span class="total-value"><?= !$isEmpty ? 'Rp' . number_format($grandTotal, 0, ',', '.') : '-' ?></span>
                    </div>
                </div>

                <button
                    class="btn btn-primary btn-block"
                    id="checkout-btn"
                    <?= $isEmpty || $user['balance'] < $grandTotal ? 'disabled' : '' ?>
                >
                    Bayar Sekarang
                </button>
            </div>
        </div>
</main>

<div class="modal" id="checkout-modal">
    <div class="modal-content">
        <div class="modal-header">
            <h3>Confirm Checkout</h3>
        </div>
        <div class="modal-body">
            <p class="modal-description">Are you sure you want to proceed with checkout?</p>
            <div class="checkout-summary">
                <div class="summary-row">
                    <span class="summary-label">Total Amount:</span>
                    <strong class="summary-value">Rp<?= number_format($grandTotal, 0, ',', '.') ?></strong>
                </div>
                <div class="summary-row">
                    <span class="summary-label">Your Balance:</span>
                    <strong class="summary-value">Rp<?= number_format($user['balance'], 0, ',', '.') ?></strong>
                </div>
                <div class="summary-divider"></div>
                <div class="summary-row summary-total">
                    <span class="summary-label">Balance After Checkout:</span>
                    <strong class="summary-value">Rp<?= number_format($user['balance'] - $grandTotal, 0, ',', '.') ?></strong>
                </div>
            </div>
        </div>
        <div class="modal-footer" style="border-top: none; padding-top: 0;">
            <button class="btn btn-secondary" id="cancel-checkout">Cancel</button>
            <button class="btn btn-primary" id="confirm-checkout">Yes, Continue</button>
        </div>
    </div>
</div>

<?php require_once __DIR__ . '/../components/footer.php'; ?>
