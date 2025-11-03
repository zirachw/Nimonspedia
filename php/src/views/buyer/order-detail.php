<?php
$title = 'Transaction Details - Nimonspedia';
$styles = ['pages/order', 'pages/checkout', 'components/breadcrumb'];
$additionalJS = ['/js/ajax.js', '/js/toast.js', '/js/orders.js'];
require_once __DIR__ . '/../components/head.php';
require_once __DIR__ . '/../components/navbar.php';
?>

<main class="main-content">
    <?php
    $breadcrumbs = [
        ['label' => 'Transaction List', 'url' => '/orders'],
        ['label' => 'Transaction Details']
    ];
    require_once __DIR__ . '/../components/breadcrumb.php';
    ?>

        <div class="order-detail-layout">
            
            <div class="order-detail-main">
                <div class="detail-section white-box">
                    <div class="section-header-row">
                        <h2 class="section-title">Transaction Status</h2>
                        <span class="status-badge status-<?= strtolower(str_replace('_', '-', $order['status'])) ?>">
                            <?= ucwords(str_replace('_', ' ', $order['status'])) ?>
                        </span>
                    </div>
                    <div class="order-detail-info">
                        <div class="info-row">
                            <span class="info-label">Order ID:</span>
                            <span class="info-value"><?= $order['id'] ?></span>
                        </div>
                        <div class="info-row">
                            <span class="info-label">Purchase Time:</span>
                            <span class="info-value"><?= date('d M Y H:i', strtotime($order['created_at'])) ?></span>
                        </div>
                        <div class="info-row">
                            <span class="info-label">Confirmation Time:</span>
                            <span class="info-value"><?= $order['confirmed_at'] ? date('d M Y H:i', strtotime($order['confirmed_at'])) : '-' ?></span>
                        </div>
                        <div class="info-row">
                            <span class="info-label">Received Time:</span>
                            <span class="info-value"><?= $order['received_at'] ? date('d M Y H:i', strtotime($order['received_at'])) : '-' ?></span>
                        </div>
                        <div class="info-row">
                            <span class="info-label">Store:</span>
                            <span class="info-value"><?= $order['store_name'] ?></span>
                        </div>
                    </div>
                </div>

                <div class="detail-section white-box">
                    <h3 class="section-subtitle">Shipping Address</h3>
                    <div class="address-box">
                        <strong><?= $order['buyer_name'] ?></strong>
                        <p><?= $order['buyer_address'] ?></p>
                    </div>
                </div>

                <div class="detail-section store-section white-box">
                    <div class="store-header">
                        <h3 class="store-name"><?= $order['store_name'] ?></h3>
                    </div>
                    <?php foreach ($orderItems as $item): ?>
                        <div class="checkout-item">
                            <div class="item-image">
                                <img src="<?= $item['product_image'] ?? '/images/placeholder.png' ?>"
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
                <?php if ($order['status'] === 'waiting_approval'): ?>
                    <div class="status-info-box status-info-waiting">
                        <div class="status-info-icon">⏳</div>
                        <div class="status-info-content">
                            <h3>Waiting for Approval</h3>
                            <p>Your order is awaiting seller approval</p>
                        </div>
                    </div>
                <?php elseif ($order['status'] === 'approved'): ?>
                    <div class="status-info-box status-info-approved">
                        <div class="status-info-icon">✓</div>
                        <div class="status-info-content">
                            <h3>Order Approved</h3>
                            <p>Seller has approved your order and will ship soon</p>
                        </div>
                    </div>
                <?php elseif ($order['status'] === 'on_delivery'): ?>
                    <div class="status-info-box status-info-delivery">
                        <div class="status-info-icon">🚚</div>
                        <div class="status-info-content">
                            <h3>Order in Delivery</h3>
                            <?php if ($order['delivery_time']): ?>
                                <?php
                                $deliveryDate = new DateTime($order['delivery_time']);
                                $estimatedArrival = clone $deliveryDate;
                                ?>
                                <p>Estimated arrival time: <strong><?= $estimatedArrival->format('d M Y') ?></strong></p>
                            <?php else: ?>
                                <p>Estimated delivery: 2-3 business days</p>
                            <?php endif; ?>
                        </div>
                    </div>
                <?php elseif ($order['status'] === 'received'): ?>
                    <div class="status-info-box status-info-received">
                        <div class="status-info-icon">📦</div>
                        <div class="status-info-content">
                            <h3>Order Received</h3>
                            <p>Thank you for shopping at Nimonspedia!</p>
                        </div>
                    </div>
                <?php elseif ($order['status'] === 'rejected'): ?>
                    <div class="status-info-box status-info-rejected">
                        <div class="status-info-icon">❌</div>
                        <div class="status-info-content">
                            <h3>Your order was rejected</h3>
                            <a href="#" class="view-rejection-reason" id="view-rejection-reason">View reason</a>
                        </div>
                    </div>
                <?php endif; ?>

                <div class="detail-section white-box">
                    <h3 class="section-subtitle">Payment Summary</h3>
                    <div class="summary-row summary-total">
                        <strong>Total Payment:</strong>
                        <strong class="total-amount">Rp<?= number_format($order['total_amount'], 0, ',', '.') ?></strong>
                    </div>

                    <?php
                    $canConfirm = false;
                    $isCompleted = $order['status'] === 'received';
                    $isRejected = $order['status'] === 'rejected';
                    $isOnDelivery = $order['status'] === 'on_delivery';

                    if ($order['delivery_time'] && $isOnDelivery) {
                        $deliveryDate = new DateTime($order['delivery_time']);
                        $currentDate = new DateTime();
                        $canConfirm = $currentDate >= $deliveryDate;
                    }

                    $btnClass = 'btn-primary';
                    $btnText = 'Confirm Receipt';
                    if ($isCompleted) {
                        $btnClass = 'btn-completed';
                        $btnText = 'Order Completed ✓';
                    } elseif ($isRejected) {
                        $btnClass = 'btn-completed';
                        $btnText = 'Funds Refunded';
                    }
                    ?>

                    <div class="detail-actions">
                        <button
                            class="btn <?= $btnClass ?> btn-large confirm-btn"
                            data-order-id="<?= $order['id'] ?>"
                            data-delivery-time="<?= $order['delivery_time'] ? date('Y-m-d H:i:s', strtotime($order['delivery_time'])) : '' ?>"
                            <?= (!$canConfirm && !$isCompleted && !$isRejected) ? 'disabled' : '' ?>
                            <?= ($isCompleted || $isRejected) ? 'disabled' : '' ?>
                        >
                            <?= $btnText ?>
                        </button>
                    </div>
                </div>
            </div>

        </div>
