document.addEventListener('DOMContentLoaded', function() {
    const navbarToggle = document.getElementById('navbar-toggle');
    const navbarNav = document.getElementById('navbar-nav');
    const userToggle = document.getElementById('user-toggle');
    const userDropdown = document.getElementById('user-dropdown');

    // Mobile menu toggle
    if (navbarToggle) {
        navbarToggle.addEventListener('click', function() {
            navbarNav.classList.toggle('show');
        });
    }

    // User dropdown toggle
    if (userToggle && userDropdown) {
        userToggle.addEventListener('click', function(e) {
            e.stopPropagation();
            userDropdown.classList.toggle('show');
        });

        // Close dropdown when clicking outside
        document.addEventListener('click', function(e) {
            if (!userToggle.contains(e.target) && !userDropdown.contains(e.target)) {
                userDropdown.classList.remove('show');
            }
        });
    }

    // Close mobile menu when clicking a link
    const navLinks = navbarNav ? navbarNav.querySelectorAll('.navbar-link') : [];
    navLinks.forEach(link => {
        link.addEventListener('click', function() {
            if (window.innerWidth <= 480) {
                navbarNav.classList.remove('show');
            }
        });
    });

    // Update cart count (for buyer role)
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
    // Update cart count on page load and periodically
    if (document.getElementById('cart-count')) {
        updateCartCount();
        setInterval(updateCartCount, 30000); // Update every 30 seconds
    }
});
