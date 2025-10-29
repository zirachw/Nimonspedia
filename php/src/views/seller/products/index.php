<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Products - <?= htmlspecialchars($data['store']['name']) ?></title>
    <link rel="stylesheet" href="/css/base/reset.css">
    <link rel="stylesheet" href="/css/base/variables.css">
    <link rel="stylesheet" href="/css/base/typography.css">
    <link rel="stylesheet" href="/css/components/navbar.css">
    <link rel="stylesheet" href="/css/components/card.css">
    <link rel="stylesheet" href="/css/layouts/container.css">
    <link rel="stylesheet" href="/css/layouts/grid.css">
    <link rel="stylesheet" href="/css/utilities/common.css">
    <link rel="stylesheet" href="/css/pages/seller-products.css">
</head>
<body>
    <?php include __DIR__ . '/../../components/navbar.php'; ?>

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
                <!-- <a href="/seller/products/create" class="btn btn-primary">Add Product</a> -->
            </div>
        <?php else: ?>
            <div class="product-grid">
                <?php foreach ($data['products'] as $product): ?>
                    <div class="seller-product-wrapper">
                        <?php
                        // Use the card component with seller-specific actions
                        $showStore = false;
                        include __DIR__ . '/../../components/card.php';
                        ?>
                        <div class="seller-card-actions">
                            <a href="/seller/products/<?= $product['id'] ?>/edit" class="btn btn-sm btn-primary">Edit</a>
                            <button class="btn btn-sm btn-danger" data-id="<?= $product['id'] ?>" onclick="deleteProduct(<?= $product['id'] ?>)">Delete</button>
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
