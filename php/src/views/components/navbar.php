<?php
$isLoggedIn = isset($_SESSION['user_id']);
$userRole = $_SESSION['user_role'] ?? null;
$isBuyer = $userRole === 'BUYER';
$isSeller = $userRole === 'SELLER';
$isAdmin = $userRole === 'ADMIN';

$cartCount = 0;
$userBalance = 0;
if ($isLoggedIn && $isBuyer) {
    $userModel = new User();
    $user = $userModel->find($_SESSION['user_id']);
    $cartModel = new Cart();
    $cartCount = $cartModel->getDistinctProductCount($_SESSION['user_id']);
    if ($user) {
        $userBalance = $user['balance'] ?? 0;
    }
}


$navbarStore = null;
$storeBalance = 0;
if ($isSeller) {
    require_once __DIR__ . '/../../app/models/Store.php';
    require_once __DIR__ . '/../../app/core/Model.php';
    require_once __DIR__ . '/../../app/core/Database.php';

    $storeModel = new Store();
    $navbarStore = $storeModel->findByUserId($_SESSION['user_id']);
    if ($navbarStore) {
        $storeBalance = $navbarStore['balance'] ?? 0;
    }
}

$auctionEnabled = true;
$chatEnabled = true;
$checkoutEnabled = true;
if ($isLoggedIn) {
    $featureFlagModel = new FeatureFlag();
    $auctionEnabled = $featureFlagModel->isEnabled('auction_enabled', $_SESSION['user_id']);
    $chatEnabled = $featureFlagModel->isEnabled('chat_enabled', $_SESSION['user_id']);
    $checkoutEnabled = $featureFlagModel->isEnabled('checkout_enabled', $_SESSION['user_id']);
}
?>

<a href="#main-content" class="skip-link">Skip to main content</a>
<nav class="navbar">
    <div class="navbar-container">
        <a href="/" class="navbar-logo">
            <img src="/assets/nimonspedia.png" alt="" class="navbar-logo-img">
            <span>Nimonspedia</span>
        </a>

        <button class="navbar-toggle" id="navbar-toggle">☰</button>

        <div class="navbar-nav" id="navbar-nav">
            <?php if (!$isLoggedIn): ?>
                <a href="/login" class="navbar-link">Login</a>
                <a href="/register" class="navbar-link">Register</a>

            <?php elseif ($isBuyer): ?>
                <a href="/" class="navbar-link">Home</a>
                <?php if ($auctionEnabled): ?>
                <a href="/react/auctions" class="navbar-link">Auction</a>
                <?php endif; ?>
                <?php if ($chatEnabled): ?>
                <a href="/react/chat" class="navbar-link">Chat</a>
                <?php endif; ?>
                <?php if ($checkoutEnabled): ?>
                <a href="/cart" class="navbar-link navbar-cart">
                    <span class="cart-icon">🛒</span>
                    <span class="cart-badge" id="cart-count" style="display: <?= $cartCount > 0 ? 'block' : 'none' ?>;">
                        <?= $cartCount?>
                    </span>
                </a>
                <?php endif; ?>
                <div class="navbar-balance clickable" onclick="openTopupModal()">
                    <span class="balance-icon">💰</span>
                    <span id="user-balance">Rp<?= number_format($userBalance, 0, ',', '.') ?></span>
                </div>
                <div class="navbar-user">
                    <button class="navbar-user-toggle" id="user-toggle">
                        <span class="user-icon">👤</span>
                        <span>User</span>
                    </button>
                    <div class="navbar-dropdown" id="user-dropdown">
                        <a href="/profile" class="navbar-dropdown-item">Profile</a>
                        <a href="/orders" class="navbar-dropdown-item">Order History</a>
                        <div class="navbar-dropdown-divider"></div>
                        <form action="/api/logout" method="POST" style="margin: 0;">
                            <button type="submit" class="navbar-dropdown-item" style="width: 100%; text-align: left; background: none; border: none; cursor: pointer; padding: 0.75rem 1rem; font-size: inherit; font-family: inherit; color: inherit;">Logout</button>
                        </form>
                    </div>
                </div>

            <?php elseif ($isSeller): ?>
                <a href="/seller/dashboard" class="navbar-link">Dashboard</a>
                <a href="/seller/products" class="navbar-link">Products</a>
                <a href="/seller/orders" class="navbar-link">Orders</a>
                <?php if ($auctionEnabled): ?>
                <a href="/react/auctions" class="navbar-link">Lelang</a>
                <?php endif; ?>
                <?php if ($chatEnabled): ?>
                <a href="/react/chat" class="navbar-link">Chat</a>
                <?php endif; ?>
                <div class="navbar-balance">
                    <span class="balance-icon">💰</span>
                    <span id="store-balance">Rp<?= number_format($storeBalance, 0, ',', '.') ?></span>
                </div>
                <div class="navbar-user">
                    <button class="navbar-user-toggle" id="seller-toggle">
                        <?php
                        if ($navbarStore && !empty($navbarStore['logo'])):
                        ?>
                            <img src="<?= $navbarStore['logo'] ?>" alt="<?= htmlspecialchars($navbarStore['name'] ?? 'Store logo') ?>" class="navbar-avatar" onerror="this.onerror=null; this.src='/assets/logo-placeholder.png';">
                        <?php else: ?>
                            <span class="user-icon">🏪</span>
                        <?php endif; ?>
                        <span><?= 'My Store' ?></span>
                    </button>
                    <div class="navbar-dropdown" id="seller-dropdown">
                        <a href="/seller/profile" class="navbar-dropdown-item">My Profile</a>
                        <a href="/seller/profile#store" class="navbar-dropdown-item">Store Settings</a>
                        <div class="navbar-dropdown-divider"></div>
                        <form action="/api/logout" method="POST" style="margin: 0;">
                            <button type="submit" class="navbar-dropdown-item" style="width: 100%; text-align: left; background: none; border: none; cursor: pointer; padding: 0.75rem 1rem; font-size: inherit; font-family: inherit; color: inherit;">Logout</button>
                        </form>
                    </div>
                </div>

            <?php elseif ($isAdmin): ?>
                <a href="/react/admin/dashboard" class="navbar-link">Dashboard</a>
                <a href="/react/admin/reviews" class="navbar-link">Reviews</a>
                <div class="navbar-user">
                    <button class="navbar-user-toggle" id="admin-toggle">
                        <span class="user-icon">⚙️</span>
                        <span>Admin</span>
                    </button>
                    <div class="navbar-dropdown" id="admin-dropdown">
                        <form action="/api/logout" method="POST" style="margin: 0;">
                            <button type="submit" class="navbar-dropdown-item" style="width: 100%; text-align: left; background: none; border: none; cursor: pointer; padding: 0.75rem 1rem; font-size: inherit; font-family: inherit; color: inherit;">Logout</button>
                        </form>
                    </div>
                </div>
            <?php endif; ?>
        </div>
    </div>
</nav>
<script src="/js/navbar.js"></script>

<?php if (isset($_SESSION['user_role']) && $_SESSION['user_role'] === 'BUYER'): ?>
    <?php require_once __DIR__ . '/../components/topup-modal.php'; ?>
<?php endif; ?>

<?php if ($isLoggedIn): ?>
    <link rel="stylesheet" href="/css/components/push-notification-prompt.css">
    <script src="/js/push-notification-prompt.js"></script>
<?php endif; ?>