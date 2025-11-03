<?php
$title = 'Home - Nimonspedia';
$styles = ['layouts/grid', 'components/card', 
           'components/pagination', 'components/empty-state', 'pages/home'];
$additionalJS = ['/js/ajax.js', '/js/product-filter.js'];
require_once __DIR__ . '/components/head.php';
require_once __DIR__ . '/components/navbar.php';
require_once __DIR__ . '/components/topup-modal.php';
?>

<main id="main-content" class="main-content">
        <h1 class="page-title">Find products for your needs</h1>

        <div class="search-box">
            <label for="search-input" class="sr-only">Search products</label>
            <input
                type="text"
                id="search-input"
                placeholder="Search products ..."
                value="<?= htmlspecialchars($search ?? '') ?>"
                aria-label="Search products"
            >
        </div>

        <div class="filter-section">
            <div class="filters-centered">
                <div class="category-dropdown">
                    <button type="button" id="category-dropdown-btn" class="category-dropdown-btn" aria-expanded="false" aria-haspopup="true" aria-label="Category filter">
                        <span id="category-dropdown-label">All Categories</span>
                        <span class="dropdown-arrow" aria-hidden="true">▼</span>
                    </button>
                    <div id="category-dropdown-menu" class="category-dropdown-menu" role="menu">
                        <?php foreach ($categories ?? [] as $cat): ?>
                            <label class="category-checkbox-label">
                                <input
                                    type="checkbox"
                                    class="category-checkbox"
                                    value="<?= $cat['id'] ?>"
                                    <?= in_array($cat['id'], $categoryIds ?? []) ? 'checked' : '' ?>
                                >
                                <?= $cat['name'] ?>
                            </label>
                        <?php endforeach; ?>
                    </div>
                </div>

                <label for="min-price" class="sr-only">Minimum price</label>
                <input
                    type="number"
                    id="min-price"
                    placeholder="Min Price"
                    min="0"
                    value="<?= $minPrice ?? '' ?>"
                    aria-label="Minimum price filter"
                >
                <label for="max-price" class="sr-only">Maximum price</label>
                <input
                    type="number"
                    id="max-price"
                    placeholder="Max Price"
                    min="0"
                    value="<?= $maxPrice ?? '' ?>"
                    aria-label="Maximum price filter"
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

        <div id="product-grid" class="product-grid" role="region" aria-live="polite" aria-label="Product results">
            <?php if (!empty($products)): ?>
                <?php foreach ($products as $product): ?>
                    <?php
                    $showStore = true;
                    require __DIR__ . '/components/card.php';
                    ?>
                <?php endforeach; ?>
            <?php else: ?>
                <div class="empty-state">
                    <div class="empty-icon" aria-hidden="true">🔍</div>
                    <p class="empty-title">No products found</p>
                    <p>Try adjusting your search or filters</p>
                </div>
            <?php endif; ?>
        </div>

        <?php if (!empty($products)): ?>
            <?php require_once __DIR__ . '/components/pagination.php'; ?>
        <?php endif; ?>
</main>

<?php require_once __DIR__ . '/components/footer.php'; ?>