</main>

<div class="modal" id="confirm-modal">
    <div class="modal-content">
        <div class="modal-header">
            <h3>Confirm Receipt</h3>
        </div>
        <div class="modal-body">
            <p>Are you sure you have received this order?</p>
            <p class="modal-note">Funds will be transferred to the seller after confirmation.</p>
        </div>
        <div class="modal-footer" style="border-top: none; padding-top: 0;">
            <button class="btn btn-secondary" id="cancel-confirm">Cancel</button>
            <button class="btn btn-primary" id="confirm-received">Yes, Received</button>
        </div>
    </div>
</div>

<div class="modal" id="rejection-modal">
    <div class="modal-content">
        <div class="modal-body">
            <div class="rejection-modal-content">
                <div class="rejection-icon-large">❌</div>
                <?php if (!empty($order['reject_reason'])): ?>
                    <div class="rejection-reason-box">
                        <strong>Reason from Seller:</strong>
                        <p class="rejection-reason-text"><?= htmlspecialchars($order['reject_reason']) ?></p>
                    </div>
                <?php endif; ?>
                <p class="rejection-message">Funds of <strong>Rp<?= number_format($order['total_amount'], 0, ',', '.') ?></strong> have been refunded to your balance.</p>
                <p class="rejection-note">If you have questions, please contact the seller.</p>
            </div>
            <div class="modal-footer-centered">
                <button class="btn btn-primary" id="close-rejection-btn">Understood</button>
            </div>
        </div>
    </div>
</div>

<?php require_once __DIR__ . '/../components/footer.php'; ?>
