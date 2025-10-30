<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Orders - <?= htmlspecialchars($data['store']['name']) ?></title>
    <link rel="stylesheet" href="/css/base/reset.css">
    <link rel="stylesheet" href="/css/base/variables.css">
    <link rel="stylesheet" href="/css/base/typography.css">
    <link rel="stylesheet" href="/css/components/navbar.css">
    <link rel="stylesheet" href="/css/layouts/container.css">
    <link rel="stylesheet" href="/css/pages/seller-common.css">
    <link rel="stylesheet" href="/css/pages/seller-orders.css">
    <link rel="stylesheet" href="/css/components/modal.css">
</head>
<body>
    <?php include __DIR__ . '/../../components/navbar.php'; ?>

    <div class="container">
        <div class="page-header">
            <h1>Order Management</h1>
        </div>

        <!-- Filter tabs -->
        <div class="order-filters">
            <a href="/seller/orders" class="filter-tab <?= !isset($data['currentStatus']) ? 'active' : '' ?>">
                All Orders
            </a>
            <a href="/seller/orders?status=waiting_approval" class="filter-tab <?= ($data['currentStatus'] ?? '') === 'waiting_approval' ? 'active' : '' ?>">
                Waiting Approval
            </a>
            <a href="/seller/orders?status=approved" class="filter-tab <?= ($data['currentStatus'] ?? '') === 'approved' ? 'active' : '' ?>">
                Approved
            </a>
            <a href="/seller/orders?status=on_delivery" class="filter-tab <?= ($data['currentStatus'] ?? '') === 'on_delivery' ? 'active' : '' ?>">
                On Delivery
            </a>
            <a href="/seller/orders?status=received" class="filter-tab <?= ($data['currentStatus'] ?? '') === 'received' ? 'active' : '' ?>">
                Completed
            </a>
            <a href="/seller/orders?status=rejected" class="filter-tab <?= ($data['currentStatus'] ?? '') === 'rejected' ? 'active' : '' ?>">
                Rejected
            </a>
        </div>

        <?php if (empty($data['orders'])): ?>
            <div class="empty-state">
                <p>No orders found</p>
            </div>
        <?php else: ?>
            <div class="orders-table">
                <table>
                    <thead>
                        <tr>
                            <th>Order ID</th>
                            <th>Customer</th>
                            <th>Amount</th>
                            <th>Status</th>
                            <th>Date</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        <?php foreach ($data['orders'] as $order): ?>
                            <tr>
                                <td>#<?= $order['id'] ?></td>
                                <td><?= htmlspecialchars($order['buyer_name']) ?></td>
                                <td>Rp <?= number_format($order['total_amount'], 0, ',', '.') ?></td>
                                <td>
                                    <span class="status-badge status-<?= $order['status'] ?>">
                                        <?= ucwords(str_replace('_', ' ', $order['status'])) ?>
                                    </span>
                                </td>
                                <td><?= date('d M Y', strtotime($order['created_at'])) ?></td>
                                <td>
                                    <div class="action-buttons">
                                        <a href="/seller/orders/<?= $order['id'] ?>" class="btn-sm">View</a>
                                        
                                        <?php if ($order['status'] === 'waiting_approval'): ?>
                                            <button class="btn-sm btn-success approve-btn" data-id="<?= $order['id'] ?>">
                                                Approve
                                            </button>
                                            <button class="btn-sm btn-danger reject-btn" data-id="<?= $order['id'] ?>">
                                                Reject
                                            </button>
                                        <?php elseif ($order['status'] === 'approved'): ?>
                                            <button class="btn-sm btn-primary ship-btn" data-id="<?= $order['id'] ?>">
                                                Ship
                                            </button>
                                        <?php endif; ?>
                                    </div>
                                </td>
                            </tr>
                        <?php endforeach; ?>
                    </tbody>
                </table>
            </div>
        <?php endif; ?>
    </div>

    <script src="/js/ajax.js"></script>
    <script src="/js/toast.js"></script>
    <script src="/js/seller-orders.js"></script>
</body>
</html>
