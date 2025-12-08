<?php
$showStore = $showStore ?? false;
$outOfStockClass = $product['stock'] == 0 ? ' out-of-stock' : '';

$imagePath = htmlspecialchars($product['image_path'] ?? '/assets/placeholder.png');
$productName = htmlspecialchars($product['name']);
$productPrice = number_format($product['price'], 0, ',', '.');

$cardCategories = !empty($product['categories']) ? explode(', ', $product['categories']) : [];
$firstCategory = $cardCategories[0] ?? null;
$remainingCount = count($cardCategories) - 1;
?>

<div class="product-card<?= $outOfStockClass ?>">
    <a href="/products/<?= $product['id'] ?>" style="text-decoration: none; color: inherit;">
        <div class="product-image-wrapper">
            <?php if ($firstCategory): ?>
                <div class="product-category-badges">
                    <span class="category-badge"><?= htmlspecialchars($firstCategory) ?></span>
                    <?php if ($remainingCount > 0): ?>
                        <span class="category-badge category-badge-more">+<?= $remainingCount ?></span>
                    <?php endif; ?>
                </div>
            <?php endif; ?>
            <img
                src="<?= $imagePath ?>"
                alt="<?= $productName ?>"
                class="product-image"
                loading="lazy"
                onerror="this.onerror=null; this.src='/assets/product-placeholder.png';"
            >
            <?php if (!empty($product['is_in_auction'])): ?>
                <div class="auction-badge-overlay">
                    <span class="auction-badge">IN AUCTION</span>
                </div>
            <?php endif; ?>
        </div>
        <div class="product-info">
            <h2 class="product-name"><?= $productName ?></h2>
            <p class="product-price">Rp <?= $productPrice ?></p>

            <div class="product-meta">
                <span class="product-stock">Stock: <?= $product['stock'] ?></span>
            </div>
            
            <?php if ($showStore && !empty($product['store_id'])): ?>
                <a href="/stores/<?= $product['store_id'] ?>" class="product-store-tag" onclick="event.stopPropagation()">
                    <?= htmlspecialchars($product['store_name'] ?? 'Unknown Store') ?>
                </a>
            <?php endif; ?>
        </div>
    </a>
</div>
