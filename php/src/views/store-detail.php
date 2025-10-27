<?php
$title = htmlspecialchars($store['name']) . ' - Nimonspedia';
$styles = ['layouts/container', 'layouts/grid', 'components/card', 'components/breadcrumb', 'components/pagination', 'components/empty-state', 'pages/store-detail', 'pages/home'];
$additionalJS = ['/js/ajax.js', '/js/product-filter.js'];
require_once __DIR__ . '/components/head.php';
require_once __DIR__ . '/components/navbar.php';
?>

<main class="main-content">
    <div class="container">
        <div class="breadcrumb">
            <a href="/">Home</a> &gt;
            <span><?= htmlspecialchars($store['name']) ?></span>
        </div>

        <div class="store-detail-layout">
            <div class="store-profile-card">
                <div class="store-header">
                    <?php if (!empty($store['logo'])): ?>
                        <img
                            src="<?= htmlspecialchars($store['logo']) ?>"
                            alt="<?= htmlspecialchars($store['name']) ?>"
                            class="store-logo"
                        >
                    <?php endif; ?>
                    <div class="store-info">
                        <h1><?= htmlspecialchars($store['name']) ?></h1>
                        <?php if (!empty($store['description'])): ?>
                            <div class="store-description">
                                <?= $store['description'] ?>
                            </div>
                        <?php endif; ?>
                    </div>
                </div>
            </div>

            <div class="store-filter-card">
                <h3 class="filter-title">Find in this store:</h3>
                
                <input
                    type="text"
                    id="search-input"
                    class="store-search-input"
                    placeholder="Search products..."
                    value="<?= htmlspecialchars($search ?? '') ?>"
                >

                <h4 class="filter-subtitle">Filters:</h4>

                <div class="store-filter-row">
                    <div class="category-dropdown">
                        <button type="button" id="category-dropdown-btn" class="category-dropdown-btn">
                            <span id="category-dropdown-label">All Categories</span>
                            <span class="dropdown-arrow">▼</span>
                        </button>
                        <div id="category-dropdown-menu" class="category-dropdown-menu">
                            <?php foreach ($categories ?? [] as $cat): ?>
                                <label class="category-checkbox-label">
                                    <input
                                        type="checkbox"
                                        class="category-checkbox"
                                        value="<?= $cat['id'] ?>"
                                        <?= in_array($cat['id'], $categoryIds ?? []) ? 'checked' : '' ?>
                                    >
                                    <?= htmlspecialchars($cat['name']) ?>
                                </label>
                            <?php endforeach; ?>
                        </div>
                    </div>

                    <input
                        type="number"
                        id="min-price"
                        class="store-filter-input"
                        placeholder="Min Price"
                        min="0"
                        value="<?= $minPrice ?? '' ?>"
                    >
                    <input
                        type="number"
                        id="max-price"
                        class="store-filter-input"
                        placeholder="Max Price"
                        min="0"
                        value="<?= $maxPrice ?? '' ?>"
                    >
                </div>

                <div class="store-filter-actions">
                    <button id="apply-filters" class="btn btn-primary">Apply Filters</button>
                    <button id="clear-filters" class="btn btn-secondary">Clear</button>
                </div>
            </div>
        </div>

        <h2 class="products-section-title">All Products:</h2>

        <?php
        $currentLimit = $limit;
        require_once __DIR__ . '/components/results-info.php';
        ?>

        <div id="loading-skeleton" class="loading-skeleton" style="display: none;">
            <div class="skeleton-card"></div>
            <div class="skeleton-card"></div>
            <div class="skeleton-card"></div>
            <div class="skeleton-card"></div>
        </div>

        <div id="product-grid" class="product-grid">
            <?php if (!empty($products)): ?>
                <?php foreach ($products as $product): ?>
                    <?php
                    $showStore = false;
                    require __DIR__ . '/components/card.php';
                    ?>
                <?php endforeach; ?>
            <?php else: ?>
                <div class="empty-state">
                    <p>No products found.</p>
                    <button id="clear-all-filters" class="btn btn-primary">Clear Filters</button>
                </div>
            <?php endif; ?>
        </div>

        <?php require_once __DIR__ . '/components/pagination.php'; ?>
    </div>
</main>

<?php require_once __DIR__ . '/components/footer.php'; ?>
