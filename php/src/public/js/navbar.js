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

    // function updateCartCount() {
    //     const cartBadge = document.getElementById('cart-count');
    //     if (!cartBadge) return;

    //     ajax('/api/cart/productCount', {
    //         method: 'GET',
    //         onSuccess: function(data) {
    //             cartBadge.textContent = data.count || 0;
    //             cartBadge.style.display = data.count > 0 ? 'block' : 'none';
    //         },
    //         onError: function(error) {
    //             console.error('Error fetching cart count:', error);
    //         }
    //     });
    // }

    // if (document.getElementById('cart-count')) {
    //     setInterval(updateCartCount, 30000);
    // }

    // function updateStoreBalance() {
    //     const balanceElement = document.getElementById('store-balance');
    //     if (!balanceElement) return;

    //     ajax('/api/seller/balance', {
    //         method: 'GET',
    //         onSuccess: function(data) {
    //             const formattedBalance = new Intl.NumberFormat('id-ID', {
    //                 style: 'currency',
    //                 currency: 'IDR',
    //                 minimumFractionDigits: 0
    //             }).format(data.balance || 0);
    //             balanceElement.textContent = formattedBalance;
    //         },
    //         onError: function(error) {
    //             console.error('Error fetching store balance:', error);
    //         }
    //     });
    // }

    // if (document.getElementById('store-balance')) {
    //     updateStoreBalance();
    //     setInterval(updateStoreBalance, 30000);
    // }
});
