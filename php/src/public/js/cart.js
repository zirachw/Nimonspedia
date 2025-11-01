document.addEventListener('DOMContentLoaded', function() {
    initializeCart();
});

function initializeCart() {
    setupQuantityControls();
    setupRemoveButtons();
    setupCheckoutButton();
    setupCheckboxes();
    updateCartTotals();
}

function setupQuantityControls() {
    document.querySelectorAll('.quantity-decrease').forEach(btn => {
        btn.addEventListener('click', function() {
            const cartId = this.getAttribute('data-cart-id');
            const input = document.querySelector(`.quantity-input[data-cart-id="${cartId}"]`);
            const currentValue = parseInt(input.value);

            if (currentValue > 1) {
                updateQuantity(cartId, currentValue - 1, input);
            } else if (currentValue === 1) {
                if (confirm('Hapus produk ini dari keranjang?')) {
                    removeItem(cartId);
                }
            }
        });
    });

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

    document.querySelectorAll('.quantity-input').forEach(input => {
        input.addEventListener('change', function() {
            const cartId = this.getAttribute('data-cart-id');
            const newValue = parseInt(this.value);
            const max = parseInt(this.getAttribute('max'));

            if (newValue <= 0 || isNaN(newValue)) {
                if (confirm('Hapus produk ini dari keranjang?')) {
                    removeItem(cartId);
                } else {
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
            inputElement.value = quantity;

            updateItemSubtotal(cartId);

            updateCartTotals();

            if (data.productCount !== undefined) {
                updateCartCount(data.productCount);
            }

            showToast(data.message || 'Jumlah berhasil diperbarui', 'success');
        } else {
            showToast(data.error || 'Gagal memperbarui jumlah', 'error');
            location.reload();
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showToast('Terjadi kesalahan saat memperbarui jumlah', 'error');
        location.reload();
    });
}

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
            const cartItem = document.querySelector(`.cart-item[data-cart-id="${cartId}"]`);
            if (cartItem) {
                cartItem.style.transition = 'opacity 0.3s';
                cartItem.style.opacity = '0';
                setTimeout(() => {
                    cartItem.remove();

                    const remainingItems = document.querySelectorAll('.cart-item');
                    if (remainingItems.length === 0) {
                        location.reload();
                    } else {
                        updateCartTotals();
                    }
                }, 300);
            }

            if (data.productCount !== undefined) {
                updateCartCount(data.productCount);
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

function setupCheckboxes() {
    document.querySelectorAll('.item-checkbox').forEach(checkbox => {
        checkbox.addEventListener('change', function() {
            updateCartTotals();
        });
    });
}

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

    const checkedItems = document.querySelectorAll('.item-checkbox:checked').length;
    const checkoutBtn = document.getElementById('checkout-btn');
    if (checkoutBtn) {
        checkoutBtn.textContent = `Beli (${checkedItems})`;
        checkoutBtn.disabled = checkedItems === 0;
    }
}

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

            fetch('/cart/select-items', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ selectedItems: selectedItems })
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    window.location.href = '/checkout';
                } else {
                    showToast(data.error || 'Gagal menyimpan pilihan item', 'error');
                }
            })
            .catch(error => {
                console.error('Error:', error);
                showToast('Terjadi kesalahan', 'error');
            });
        });
    }
}

function updateCartCount(count) {
    const cartCountElement = document.getElementById('cart-count');
    if (cartCountElement) {
        cartCountElement.textContent = count;
        cartCountElement.style.display = count > 0 ? 'block' : 'none';
    }
}
function formatNumber(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
document.addEventListener('topUpSuccess', function(event) {
    console.log("HIT")
    const { newBalance } = event.detail;
    console.log("New Balance:", newBalance);
    const userBalance = document.getElementsByClassName('balance-value');

    if (userBalance) {
        console.log("Updating balance display")
        userBalance[0].textContent = `Rp${newBalance.toLocaleString('id-ID')}`;
    }
});
