document.addEventListener('DOMContentLoaded', function() {
    const navbarToggle = document.getElementById('navbar-toggle');
    const navbarNav = document.getElementById('navbar-nav');
    const userToggle = document.getElementById('user-toggle');
    const userDropdown = document.getElementById('user-dropdown');
    const sellerToggle = document.getElementById('seller-toggle');
    const sellerDropdown = document.getElementById('seller-dropdown');

    if (navbarToggle) {
        navbarToggle.addEventListener('click', function() {
            navbarNav.classList.toggle('show');
        });
    }

    if (userToggle && userDropdown) {
        userToggle.addEventListener('click', function(e) {
            e.stopPropagation();
            userDropdown.classList.toggle('show');
        });

        document.addEventListener('click', function(e) {
            if (!userToggle.contains(e.target) && !userDropdown.contains(e.target)) {
                userDropdown.classList.remove('show');
            }
        });
    }

    if (sellerToggle && sellerDropdown) {
        sellerToggle.addEventListener('click', function(e) {
            e.stopPropagation();
            sellerDropdown.classList.toggle('show');
        });

        document.addEventListener('click', function(e) {
            if (!sellerToggle.contains(e.target) && !sellerDropdown.contains(e.target)) {
                sellerDropdown.classList.remove('show');
            }
        });
    }

    const navLinks = navbarNav ? navbarNav.querySelectorAll('.navbar-link') : [];
    navLinks.forEach(link => {
        link.addEventListener('click', function() {
            if (window.innerWidth <= 480) {
                navbarNav.classList.remove('show');
            }
        });
    });

    async function updateCartCount() {
        const cartBadge = document.getElementById('cart-count');
        if (!cartBadge) return;

        try {
            const response = await fetch('/api/cart/productCount');
            if (response.ok) {
                const data = await response.json();
                console.log('Cart count response:', data);
                cartBadge.textContent = data.count || 0;
                cartBadge.style.display = data.count > 0 ? 'block' : 'none';
            }
        } catch (error) {
            console.error('Error fetching cart count:', error);
        }
    }
    // update cart count on page load and periodically
    if (document.getElementById('cart-count')) {
        updateCartCount();
        setInterval(updateCartCount, 30000);
    }

    // update store balance (for seller role)
    async function updateStoreBalance() {
        const balanceElement = document.getElementById('store-balance');
        if (!balanceElement) return;

        try {
            const response = await fetch('/api/seller/balance');
            if (response.ok) {
                const data = await response.json();
                const formattedBalance = new Intl.NumberFormat('id-ID', {
                    style: 'currency',
                    currency: 'IDR',
                    minimumFractionDigits: 0
                }).format(data.balance || 0);
                balanceElement.textContent = formattedBalance;
            }
        } catch (error) {
            console.error('Error fetching store balance:', error);
        }
    }

    // update store balance on page load and periodically
    if (document.getElementById('store-balance')) {
        updateStoreBalance();
        setInterval(updateStoreBalance, 30000);
    }
});
