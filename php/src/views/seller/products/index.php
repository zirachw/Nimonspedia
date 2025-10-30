<?php
$title = 'Products - ' . htmlspecialchars($data['store']['name']);
$styles = ['base/typography', 'components/buttons', 'components/card', 'layouts/grid', 'pages/seller-common', 'pages/seller-products'];
$additionalJS = ['/js/ajax.js', '/js/toast.js', '/js/seller-products.js'];
require_once __DIR__ . '/../../components/head.php';
require_once __DIR__ . '/../../components/navbar.php';
?>

<main class="main-content">
        <div class="page-header">
            <h1>Product Management</h1>
            <a href="/seller/products/create" class="btn btn-primary">+ Add New Product</a>
        </div>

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

        <?php if (empty($data['products'])): ?>
            <div class="empty-state">
                <p>No products yet. Start by adding your first product!</p>
            </div>
        <?php else: ?>
            <div class="product-grid">
                <?php foreach ($data['products'] as $product): ?>
                    <div class="seller-product-wrapper <?= !empty($product['deleted_at']) ? 'deleted-product' : '' ?>">
                        <?php
                        // Use the card component with seller-specific actions
                        $showStore = false;
                        include __DIR__ . '/../../components/card.php';
                        ?>
                        <?php if (!empty($product['deleted_at'])): ?>
                            <div class="deleted-label">DELETED</div>
                        <?php endif; ?>
                        <div class="seller-card-actions">
                            <?php if (empty($product['deleted_at'])): ?>
                                <a href="/seller/products/<?= $product['id'] ?>/edit" class="btn btn-sm btn-primary">Edit</a>
                                <button class="btn btn-sm btn-danger" data-id="<?= $product['id'] ?>" onclick="deleteProduct(<?= $product['id'] ?>)">Delete</button>
                            <?php else: ?>
                                <span class="deleted-text">This product has been deleted</span>
                            <?php endif; ?>
                        </div>
                    </div>
                <?php endforeach; ?>
            </div>
        <?php endif; ?>

    <div id="deleteModal" class="modal">
        <div class="modal-content">
            <div class="modal-header">
                <h2>Delete Product</h2>
            </div>
            <div class="modal-body">
                <p>Are you sure you want to delete this product?</p>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" onclick="closeDeleteModal()">Cancel</button>
                <button type="button" class="btn btn-danger" onclick="confirmDelete()">Delete Product</button>
            </div>
        </div>
    </div>
</main>

</body>
</html>
