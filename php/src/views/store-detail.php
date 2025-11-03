<?php
$title = $data['store']['name'] . ' - Nimonspedia';
$styles = ['layouts/grid', 'components/card', 'components/breadcrumb', 'components/empty-state', 'pages/store-detail'];
$additionalJS = ['/js/ajax.js', '/js/store-filter.js'];
require_once __DIR__ . '/components/head.php';
require_once __DIR__ . '/components/navbar.php';
?>

<main class="main-content">
    <?php
    $breadcrumbs = [
        ['label' => 'Home', 'url' => '/'],
        ['label' => $store['name']]
    ];
    require_once __DIR__ . '/components/breadcrumb.php';
    ?>

        <div class="store-card white-box">
            <img
                src="<?= $store['logo'] ?? '/assets/logo-placeholder.png' ?>"
                alt="<?= $store['name'] ?>"
                class="store-logo"
                onerror="this.onerror=null; this.src='/assets/logo-placeholder.png';"
            >
            <div class="store-info">
                <h1><?= $store['name'] ?></h1>
            </div>
        </div>

        <div class="store-description">
            <h2>Store Description</h2>
            <div class="description">
                <?php if (!empty($store['description'])): ?>
                    <?= $store['description'] ?>
                <?php else: ?>
                    <p class="no-description">No description available yet.</p>
                <?php endif; ?>
            </div>
        </div>

        <h2 class="all-products">All Products</h2>

        <div class="store-content-wrapper">
            <div class="products-container">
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
                            <div class="empty-icon">🔍</div>
                            <p class="empty-title">No products found</p>
                            <p>Try adjusting your search or filters</p>
                        </div>
                    <?php endif; ?>
                </div>

                <div id="loading-indicator" class="loading-indicator" style="display: none;">
                    <div class="loading-spinner"></div>
                    <p>Loading more products...</p>
                </div>
            </div>

            <aside class="filter-sidebar sticky-wrapper white-box">
                <h3 class="filter-title">Find in this store:</h3>

                <input
                    type="text"
                    id="search-input"
                    class="filter-search-input"
                    placeholder="Search products..."
                    value="<?= $search ?? '' ?>"
                >

                <h3 class="filter-title">Filters:</h3>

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
                                <?= $cat['name'] ?>
                            </label>
                        <?php endforeach; ?>
                    </div>
                </div>

                <div class="price-range-inputs">
                    <input
                        type="number"
                        id="min-price"
                        class="filter-input"
                        placeholder="Min Price"
                        min="0"
                        value="<?= $minPrice ?? '' ?>"
                    >
                    <input
                        type="number"
                        id="max-price"
                        class="filter-input"
                        placeholder="Max Price"
                        min="0"
                        value="<?= $maxPrice ?? '' ?>"
                    >
                </div>

                <div class="filter-actions">
                    <button id="apply-filters" class="btn btn-primary">Apply</button>
                    <button id="clear-filters" class="btn btn-secondary">Clear</button>
                </div>
            </aside>
        </div>
</main>

<?php require_once __DIR__ . '/components/footer.php'; ?>
