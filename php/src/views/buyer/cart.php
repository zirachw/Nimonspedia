<?php
$title = 'Shopping Cart - Nimonspedia';
$styles = ['utilities/common', 'pages/cart'];
$additionalJS = ['/js/ajax.js', '/js/toast.js', '/js/cart.js'];
require_once __DIR__ . '/../components/head.php';
require_once __DIR__ . '/../components/navbar.php';
?>

<main class="main-content">
        <h1 class="page-title">Shopping Cart</h1>

        <div class="cart-layout">
            <div class="cart-section">
                <?php if (empty($cartItems)): ?>
                    <div class="empty-cart">
                        <div class="empty-cart-icon"></div>
                        <h2>Your shopping cart is empty</h2>
                        <p>Start adding items to your cart!</p>
                        <a href="/" class="btn btn-primary">Start Shopping</a>
                    </div>
                <?php else: ?>
                    <?php foreach ($cartItems as $item): ?>
                        <div class="cart-item" data-cart-id="<?= $item['id'] ?>" data-product-id="<?= $item['product_id'] ?>">
                            <div class="cart-item-checkbox">
                                <label class="custom-checkbox compact" for="item-checkbox-<?= $item['id'] ?>">
                                    <input type="checkbox" class="item-checkbox" id="item-checkbox-<?= $item['id'] ?>" value="<?= $item['id'] ?>" checked aria-label="Select <?= htmlspecialchars($item['name']) ?>">
                                    <span class="checkbox-box"></span>
                                </label>
                            </div>

                            <div class="cart-item-image">
                                <img src="<?= $item['image_path'] ?? '/assets/product-placeholder.png' ?>"
                                     alt="<?= $item['name'] ?>">
                            </div>

                            <div class="cart-item-details">
                                <h2 class="cart-item-name"><?= $item['name'] ?></h2>
                                <p class="cart-item-store"><?= $item['store_name'] ?></p>
                                <p class="cart-item-price">Rp<?= number_format($item['price'], 0, ',', '.') ?></p>

                                <p class="cart-item-stock">
                                    Stock: <?= number_format($item['stock']) ?>
                                </p>
                            </div>

                            <div class="cart-item-actions">
                                <div class="quantity-controls">
                                    <label for="quantity-<?= $item['id'] ?>" class="sr-only">Quantity for <?= htmlspecialchars($item['name']) ?></label>
                                    <button class="quantity-btn quantity-decrease" data-cart-id="<?= $item['id'] ?>" aria-label="Decrease quantity">-</button>
                                    <input type="number"
                                           id="quantity-<?= $item['id'] ?>"
                                           class="quantity-input"
                                           value="<?= $item['quantity'] ?>"
                                           min="1"
                                           max="<?= $item['stock'] ?>"
                                           data-cart-id="<?= $item['id'] ?>"
                                           aria-label="Quantity">
                                    <button class="quantity-btn quantity-increase" data-cart-id="<?= $item['id'] ?>" data-max="<?= $item['stock'] ?>" aria-label="Increase quantity">+</button>
                                </div>

                                <button class="btn-remove" data-cart-id="<?= $item['id'] ?>">
                                    <span class="remove-icon"></span>
                                    Remove
                                </button>
                            </div>

                            <div class="cart-item-subtotal">
                                Rp<span class="item-subtotal-value"><?= number_format($item['price'] * $item['quantity'], 0, ',', '.') ?></span>
                            </div>
                        </div>
                    <?php endforeach; ?>
                <?php endif; ?>
            </div>
            <div class="cart-summary sticky-wrapper white-box">
                <h2 class="summary-title">Shopping Summary</h2>

                <div class="summary-row">
                    <span class="summary-label">Total</span>
                    <span class="summary-value" id="cart-total"><?= !empty($cartItems) ? 'Rp' . number_format($total ?? 0, 0, ',', '.') : '-' ?></span>
                </div>

                <div class="balance-info">
                    <span class="balance-label">Your Balance:</span>
                    <span class="balance-value">Rp<?= number_format($user['balance'] ?? 0, 0, ',', '.') ?></span>
                </div>

                <button class="btn btn-primary btn-checkout" id="checkout-btn" <?= empty($cartItems) ? 'disabled' : '' ?>>
                    Buy (<?= !empty($cartItems) ? count($cartItems) : 0 ?>)
                </button>

            </div>
        </div>
</main>

<!-- Delete Confirmation Modal -->
<div id="deleteCartItemModal" class="modal">
    <div class="modal-content">
        <div class="modal-header">
            <h3>Delete Product</h3>
        </div>
        <div class="modal-body">
            <p>Are you sure you want to remove this product from cart?</p>
        </div>
        <div class="modal-footer" style="border-top: none; padding-top: 0;">
            <button type="button" class="btn btn-secondary" onclick="closeDeleteCartItemModal()">Cancel</button>
            <button type="button" class="btn btn-danger" id="confirmDeleteCartItem">Delete</button>
        </div>
    </div>
</div>

<?php require_once __DIR__ . '/../components/topup-modal.php'; ?>
<?php require_once __DIR__ . '/../components/footer.php'; ?>
