<?php
$title = 'Keranjang - Nimonspedia';
$styles = ['pages/cart', 'components/modal'];
$additionalJS = ['/js/cart.js', '/js/toast.js'];
require_once __DIR__ . '/../components/head.php';
require_once __DIR__ . '/../components/navbar.php';
?>

<main class="main-content">
        <h1 class="page-title">Keranjang</h1>

        <div class="cart-layout">
            <div class="cart-items-section">
                <?php if (empty($cartItems)): ?>
                    <div class="empty-cart">
                        <div class="empty-cart-icon"></div>
                        <h2>Wah, keranjang belanjamu kosong</h2>
                        <p>Yuk, isi dengan barang-barang impianmu!</p>
                        <a href="/" class="btn btn-primary">Mulai Belanja</a>
                    </div>
                <?php else: ?>
                    <?php foreach ($cartItems as $item): ?>
                        <div class="cart-item" data-cart-id="<?= $item['id'] ?>" data-product-id="<?= $item['product_id'] ?>">
                            <div class="cart-item-checkbox">
                                <label class="custom-checkbox compact">
                                    <input type="checkbox" class="item-checkbox" value="<?= $item['id'] ?>" checked>
                                    <span class="checkbox-box"></span>
                                </label>
                            </div>

                            <div class="cart-item-image">
                                <img src="<?= htmlspecialchars($item['image_path'] ?? '/images/placeholder.png') ?>"
                                     alt="<?= htmlspecialchars($item['name']) ?>">
                            </div>

                            <div class="cart-item-details">
                                <h3 class="cart-item-name"><?= htmlspecialchars($item['name']) ?></h3>
                                <p class="cart-item-store"><?= htmlspecialchars($item['store_name']) ?></p>
                                <p class="cart-item-price">Rp<?= number_format($item['price'], 0, ',', '.') ?></p>

                                <div class="cart-item-stock">
                                    Stok: <?= number_format($item['stock']) ?>
                                </div>
                            </div>

                            <div class="cart-item-actions">
                                <div class="quantity-controls">
                                    <button class="quantity-btn quantity-decrease" data-cart-id="<?= $item['id'] ?>">-</button>
                                    <input type="number"
                                           class="quantity-input"
                                           value="<?= $item['quantity'] ?>"
                                           min="1"
                                           max="<?= $item['stock'] ?>"
                                           data-cart-id="<?= $item['id'] ?>">
                                    <button class="quantity-btn quantity-increase" data-cart-id="<?= $item['id'] ?>" data-max="<?= $item['stock'] ?>">+</button>
                                </div>

                                <button class="btn-remove" data-cart-id="<?= $item['id'] ?>">
                                    <span class="remove-icon"></span>
                                    Hapus
                                </button>
                            </div>

                            <div class="cart-item-subtotal">
                                Rp<span class="item-subtotal-value"><?= number_format($item['price'] * $item['quantity'], 0, ',', '.') ?></span>
                            </div>
                        </div>
                    <?php endforeach; ?>
                <?php endif; ?>
            </div>
            <div class="cart-summary">
                <h2 class="summary-title">Ringkasan belanja</h2>

                <div class="summary-row">
                    <span class="summary-label">Total</span>
                    <span class="summary-value" id="cart-total"><?= !empty($cartItems) ? 'Rp' . number_format($total ?? 0, 0, ',', '.') : '-' ?></span>
                </div>

                <hr class="summary-divider">

                <div class="balance-info">
                    <span class="balance-label">Saldo Anda:</span>
                    <span class="balance-value">Rp<?= number_format($user['balance'] ?? 0, 0, ',', '.') ?></span>
                </div>

                <button class="btn btn-primary btn-checkout" id="checkout-btn" <?= empty($cartItems) ? 'disabled' : '' ?>>
                    Beli (<?= !empty($cartItems) ? count($cartItems) : 0 ?>)
                </button>

            </div>
        </div>
</main>

<!-- Delete Confirmation Modal -->
<div id="deleteCartItemModal" class="modal">
    <div class="modal-content">
        <div class="modal-header">
            <h3>Hapus Produk</h3>
            <button class="modal-close" onclick="closeDeleteCartItemModal()">&times;</button>
        </div>
        <div class="modal-body">
            <p>Apakah Anda yakin ingin menghapus produk ini dari keranjang?</p>
        </div>
        <div class="modal-footer">
            <button type="button" class="btn btn-secondary" onclick="closeDeleteCartItemModal()">Batal</button>
            <button type="button" class="btn btn-danger" id="confirmDeleteCartItem">Hapus</button>
        </div>
    </div>
</div>

<?php require_once __DIR__ . '/../components/topup-modal.php'; ?>
<?php require_once __DIR__ . '/../components/footer.php'; ?>
