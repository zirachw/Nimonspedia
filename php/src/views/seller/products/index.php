<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Products - <?= htmlspecialchars($data['store']['name']) ?></title>
    <link rel="stylesheet" href="/css/common.css">
    <link rel="stylesheet" href="/css/seller-products.css">
</head>
<body>
    <?php include __DIR__ . '/../../components/seller-navbar.php'; ?>

    <div class="container">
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
                <a href="/seller/products/create" class="btn btn-primary">Add Product</a>
            </div>
        <?php else: ?>
            <div class="products-grid">
                <?php foreach ($data['products'] as $product): ?>
                    <div class="product-card">
                        <div class="product-image">
                            <?php if ($product['image_path']): ?>
                                <img src="<?= htmlspecialchars($product['image_path']) ?>" alt="<?= htmlspecialchars($product['name']) ?>">
                            <?php else: ?>
                                <div class="no-image">No Image</div>
                            <?php endif; ?>
                            <?php if ($product['stock'] < 10): ?>
                                <span class="stock-badge low">Low Stock</span>
                            <?php endif; ?>
                        </div>
                        <div class="product-info">
                            <h3><?= htmlspecialchars($product['name']) ?></h3>
                            <p class="product-description"><?= htmlspecialchars(substr($product['description'] ?? '', 0, 100)) ?><?= strlen($product['description'] ?? '') > 100 ? '...' : '' ?></p>
                            <div class="product-meta">
                                <span class="price">Rp <?= number_format($product['price'], 0, ',', '.') ?></span>
                                <span class="stock">Stock: <?= $product['stock'] ?></span>
                            </div>
                            <div class="product-actions">
                                <a href="/seller/products/<?= $product['id'] ?>/edit" class="btn btn-sm btn-edit">Edit</a>
                                <button class="btn btn-sm btn-delete" data-id="<?= $product['id'] ?>">Delete</button>
                            </div>
                        </div>
                    </div>
                <?php endforeach; ?>
            </div>
        <?php endif; ?>
    </div>

    <script src="/js/ajax.js"></script>
    <script src="/js/toast.js"></script>
    <script src="/js/seller-products.js"></script>
</body>
</html>
