<?php
$title = 'Order #' . $data['order']['id'] . ' - ' . $data['store']['name'];
$styles = ['pages/order', 'pages/checkout', 'components/breadcrumb'];
$additionalJS = ['/js/ajax.js', '/js/toast.js', '/js/seller-orders.js'];
require_once __DIR__ . '/../../components/head.php';
require_once __DIR__ . '/../../components/navbar.php';
?>

<main class="main-content">
    <?php
    $breadcrumbs = [
        ['label' => 'Orders', 'url' => '/seller/orders'],
        ['label' => 'Order #' . $data['order']['id']]
    ];
    require_once __DIR__ . '/../../components/breadcrumb.php';
    ?>

    <div class="order-detail-layout">

        <div class="order-detail-main">
            <div class="detail-section white-box">
                <div class="section-header-row">
                    <h2 class="section-title">Transaction Status</h2>
                    <span class="status-badge status-<?= strtolower(str_replace('_', '-', $data['order']['status'])) ?>">
                        <?= ucwords(str_replace('_', ' ', $data['order']['status'])) ?>
                    </span>
                </div>
                <div class="order-detail-info">
                    <div class="info-row">
                        <span class="info-label">Order ID:</span>
                        <span class="info-value"><?= $data['order']['id'] ?></span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Purchase Time:</span>
                        <span class="info-value"><?= date('d M Y H:i', strtotime($data['order']['created_at'])) ?></span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Confirmation Time:</span>
                        <span class="info-value"><?= $data['order']['confirmed_at'] ? date('d M Y H:i', strtotime($data['order']['confirmed_at'])) : '-' ?></span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Received Time:</span>
                        <span class="info-value"><?= $data['order']['received_at'] ? date('d M Y H:i', strtotime($data['order']['received_at'])) : '-' ?></span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Store:</span>
                        <span class="info-value"><?= $data['store']['name'] ?></span>
                    </div>
                </div>
            </div>

            <div class="detail-section white-box">
                <h3 class="section-subtitle">Customer Information</h3>
                <div class="customer-info-box">
                    <div class="info-row">
                        <span class="info-label">Name:</span>
                        <span class="info-value"><?= $data['order']['buyer_name'] ?></span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Email:</span>
                        <span class="info-value"><?= $data['order']['buyer_email'] ?></span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Shipping Address:</span>
                        <span class="info-value"><?= $data['order']['buyer_address'] ?></span>
                    </div>
                </div>
            </div>

            <div class="detail-section store-section white-box">
                <div class="store-header">
                    <h3 class="store-name">Ordered Products</h3>
                </div>
                <?php foreach ($data['order']['items'] as $item): ?>
                    <div class="checkout-item">
                        <div class="item-image">
                            <img src="<?= $item['image_path'] ?? '/images/placeholder.png' ?>"
                                 alt="<?= $item['product_name'] ?>">
                        </div>
                        <div class="item-details">
                            <p class="item-name"><?= $item['product_name'] ?></p>
                            <p class="item-quantity">Quantity: <?= $item['quantity'] ?></p>
                        </div>
                        <div class="item-pricing">
                            <p class="item-price">Rp<?= number_format($item['price'], 0, ',', '.') ?></p>
                            <p class="item-subtotal">Rp<?= number_format($item['subtotal'], 0, ',', '.') ?></p>
                        </div>
                    </div>
                <?php endforeach; ?>
            </div>

        </div>

        <div class="order-detail-sidebar sticky-wrapper">
            <?php if ($data['order']['status'] === 'waiting_approval'): ?>
                <div class="status-info-box status-info-waiting">
                    <div class="status-info-icon">⏳</div>
                    <div class="status-info-content">
                        <h3>Waiting for Approval</h3>
                        <p>Please accept or reject this order</p>
                    </div>
                </div>
            <?php elseif ($data['order']['status'] === 'approved'): ?>
                <div class="status-info-box status-info-approved">
                    <div class="status-info-icon">✓</div>
                    <div class="status-info-content">
                        <h3>Order Approved</h3>
                        <p>Please ship the order to customer</p>
                    </div>
                </div>
            <?php elseif ($data['order']['status'] === 'on_delivery'): ?>
                <div class="status-info-box status-info-delivery">
                    <div class="status-info-icon">🚚</div>
                    <div class="status-info-content">
                        <h3>Order in Delivery</h3>
                        <?php if ($data['order']['delivery_time']): ?>
                            <p>Estimated arrival: <strong><?= date('d M Y', strtotime($data['order']['delivery_time'])) ?></strong></p>
                        <?php endif; ?>
                    </div>
                </div>
            <?php elseif ($data['order']['status'] === 'received'): ?>
                <div class="status-info-box status-info-received">
                    <div class="status-info-icon">📦</div>
                    <div class="status-info-content">
                        <h3>Order Completed</h3>
                        <p>Customer has received the order</p>
                    </div>
                </div>
            <?php elseif ($data['order']['status'] === 'rejected'): ?>
                <div class="status-info-box status-info-rejected">
                    <div class="status-info-icon">❌</div>
                    <div class="status-info-content">
                        <h3>Order Rejected</h3>
                        <p>Funds have been refunded to customer</p>
                    </div>
                </div>
            <?php endif; ?>

            <div class="detail-section white-box">
                <h3 class="section-subtitle">Payment Summary</h3>
                <div class="summary-row summary-total">
                    <strong>Total Payment:</strong>
                    <strong class="total-amount">Rp<?= number_format($data['order']['total_amount'], 0, ',', '.') ?></strong>
                </div>

                <?php
                $status = $data['order']['status'];
                ?>

                <div class="detail-actions">
                    <?php if ($status === 'waiting_approval'): ?>
                        <div class="detail-actions-inline">
                            <button class="btn btn-success btn-approve" data-id="<?= $data['order']['id'] ?>">
                                Accept
                            </button>
                            <button class="btn btn-danger btn-reject" data-id="<?= $data['order']['id'] ?>">
                                Reject
                            </button>
                        </div>
                    <?php elseif ($status === 'approved'): ?>
                        <button class="btn btn-primary btn-ship" data-id="<?= $data['order']['id'] ?>">
                            Ship
                        </button>
                    <?php elseif ($status === 'on_delivery'): ?>
                        <button class="btn btn-completed" disabled>
                            Waiting for Order Receipt
                        </button>
                    <?php elseif ($status === 'received'): ?>
                        <button class="btn btn-completed" disabled>
                            Order Completed ✓
                        </button>
                    <?php elseif ($status === 'rejected'): ?>
                        <button class="btn btn-completed" disabled>
                            Funds Refunded
                        </button>
                    <?php endif; ?>
                </div>
            </div>
        </div>

    </div>
</main>
<?php require_once __DIR__ . '/../../components/footer.php'; ?>
