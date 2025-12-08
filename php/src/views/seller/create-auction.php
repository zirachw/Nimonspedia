<?php
$title = 'Create Auction - Nimonspedia';
$styles = ['components/toast', 'components/modal', 'pages/create-auction'];
$additionalJS = ['/js/toast.js', '/js/seller-auction.js'];
require_once __DIR__ . '/../components/head.php';
require_once __DIR__ . '/../components/navbar.php';
?>

<main class="main-content">
    <div class="create-auction-container">
        <div class="page-header">
            <h1 class="page-title">Create New Auction</h1>
            <p class="page-subtitle">Start a live auction for one of your products</p>
        </div>

        <div class="create-auction-card">
            <form id="auction-form" class="auction-form">
                <div class="form-group">
                    <label for="product_id" class="form-label required">Select Product</label>
                    <select id="product_id" name="product_id" class="form-input" required>
                        <option value="">Choose a product to auction...</option>
                        <?php foreach ($products as $product): ?>
                            <?php if ($product['stock'] > 0): ?>
                                <option value="<?= $product['id'] ?>" 
                                        data-price="<?= $product['price'] ?>"
                                        data-stock="<?= $product['stock'] ?>">
                                    <?= htmlspecialchars($product['name']) ?> 
                                    (Stock: <?= $product['stock'] ?>, Price: Rp<?= number_format($product['price'], 0, ',', '.') ?>)
                                </option>
                            <?php endif; ?>
                        <?php endforeach; ?>
                    </select>
                    <small class="form-help">Only products with available stock can be auctioned</small>
                </div>

                <div class="form-row">
                    <div class="form-group">
                        <label for="quantity" class="form-label required">Quantity</label>
                        <input 
                            type="number" 
                            id="quantity" 
                            name="quantity" 
                            class="form-input" 
                            min="1" 
                            value="1"
                            required
                        >
                        <small class="form-help" id="quantity-help">Available stock: -</small>
                    </div>

                    <div class="form-group">
                        <label for="starting_price" class="form-label required">Starting Price (Rp)</label>
                        <input 
                            type="number" 
                            id="starting_price" 
                            name="starting_price" 
                            class="form-input" 
                            min="1000" 
                            step="1000"
                            placeholder="e.g., 100000"
                            required
                        >
                        <small class="form-help">Recommended: 70-90% of product price</small>
                    </div>
                </div>

                <div class="form-row">
                    <div class="form-group">
                        <label for="min_increment" class="form-label required">Minimum Bid Increment (Rp)</label>
                        <input 
                            type="number" 
                            id="min_increment" 
                            name="min_increment" 
                            class="form-input" 
                            min="1000" 
                            step="1000"
                            value="1000"
                            placeholder="e.g., 5000"
                            required
                        >
                        <small class="form-help">Minimum amount each bid must increase</small>
                    </div>

                    <div class="form-group">
                        <label for="duration" class="form-label required">Duration</label>
                        <div class="duration-input-wrapper">
                            <input 
                                type="number" 
                                id="duration" 
                                name="duration" 
                                class="form-input duration-number" 
                                min="1" 
                                value="30"
                                placeholder="e.g., 30"
                                required
                            >
                            <select id="duration_unit" name="duration_unit" class="form-input duration-unit" required>
                                <option value="minutes" selected>minutes</option>
                                <option value="hours">hours</option>
                                <option value="days">days</option>
                            </select>
                        </div>
                        <small class="form-help">How long the auction will run</small>
                    </div>
                </div>

                <div class="form-group">
                    <label for="start_time" class="form-label">Schedule Start Time (Optional)</label>
                    <input 
                        type="datetime-local" 
                        id="start_time" 
                        name="start_time" 
                        class="form-input"
                    >
                    <small class="form-help">Leave empty to start immediately. Schedule a future start time to delay the auction.</small>
                </div>

                <div class="alert alert-info">
                    <strong>Important Rules:</strong>
                    <ul>
                        <li>You can only have 1 active auction at a time</li>
                        <li>Auction can be cancelled only if there are no bids yet</li>
                        <li>Product quantity will be reserved during auction</li>
                        <li>If auction ends with a winner, order will be automatically created</li>
                        <li>Winner must complete payment within 24 hours</li>
                    </ul>
                </div>

                <div class="form-actions">
                    <a href="/seller/products" class="btn btn-secondary">Cancel</a>
                    <button type="submit" class="btn btn-primary" id="submit-btn">
                        Start Auction
                    </button>
                </div>
            </form>
        </div>
    </div>
</main>

<!-- Confirmation Modal -->
<div id="confirmModal" class="modal">
    <div class="modal-content" style="max-width: 500px;">
        <div class="modal-header">
            <h2>Confirm Auction Creation</h2>
        </div>
        <div class="modal-body">
            <p style="margin-bottom: 20px; color: #666;">Please review the auction details before starting:</p>
            <div class="confirmation-details">
                <div class="detail-row">
                    <span class="detail-label">Product:</span>
                    <span class="detail-value" id="confirm-product">-</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Quantity:</span>
                    <span class="detail-value" id="confirm-quantity">-</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Starting Price:</span>
                    <span class="detail-value" id="confirm-price">-</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Min Increment:</span>
                    <span class="detail-value" id="confirm-increment">-</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Duration:</span>
                    <span class="detail-value" id="confirm-duration">-</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Starts At:</span>
                    <span class="detail-value" id="confirm-start-time">-</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Ends At:</span>
                    <span class="detail-value" id="confirm-end-time">-</span>
                </div>
            </div>
        </div>
        <div class="modal-footer">
            <button type="button" class="btn btn-secondary" onclick="closeConfirmModal()">Cancel</button>
            <button type="button" class="btn btn-primary" id="confirm-submit-btn" onclick="confirmAuctionCreation()">Start Auction</button>
        </div>
    </div>
</div>

<?php require_once __DIR__ . '/../components/footer.php'; ?>
