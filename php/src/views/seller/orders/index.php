<?php
$title = 'Orders - ' . $data['store']['name'];
$styles = ['pages/order', 'pages/orders-seller', 'components/empty-state', 'components/pagination'];
$additionalJS = ['/js/ajax.js', '/js/toast.js', '/js/seller-orders.js'];
require_once __DIR__ . '/../../components/head.php';
require_once __DIR__ . '/../../components/navbar.php';
?>

<main class="main-content">
        <h1 class="page-title">Order Management</h1>

        <div class="filter-search-container">
            <div class="status-tabs">
                <button class="status-tab <?= empty($currentStatus) ? 'active' : '' ?>" data-status="">
                    All Orders
                </button>
                <button class="status-tab <?= $currentStatus === 'waiting_approval' ? 'active' : '' ?>" data-status="waiting_approval">
                    Waiting Approval
                </button>
                <button class="status-tab <?= $currentStatus === 'approved' ? 'active' : '' ?>" data-status="approved">
                    Approved
                </button>
                <button class="status-tab <?= $currentStatus === 'on_delivery' ? 'active' : '' ?>" data-status="on_delivery">
                    On Delivery
                </button>
                <button class="status-tab <?= $currentStatus === 'received' ? 'active' : '' ?>" data-status="received">
                    Received
                </button>
                <button class="status-tab <?= $currentStatus === 'rejected' ? 'active' : '' ?>" data-status="rejected">
                    Rejected
                </button>
            </div>

            <div class="order-search">
                <input
                    type="text"
                    id="order-search-input"
                    placeholder="Search by Order ID or Buyer Name..."
                    value=""
                >
            </div>
        </div>

        <?php if (!empty($data['orders'])): ?>
            <?php
            $currentLimit = $data['limit'] ?? 10;
            $orders = $data['orders'] ?? [];
            $pagination = $data['pagination'];
            $totalOrders = $pagination['total'] ?? count($orders);
            require_once __DIR__ . '/../../components/results-info.php';
            ?>
        <?php endif; ?>

        <?php if (empty($data['orders'])): ?>
            <div class="empty-state white-box">
                <div class="empty-state-icon">📦</div>
                <?php
                $emptyMessages = [
                    'waiting_approval' => 'No orders waiting for approval',
                    'approved' => 'No approved orders yet',
                    'on_delivery' => 'No orders currently on delivery',
                    'received' => 'No completed orders yet',
                    'rejected' => 'No rejected orders'
                ];
                $currentStatus = $data['currentStatus'] ?? null;
                $message = $emptyMessages[$currentStatus] ?? 'No orders found';
                ?>
                <h3><?= $message ?></h3>
                <p>Orders will appear here when customers make purchases</p>
            </div>
        <?php else: ?>
            <div class="orders-table white-box">
                <table>
                    <thead>
                        <tr>
                            <th>Order ID</th>
                            <th>Date</th>
                            <th>Buyer</th>
                            <th>Product List</th>
                            <th>Amount</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        <?php foreach ($data['orders'] as $order): ?>
                            <tr>
                                <td>#<?= $order['id'] ?></td>
                                <td><?= date('d M Y', strtotime($order['created_at'])) ?></td>
                                <td><?= $order['buyer_name'] ?></td>
                                <td>
                                    <div class="product-list">
                                        <?php if (!empty($order['items'])): ?>
                                            <?php foreach ($order['items'] as $index => $item): ?>
                                                <?php if ($index < 2): ?>
                                                    <div class="product-item-small">
                                                        <?= $item['product_name'] ?> (×<?= $item['quantity'] ?>)
                                                    </div>
                                                <?php endif; ?>
                                            <?php endforeach; ?>
                                            <?php if (count($order['items']) > 2): ?>
                                                <div class="product-more">
                                                    +<?= count($order['items']) - 2 ?> more
                                                </div>
                                            <?php endif; ?>
                                        <?php endif; ?>
                                    </div>
                                </td>
                                <td>Rp <?= number_format($order['total_amount'], 0, ',', '.') ?></td>
                                <td>
                                    <span class="status-badge status-<?= strtolower(str_replace('_', '-', $order['status'])) ?>">
                                        <?= ucwords(str_replace('_', ' ', $order['status'])) ?>
                                    </span>
                                </td>
                                <td>
                                    <div class="action-buttons">
                                        <button href="/seller/orders/<?= $order['id'] ?>" class="btn btn-primary">View</button>
                                        
                                        <?php if ($order['status'] === 'waiting_approval'): ?>
                                            <button class="btn btn-success approve-btn" data-id="<?= $order['id'] ?>">
                                                Approve
                                            </button>
                                            <button class="btn btn-danger reject-btn" data-id="<?= $order['id'] ?>">
                                                Reject
                                            </button>
                                        <?php elseif ($order['status'] === 'approved'): ?>
                                            <button class="btn btn-primary ship-btn" data-id="<?= $order['id'] ?>">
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

        <?php if (($pagination['totalPages'] ?? 1) > 1): ?>
            <?php require_once __DIR__ . '/../../components/pagination.php'; ?>
        <?php endif; ?>
</main>
<?php require_once __DIR__ . '/../../components/footer.php'; ?>
</body>
</html>
