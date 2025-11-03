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
});
