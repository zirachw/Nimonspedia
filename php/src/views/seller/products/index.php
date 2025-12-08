<?php
$title = 'Products - ' . $data['store']['name'];
$styles = ['components/card', 'components/empty-state', 'layouts/grid', 'pages/seller-products', 'pages/store-detail'];
$additionalJS = ['/js/ajax.js', '/js/toast.js', '/js/seller-products.js'];
require_once __DIR__ . '/../../components/head.php';
require_once __DIR__ . '/../../components/navbar.php';
?>

<main class="main-content">
        <h1 class="page-title">Product Management</h1>

        <?php if (isset($_SESSION['success'])): ?>
            <div class="alert alert-success">
                <?= htmlspecialchars($_SESSION['success']) ?>
                <?php unset($_SESSION['success']); ?>
            </div>
        <?php endif; ?>

        <?php if (isset($_SESSION['error'])): ?>
            <div class="alert alert-error">
                <?= htmlspecialchars($_SESSION['error']) ?>
                <?php unset($_SESSION['error']); ?>
            </div>
        <?php endif; ?>

        <div class="store-content-wrapper">
            <div class="products-container">
                <div id="product-grid" class="product-grid">
                    <?php if (!empty($data['products'])): ?>
                        <?php foreach ($data['products'] as $product): ?>
                            <div class="seller-product-wrapper <?= !empty($product['deleted_at']) ? 'deleted-product' : '' ?>">
                                <?php
                                $showStore = false;
                                include __DIR__ . '/../../components/card.php';
                                ?>
                                <div class="seller-card-actions">
                                    <?php if (empty($product['deleted_at'])): ?>
                                        <?php if (!empty($product['is_in_auction'])): ?>
                                            <span class="in-auction-notice">Cannot edit or delete</span>
                                        <?php else: ?>
                                            <a href="/seller/products/<?= $product['id'] ?>/edit" class="btn btn-primary">Edit</a>
                                            <button class="btn btn-danger" data-id="<?= $product['id'] ?>" onclick="deleteProduct(<?= $product['id'] ?>)">Delete</button>
                                        <?php endif; ?>
                                    <?php else: ?>
                                        <span class="deleted-text">This product has been deleted</span>
                                    <?php endif; ?>
                                </div>
                            </div>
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
                    <p>Loading products...</p>
                </div>
            </div>

            <div class="sidebar-wrapper sticky-wrapper">
                <div class="add-product-section white-box">
                    <a href="/seller/products/create" class="btn btn-primary btn-add-product">
                        + Add New Product
                    </a>
                    <a href="/seller/create-auction" class="btn btn-primary btn-add-product" style="margin-top: 10px;">
                        Create Auction
                    </a>
                </div>

                <aside class="filter-sidebar white-box">
                    <h2 class="filter-title">Find in this store:</h2>

                <input
                    type="text"
                    id="search-input"
                    class="filter-search-input"
                    placeholder="Search products..."
                    value="<?= $search ?? '' ?>"
                >

                <h2 class="filter-title">Filters:</h2>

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

                <div class="filter-option">
                    <label class="checkbox-label">
                        <input
                            type="checkbox"
                            id="include-deleted"
                            class="filter-checkbox"
                            <?= ($data['includeDeleted'] ?? true) ? 'checked' : '' ?>
                        >
                        Include Deleted Products
                    </label>
                </div>

                <label for="sort-filter" class="filter-title">Sort By:</label>

                <div class="sort-controls">
                    <select id="sort-filter" class="filter-select sort-select">
                        <option value="created_at" <?= ($data['sortBy'] ?? '') === 'created_at' ? 'selected' : '' ?>>Date Added</option>
                        <option value="product_name" <?= ($data['sortBy'] ?? '') === 'product_name' ? 'selected' : '' ?>>Name</option>
                        <option value="price" <?= ($data['sortBy'] ?? '') === 'price' ? 'selected' : '' ?>>Price</option>
                        <option value="stock" <?= ($data['sortBy'] ?? '') === 'stock' ? 'selected' : '' ?>>Stock</option>
                    </select>
                    <button type="button" id="sort-order-btn" class="sort-order-btn" data-order="<?= ($data['sortOrder'] ?? 'desc') ?>" title="Toggle sort order" aria-label="Toggle sort order">
                        <span class="sort-icon" aria-hidden="true">
                            <?= ($data['sortOrder'] ?? 'desc') === 'asc' ? '↑' : '↓' ?>
                        </span>
                    </button>
                </div>

                <div class="filter-actions">
                    <button id="apply-filters" class="btn btn-primary">Apply</button>
                    <button id="clear-filters" class="btn btn-secondary">Clear</button>
                </div>
                </aside>
            </div>
        </div>

    <div id="deleteModal" class="modal">
        <div class="modal-content">
            <div class="modal-header">
                <h2>Delete Product</h2>
            </div>
            <div class="modal-body">
                <p>Are you sure you want to delete this product?</p>
            </div>
            <div class="modal-footer" style="border-top: none; padding-top: 0;">
                <button type="button" class="btn btn-secondary" onclick="closeDeleteModal()">Cancel</button>
                <button type="button" class="btn btn-danger" onclick="confirmDelete()">Delete Product</button>
            </div>
        </div>
    </div>
</main>
<?php require_once __DIR__ . '/../../components/footer.php'; ?>
</body>
</html>
