<?php
$title = 'Order #' . $data['order']['id'] . ' - ' . htmlspecialchars($data['store']['name']);
$styles = ['base/typography', 'components/breadcrumb', 'pages/seller-orders', 'pages/seller-common', 'components/modal'];
$additionalJS = ['/js/ajax.js', '/js/toast.js', '/js/seller-orders.js'];
require_once __DIR__ . '/../../components/head.php';
require_once __DIR__ . '/../../components/navbar.php';
?>

<main class="main-content">
    <?php
    $breadcrumbs = [
        ['label' => 'Orders', 'url' => '/seller/orders'],
        ['label' => $data['order']['id']]
    ];
    require_once __DIR__ . '/../../components/breadcrumb.php';
    ?>
        <div class="order-detail-grid">
            <div class="order-status-card">
                <h2>Order Status</h2>
                <span class="status-badge-large status-<?= $data['order']['status'] ?>">
                    <?= ucwords(str_replace('_', ' ', $data['order']['status'])) ?>
                </span>
                <div class="order-actions">
                    <?php if ($data['order']['status'] === 'waiting_approval'): ?>
                        <button class="btn btn-success approve-btn" data-id="<?= $data['order']['id'] ?>">
                            Approve Order
                        </button>
                        <button class="btn btn-danger reject-btn" data-id="<?= $data['order']['id'] ?>">
                            Reject Order
                        </button>
                    <?php elseif ($data['order']['status'] === 'approved'): ?>
                        <button class="btn btn-primary ship-btn" data-id="<?= $data['order']['id'] ?>">
                            Mark as Shipped
                        </button>
                    <?php endif; ?>
                </div>
            </div>

            <!-- Customer Information -->
            <div class="info-card">
                <h2>Customer Information</h2>
                <div class="info-row">
                    <span class="label">Name:</span>
                    <span class="value"><?= htmlspecialchars($data['order']['buyer_name']) ?></span>
                </div>
                <div class="info-row">
                    <span class="label">Email:</span>
                    <span class="value"><?= htmlspecialchars($data['order']['buyer_email']) ?></span>
                </div>
                <div class="info-row">
                    <span class="label">Shipping Address:</span>
                    <span class="value"><?= htmlspecialchars($data['order']['buyer_address']) ?></span>
                </div>
            </div>

            <!-- Order Information -->
            <div class="info-card">
                <h2>Order Information</h2>
                <div class="info-row">
                    <span class="label">Order Date:</span>
                    <span class="value"><?= date('d M Y H:i', strtotime($data['order']['created_at'])) ?></span>
                </div>
                <div class="info-row">
                    <span class="label">Last Update:</span>
                    <span class="value"><?= date('d M Y H:i', strtotime($data['order']['updated_at'])) ?></span>
                </div>
                <div class="info-row">
                    <span class="label">Total Amount:</span>
                    <span class="value price">Rp <?= number_format($data['order']['total_amount'], 0, ',', '.') ?></span>
                </div>
            </div>
        </div>

        <!-- Order Items -->
        <div class="order-items">
            <h2>Order Items</h2>
            <div class="items-table">
                <table>
                    <thead>
                        <tr>
                            <th>Product</th>
                            <th>Price</th>
                            <th>Quantity</th>
                            <th>Subtotal</th>
                        </tr>
                    </thead>
                    <tbody>
                        <?php foreach ($data['order']['items'] as $item): ?>
                            <tr>
                                <td>
                                    <div class="product-cell">
                                        <?php if ($item['image_path']): ?>
                                            <img src="<?= htmlspecialchars($item['image_path']) ?>" alt="<?= htmlspecialchars($item['product_name']) ?>">
                                        <?php endif; ?>
                                        <span><?= htmlspecialchars($item['product_name']) ?></span>
                                    </div>
                                </td>
                                <td>Rp <?= number_format($item['price'], 0, ',', '.') ?></td>
                                <td><?= $item['quantity'] ?></td>
                                <td>Rp <?= number_format($item['subtotal'], 0, ',', '.') ?></td>
                            </tr>
                        <?php endforeach; ?>
                    </tbody>
                    <tfoot>
                        <tr>
                            <td colspan="3"><strong>Total</strong></td>
                            <td><strong>Rp <?= number_format($data['order']['total_amount'], 0, ',', '.') ?></strong></td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </div>
</main>

</body>
</html>
