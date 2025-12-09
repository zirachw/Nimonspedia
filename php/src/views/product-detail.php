<?php
$title = $product['name'] . ' - Nimonspedia';
$styles = ['components/breadcrumb', 'pages/product-detail'];
$additionalJS = ['/js/ajax.js', '/js/toast.js', '/js/product-detail.js'];
require_once __DIR__ . '/components/head.php';
require_once __DIR__ . '/components/navbar.php';
?>

<main class="main-content">
    <?php
    $breadcrumbs = [
        ['label' => 'Home', 'url' => '/'],
        ['label' => $product['store_name'], 'url' => '/stores/' . $product['store_id']],
        ['label' => $product['name']]
    ];
    require_once __DIR__ . '/components/breadcrumb.php';
    ?>

        <div class="product-detail-wrapper">
            <div class="product-detail white-box">
                <div class="product-image-container">
                    <img
                        src="<?= $product['image_path'] ?? '/assets/placeholder.png' ?>"
                        alt="<?= $product['name'] ?>"
                        class="product-image"
                    >
                </div>

                <div class="product-info-detail">
                    <h3><?= $product['name'] ?></h3>

                    <div class="price-section">
                        <p class="price">Rp <?= number_format($product['price'], 0, ',', '.') ?></p>
                    </div>

                    <?php if (!empty($product['categories'])): ?>
                        <?php $categories = explode(', ', $product['categories']); ?>
                        <div class="product-detail-category">
                            <?php foreach ($categories as $category): ?>
                                <span class="category-badge"><?= $category ?></span>
                            <?php endforeach; ?>
                        </div>
                    <?php endif; ?>

                    <div class="store-info">
                        <a href="/stores/<?= $product['store_id'] ?>" class="store-link">
                            <img
                                src="<?= $product['store_logo'] ?? '/assets/logo-placeholder.png' ?>"
                                alt=""
                                class="store-logo-small"
                                onerror="this.onerror=null; this.src='/assets/logo-placeholder.png';"
                            >
                            <span class="store-name"><?= $product['store_name'] ?></span>
                        </a>
                    </div>
                </div>
            </div>

            <div class="order-info-card sticky-wrapper white-box">
                <h4>Order</h4>
                
                <?php if (isset($_SESSION['user_id']) && $_SESSION['user_role'] === 'BUYER' && $product['stock'] > 0): ?>
                    <div class="quantity-control">
                        <label for="quantity" class="sr-only">Quantity</label>
                        <button type="button" class="qty-btn" id="qty-decrease" aria-label="Decrease quantity">−</button>
                        <input
                            type="number"
                            id="quantity"
                            min="1"
                            max="<?= $product['stock'] ?>"
                            value="1"
                            readonly
                            data-price="<?= $product['price'] ?>"
                            data-product-id="<?= $product['id'] ?>"
                            aria-label="Product quantity"
                        >
                        <button type="button" class="qty-btn" id="qty-increase" aria-label="Increase quantity">+</button>
                    </div>
                    
                    <p class="stock-total">Stock: <?= $product['stock'] ?> available</p>

                    <div class="subtotal-section">
                        <span class="subtotal-label">Subtotal</span>
                        <span class="subtotal-value" id="subtotal">Rp <?= number_format($product['price'], 0, ',', '.') ?></span>
                    </div>

                    <button id="add-to-cart" class="btn btn-primary btn-block">Add to Cart</button>

                    <div class="product-actions" style="display: flex; justify-content: <?= $hasAuction ? 'space-between' : 'center' ?>; margin-top: 16px; gap: 16px;">
                        <a href="/react/chat" class="product-action-link" style="color: #666; text-decoration: none; transition: color 0.2s;" onmouseover="this.style.color='#22c55e'" onmouseout="this.style.color='#666'">Chat</a>
                        <?php if ($hasAuction): ?>
                            <a href="#" class="product-action-link" style="color: #666; text-decoration: none; transition: color 0.2s;" onmouseover="this.style.color='#22c55e'" onmouseout="this.style.color='#666'">Auction</a>
                        <?php endif; ?>
                    </div>
                <?php elseif ($product['stock'] == 0): ?>
                    <p class="stock-unavailable">Out of Stock</p>
                <?php else: ?>
                    <div class="login-prompt">
                        <p><a href="/login">Login</a> to order this product</p>
                    </div>
                <?php endif; ?>
            </div>
        </div>

        <div class="product-description">
            <h3>Product Description</h3>
            <div class="description">
                <?= $product['description'] ?? '<p>No description available.</p>' ?>
            </div>
        </div>
</main>

<?php require_once __DIR__ . '/components/footer.php'; ?>
