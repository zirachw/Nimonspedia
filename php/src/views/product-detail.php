<?php
$title = htmlspecialchars($product['name']) . ' - Nimonspedia';
$styles = ['layouts/container', 'components/breadcrumb', 'pages/product-detail'];
$additionalJS = ['/js/toast.js'];
require_once __DIR__ . '/components/head.php';
require_once __DIR__ . '/components/navbar.php';
?>

<main class="main-content">
    <div class="container product-detail-container">
        <div class="breadcrumb">
            <a href="/">Home</a> &gt;
            <a href="/stores/<?= $product['store_id'] ?>"><?= htmlspecialchars($product['store_name']) ?></a> &gt;
            <span><?= htmlspecialchars($product['name']) ?></span>
        </div>

        <div class="product-detail-wrapper">
            <div class="product-detail">
                <div class="product-image-container">
                    <img
                        src="<?= htmlspecialchars($product['image_path'] ?? '/assets/placeholder.png') ?>"
                        alt="<?= htmlspecialchars($product['name']) ?>"
                        class="product-image"
                    >
                </div>

                <div class="product-info-detail">
                    <div class="product-info-upper">
                        <h1><?= htmlspecialchars($product['name']) ?></h1>

                        <div class="price-section">
                            <p class="price">Rp <?= number_format($product['price'], 0, ',', '.') ?></p>
                        </div>

                        <?php if (!empty($product['categories'])): ?>
                            <?php $categories = explode(', ', $product['categories']); ?>
                            <div class="product-detail-category-badges">
                                <?php foreach ($categories as $category): ?>
                                    <span class="category-badge"><?= htmlspecialchars($category) ?></span>
                                <?php endforeach; ?>
                            </div>
                        <?php endif; ?>
                    </div>

                    <div class="product-info-lower">
                        <hr class="store-divider">

                        <div class="store-info">
                            <a href="/stores/<?= $product['store_id'] ?>" class="store-link">
                                <img
                                    src="<?= htmlspecialchars($product['store_logo'] ?? '/assets/store-placeholder.png') ?>"
                                    alt="<?= htmlspecialchars($product['store_name']) ?>"
                                    class="store-logo-small"
                                    onerror="this.onerror=null; this.src='/assets/store-placeholder.png';"
                                >
                                <span class="store-name"><?= htmlspecialchars($product['store_name']) ?></span>
                            </a>
                        </div>
                    </div>
                </div>
            </div>

            <div class="order-info-card">
                <h3>Order</h3>
                
                <?php if (isset($_SESSION['user_id']) && $_SESSION['user_role'] === 'BUYER' && $product['stock'] > 0): ?>
                    <div class="quantity-control">
                        <button type="button" class="qty-btn" id="qty-decrease">−</button>
                        <input
                            type="number"
                            id="quantity"
                            min="1"
                            max="<?= $product['stock'] ?>"
                            value="1"
                            readonly
                        >
                        <button type="button" class="qty-btn" id="qty-increase">+</button>
                    </div>
                    
                    <p class="stock-total">Stock: <?= $product['stock'] ?> available</p>

                    <div class="subtotal-section">
                        <span class="subtotal-label">Subtotal</span>
                        <span class="subtotal-value" id="subtotal">Rp <?= number_format($product['price'], 0, ',', '.') ?></span>
                    </div>

                    <button id="add-to-cart" class="btn btn-primary btn-block">Add to Cart</button>
                <?php elseif ($product['stock'] == 0): ?>
                    <p class="stock-unavailable">Out of Stock</p>
                <?php else: ?>
                    <div class="login-prompt">
                        <p><a href="/login">Login</a> to order this product</p>
                    </div>
                <?php endif; ?>
            </div>
        </div>

        <div class="product-description-section">
            <h2>Product Description</h2>
            <div class="description">
                <?= $product['description'] ?? '<p>No description available.</p>' ?>
            </div>
        </div>
    </div>
</main>

<script>
    const quantityInput = document.getElementById('quantity');
    const decreaseBtn = document.getElementById('qty-decrease');
    const increaseBtn = document.getElementById('qty-increase');
    const subtotalEl = document.getElementById('subtotal');
    const addToCartBtn = document.getElementById('add-to-cart');
    const price = <?= $product['price'] ?>;
    const maxStock = <?= $product['stock'] ?>;
    const productId = <?= $product['id'] ?>;

    if (quantityInput && decreaseBtn && increaseBtn && subtotalEl) {
        function updateSubtotal() {
            const qty = parseInt(quantityInput.value) || 1;
            const total = price * qty;
            subtotalEl.textContent = 'Rp ' + total.toLocaleString('id-ID');
        }

        decreaseBtn.addEventListener('click', () => {
            const currentValue = parseInt(quantityInput.value) || 1;
            if (currentValue > 1) {
                quantityInput.value = currentValue - 1;
                updateSubtotal();
            }
        });

        increaseBtn.addEventListener('click', () => {
            const currentValue = parseInt(quantityInput.value) || 1;
            if (currentValue < maxStock) {
                quantityInput.value = currentValue + 1;
                updateSubtotal();
            }
        });

        quantityInput.addEventListener('change', () => {
            let value = parseInt(quantityInput.value) || 1;
            if (value < 1) value = 1;
            if (value > maxStock) value = maxStock;
            quantityInput.value = value;
            updateSubtotal();
        });
    }

    // Add to Cart functionality
    if (addToCartBtn) {
        addToCartBtn.addEventListener('click', function() {
            const quantity = parseInt(quantityInput.value) || 1;

            // Disable button during request
            addToCartBtn.disabled = true;
            addToCartBtn.textContent = 'Adding...';

            // Create form data
            const formData = new FormData();
            formData.append('product_id', productId);
            formData.append('quantity', quantity);

            // Send AJAX request
            fetch('/cart/add', {
                method: 'POST',
                body: formData
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    showToast(data.message || 'Product added to cart!', 'success');

                    // Update cart count in navbar if available
                    if (data.itemCount !== undefined) {
                        const cartCountElement = document.getElementById('cart-count');
                        if (cartCountElement) {
                            cartCountElement.textContent = data.itemCount;
                        }
                    }

                    // Reset quantity to 1
                    quantityInput.value = 1;
                    updateSubtotal();
                } else {
                    showToast(data.error || 'Failed to add product to cart', 'error');
                }
            })
            .catch(error => {
                console.error('Error:', error);
                showToast('An error occurred while adding to cart', 'error');
            })
            .finally(() => {
                // Re-enable button
                addToCartBtn.disabled = false;
                addToCartBtn.textContent = 'Add to Cart';
            });
        });
    }
</script>

<?php require_once __DIR__ . '/components/footer.php'; ?>
