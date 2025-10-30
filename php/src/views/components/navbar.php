<?php
$isLoggedIn = isset($_SESSION['user_id']);
$userRole = $_SESSION['user_role'] ?? null;
$isBuyer = $userRole === 'BUYER';
$isSeller = $userRole === 'SELLER';

// Fetch store data for sellers if not already available
if ($isSeller && !isset($data['store'])) {
    require_once __DIR__ . '/../../app/models/Store.php';
    require_once __DIR__ . '/../../app/core/Model.php';
    require_once __DIR__ . '/../../app/core/Database.php';
    
    $storeModel = new Store();
    $store = $storeModel->findByUserId($_SESSION['user_id']);
    if (!isset($data)) {
        $data = [];
    }
    $data['store'] = $store;
}
?>

<nav class="navbar">
    <div class="navbar-container">
        <a href="/" class="navbar-logo">Nimonspedia</a>

        <button class="navbar-toggle" id="navbar-toggle">☰</button>

        <div class="navbar-nav" id="navbar-nav">
            <?php if (!$isLoggedIn): ?>
                <!-- Guest Navigation -->
                <a href="/login" class="navbar-link">Login</a>
                <a href="/register" class="navbar-link">Register</a>

            <?php elseif ($isBuyer): ?>
                <!-- Buyer Navigation -->
                <a href="/" class="navbar-link">Home</a>
                <a href="/cart" class="navbar-link navbar-cart">
                    <span class="cart-icon">🛒</span>
                    <span class="cart-badge" id="cart-count">0</span>
                </a>
                <div class="navbar-balance clickable" onclick="openTopupModal()">
                    <span class="balance-icon">💰</span>
                    <span id="user-balance">Rp 0</span>
                </div>
                <div class="navbar-user">
                    <button class="navbar-user-toggle" id="user-toggle">
                        <span class="user-icon">👤</span>
                        <span><?= htmlspecialchars($_SESSION['full_name'] ?? 'User') ?></span>
                    </button>
                    <div class="navbar-dropdown" id="user-dropdown">
                        <a href="/profile" class="navbar-dropdown-item">Profile</a>
                        <a href="/orders" class="navbar-dropdown-item">Order History</a>
                        <div class="navbar-dropdown-divider"></div>
                        <form action="/logout" method="POST" style="margin: 0;">
                            <button type="submit" class="navbar-dropdown-item" style="width: 100%; text-align: left; background: none; border: none; cursor: pointer; padding: 0.75rem 1rem; font-size: inherit; font-family: inherit; color: inherit;">Logout</button>
                        </form>
                    </div>
                </div>

            <?php elseif ($isSeller): ?>
                <!-- Seller Navigation -->
                <a href="/seller/dashboard" class="navbar-link">Dashboard</a>
                <a href="/seller/products" class="navbar-link">Products</a>
                <a href="/seller/orders" class="navbar-link">Orders</a>
                <div class="navbar-balance clickable" onclick="openTopupModal()">
                    <span class="balance-icon">💰</span>
                    <span id="user-balance">Rp 0</span>
                </div>
                <div class="navbar-user">
                    <button class="navbar-user-toggle" id="seller-toggle">
                        <?php 
                        $store = $data['store'] ?? null;
                        if ($store && !empty($store['logo'])):
                        ?>
                            <img src="<?= htmlspecialchars($store['logo']) ?>" alt="<?= htmlspecialchars($store['name'] ?? 'Store') ?>" class="navbar-avatar">
                        <?php else: ?>
                            <span class="user-icon">🏪</span>
                        <?php endif; ?>
                        <span><?= htmlspecialchars($store['name'] ?? $_SESSION['full_name'] ?? 'My Store') ?></span>
                    </button>
                    <div class="navbar-dropdown" id="seller-dropdown">
                        <a href="/seller/profile" class="navbar-dropdown-item">My Profile</a>
                        <a href="/seller/profile#store" class="navbar-dropdown-item">Store Settings</a>
                        <div class="navbar-dropdown-divider"></div>
                        <form action="/logout" method="POST" style="margin: 0;">
                            <button type="submit" class="navbar-dropdown-item" style="width: 100%; text-align: left; background: none; border: none; cursor: pointer; padding: 0.75rem 1rem; font-size: inherit; font-family: inherit; color: inherit;">Logout</button>
                        </form>
                    </div>
                </div>
            <?php endif; ?>
        </div>
    </div>
</nav>
<script src="/js/navbar.js"></script>
