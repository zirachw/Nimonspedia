// Cart Page JavaScript

document.addEventListener('DOMContentLoaded', function() {
    initializeCart();
});

function initializeCart() {
    // Quantity controls
    setupQuantityControls();

    // Remove item buttons
    setupRemoveButtons();

    // Checkout button
    setupCheckoutButton();

    // Checkboxes for selecting items
    setupCheckboxes();

    // Initialize totals
    updateCartTotals();
}

// Quantity Controls
function setupQuantityControls() {
    // Decrease quantity
    document.querySelectorAll('.quantity-decrease').forEach(btn => {
        btn.addEventListener('click', function() {
            const cartId = this.getAttribute('data-cart-id');
            const input = document.querySelector(`.quantity-input[data-cart-id="${cartId}"]`);
            const currentValue = parseInt(input.value);

            if (currentValue > 1) {
                updateQuantity(cartId, currentValue - 1, input);
            } else if (currentValue === 1) {
                // When quantity is 1 and decrease is clicked, remove the item
                if (confirm('Hapus produk ini dari keranjang?')) {
                    removeItem(cartId);
                }
            }
        });
    });

    // Increase quantity
    document.querySelectorAll('.quantity-increase').forEach(btn => {
        btn.addEventListener('click', function() {
            const cartId = this.getAttribute('data-cart-id');
            const maxStock = parseInt(this.getAttribute('data-max'));
            const input = document.querySelector(`.quantity-input[data-cart-id="${cartId}"]`);
            const currentValue = parseInt(input.value);

            if (currentValue < maxStock) {
                updateQuantity(cartId, currentValue + 1, input);
            } else {
                showToast('Stok tidak mencukupi', 'warning');
            }
        });
    });

    // Direct input change
    document.querySelectorAll('.quantity-input').forEach(input => {
        input.addEventListener('change', function() {
            const cartId = this.getAttribute('data-cart-id');
            const newValue = parseInt(this.value);
            const max = parseInt(this.getAttribute('max'));

            if (newValue <= 0 || isNaN(newValue)) {
                // When user manually enters 0 or negative, remove the item
                if (confirm('Hapus produk ini dari keranjang?')) {
                    removeItem(cartId);
                } else {
                    // If user cancels, reset to 1
                    this.value = 1;
                }
            } else if (newValue > max) {
                this.value = max;
                showToast('Stok tidak mencukupi', 'warning');
                updateQuantity(cartId, max, this);
            } else {
                updateQuantity(cartId, newValue, this);
            }
        });
    });
}

// Update quantity via AJAX
function updateQuantity(cartId, quantity, inputElement) {
    const formData = new FormData();
    formData.append('quantity', quantity);

    fetch(`/cart/update/${cartId}`, {
        method: 'POST',
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            // Update the input value
            inputElement.value = quantity;

            // Update item subtotal
            updateItemSubtotal(cartId);

            // Update cart totals
            updateCartTotals();

            // Update cart count in navbar
            if (data.itemCount !== undefined) {
                updateCartCount(data.itemCount);
            }

            showToast(data.message || 'Jumlah berhasil diperbarui', 'success');
        } else {
            showToast(data.error || 'Gagal memperbarui jumlah', 'error');
            // Revert to previous value
            location.reload();
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showToast('Terjadi kesalahan saat memperbarui jumlah', 'error');
        location.reload();
    });
}

// Update item subtotal display
function updateItemSubtotal(cartId) {
    const cartItem = document.querySelector(`.cart-item[data-cart-id="${cartId}"]`);
    if (!cartItem) return;

    const quantity = parseInt(cartItem.querySelector('.quantity-input').value);
    const priceText = cartItem.querySelector('.cart-item-price').textContent;
    const price = parseInt(priceText.replace(/[^\d]/g, ''));

    const subtotal = quantity * price;
    const subtotalElement = cartItem.querySelector('.item-subtotal-value');
    if (subtotalElement) {
        subtotalElement.textContent = formatNumber(subtotal);
    }
}

// Remove item from cart
function setupRemoveButtons() {
    document.querySelectorAll('.btn-remove').forEach(btn => {
        btn.addEventListener('click', function() {
            const cartId = this.getAttribute('data-cart-id');

            if (confirm('Hapus produk ini dari keranjang?')) {
                removeItem(cartId);
            }
        });
    });
}

function removeItem(cartId) {
    fetch(`/cart/remove/${cartId}`, {
        method: 'POST'
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            // Remove the item from DOM
            const cartItem = document.querySelector(`.cart-item[data-cart-id="${cartId}"]`);
            if (cartItem) {
                cartItem.style.transition = 'opacity 0.3s';
                cartItem.style.opacity = '0';
                setTimeout(() => {
                    cartItem.remove();

                    // Check if cart is empty
                    const remainingItems = document.querySelectorAll('.cart-item');
                    if (remainingItems.length === 0) {
                        location.reload();
                    } else {
                        updateCartTotals();
                    }
                }, 300);
            }

            // Update cart count in navbar
            if (data.itemCount !== undefined) {
                updateCartCount(data.itemCount);
            }

            showToast(data.message || 'Produk dihapus dari keranjang', 'success');
        } else {
            showToast(data.error || 'Gagal menghapus produk', 'error');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showToast('Terjadi kesalahan saat menghapus produk', 'error');
    });
}

// Checkbox selection
function setupCheckboxes() {
    document.querySelectorAll('.item-checkbox').forEach(checkbox => {
        checkbox.addEventListener('change', function() {
            updateCartTotals();
        });
    });
}

// Update cart totals
function updateCartTotals() {
    let total = 0;

    document.querySelectorAll('.cart-item').forEach(item => {
        const checkbox = item.querySelector('.item-checkbox');
        if (checkbox && checkbox.checked) {
            const quantity = parseInt(item.querySelector('.quantity-input').value);
            const priceText = item.querySelector('.cart-item-price').textContent;
            const price = parseInt(priceText.replace(/[^\d]/g, ''));
            total += quantity * price;
        }
    });

    const totalElement = document.getElementById('cart-total');
    if (totalElement) {
        totalElement.textContent = 'Rp' + formatNumber(total);
    }

    // Update checkout button
    const checkedItems = document.querySelectorAll('.item-checkbox:checked').length;
    const checkoutBtn = document.getElementById('checkout-btn');
    if (checkoutBtn) {
        checkoutBtn.textContent = `Beli (${checkedItems})`;
        checkoutBtn.disabled = checkedItems === 0;
    }
}

// Checkout button
function setupCheckoutButton() {
    const checkoutBtn = document.getElementById('checkout-btn');
    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', function() {
            const selectedItems = [];

            document.querySelectorAll('.item-checkbox:checked').forEach(checkbox => {
                const cartItem = checkbox.closest('.cart-item');
                const cartId = cartItem.getAttribute('data-cart-id');
                selectedItems.push(cartId);
            });

            if (selectedItems.length === 0) {
                showToast('Pilih minimal 1 produk untuk checkout', 'warning');
                return;
            }

            // TODO: Implement checkout logic
            // For now, just show a message
            showToast('Fitur checkout sedang dalam pengembangan', 'info');

            // In the future, redirect to checkout page with selected items
            // window.location.href = `/checkout?items=${selectedItems.join(',')}`;
        });
    }
}

// Update cart count in navbar
function updateCartCount(count) {
    const cartCountElement = document.getElementById('cart-count');
    if (cartCountElement) {
        cartCountElement.textContent = count;
    }
}

// Format number with thousands separator
function formatNumber(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
