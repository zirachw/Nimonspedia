<?php
$title = 'Home - Nimonspedia';
$styles = ['layouts/container', 'layouts/grid', 'components/card', 'components/breadcrumb', 'components/pagination', 'components/empty-state', 'pages/home', 'components/modal'];
$additionalJS = ['/js/ajax.js', '/js/product-filter.js'];
require_once __DIR__ . '/components/head.php';
require_once __DIR__ . '/components/navbar.php';
require_once __DIR__ . '/components/topup-modal.php';
?>

<main class="main-content">
    <div class="container">
        <h1 class="page-title-centered">Find products for your needs</h1>

        <div class="search-box-centered">
            <input
                type="text"
                id="search-input"
                placeholder="Search products (e.g., laptop, macbook, smartphone)..."
                value="<?= htmlspecialchars($search ?? '') ?>"
            >
        </div>

        <div class="filter-section">
            <div class="filters-centered">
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
                    placeholder="Min Price"
                    min="0"
                    value="<?= $minPrice ?? '' ?>"
                >
                <input
                    type="number"
                    id="max-price"
                    placeholder="Max Price"
                    min="0"
                    value="<?= $maxPrice ?? '' ?>"
                >

                <button id="apply-filters" class="btn btn-primary">Apply Filters</button>
                <button id="clear-filters" class="btn btn-secondary">Clear</button>
            </div>
        </div>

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
                    $showStore = true;
                    require __DIR__ . '/components/card.php';
                    ?>
                <?php endforeach; ?>
            <?php else: ?>
                <div class="empty-state">
                    <div class="empty-state-icon">🔍</div>
                    <h3>No products found</h3>
                    <p>Try adjusting your search or filters</p>
                </div>
            <?php endif; ?>
        </div>

        <?php require_once __DIR__ . '/components/pagination.php'; ?>
    </div>
</main>

<?php require_once __DIR__ . '/components/footer.php'; ?>
