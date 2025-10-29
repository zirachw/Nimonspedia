document.addEventListener('DOMContentLoaded', function() {
    initializeCheckout();
});

function initializeCheckout() {
    setupAddressEdit();

    setupCheckoutButton();

    setupModal();
}

function setupAddressEdit() {
    const editBtn = document.getElementById('edit-address-btn');
    const cancelBtn = document.getElementById('cancel-edit-btn');
    const saveBtn = document.getElementById('save-address-btn');
    const addressDisplay = document.getElementById('address-display');
    const addressForm = document.getElementById('address-edit-form');

    if (editBtn) {
        editBtn.addEventListener('click', function() {
            addressDisplay.style.display = 'none';
            addressForm.style.display = 'block';
        });
    }

    if (cancelBtn) {
        cancelBtn.addEventListener('click', function() {
            addressDisplay.style.display = 'block';
            addressForm.style.display = 'none';

            document.getElementById('edit-full-name').value = checkoutData.userFullName;
            document.getElementById('edit-address').value = checkoutData.userAddress;
        });
    }

    if (saveBtn) {
        saveBtn.addEventListener('click', function() {
            const fullName = document.getElementById('edit-full-name').value.trim();
            const address = document.getElementById('edit-address').value.trim();

            if (!fullName || !address) {
                showToast('Nama dan alamat tidak boleh kosong', 'error');
                return;
            }

            const addressNameEl = addressDisplay.querySelector('.address-name strong');
            const addressTextEl = addressDisplay.querySelector('.address-text');
            if (addressNameEl) addressNameEl.textContent = fullName;
            if (addressTextEl) addressTextEl.textContent = address;

            checkoutData.userFullName = fullName;
            checkoutData.userAddress = address;

            addressDisplay.style.display = 'block';
            addressForm.style.display = 'none';

            showToast('Alamat berhasil diperbarui', 'success');
        });
    }
}

function setupCheckoutButton() {
    const checkoutBtn = document.getElementById('checkout-btn');
    const modal = document.getElementById('checkout-modal');

    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', function() {
            if (this.disabled) {
                showToast('Saldo tidak mencukupi. Silakan top-up terlebih dahulu.', 'warning');
                return;
            }
            validateCheckout(function(isValid, errors) {
                if (isValid) {
                    modal.classList.add('show');
                } else {
                    if (errors.length > 0) {
                        showToast(errors[0], 'error');
                    }
                }
            });
        });
    }
}

function setupModal() {
    const modal = document.getElementById('checkout-modal');
    const closeBtn = document.getElementById('close-modal');
    const cancelBtn = document.getElementById('cancel-checkout');
    const confirmBtn = document.getElementById('confirm-checkout');

    if (closeBtn) {
        closeBtn.addEventListener('click', function() {
            modal.classList.remove('show');
        });
    }

    if (cancelBtn) {
        cancelBtn.addEventListener('click', function() {
            modal.classList.remove('show');
        });
    }

    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            modal.classList.remove('show');
        }
    });

    if (confirmBtn) {
        confirmBtn.addEventListener('click', function() {
            processCheckout();
        });
    }
}

function validateCheckout(callback) {
    const errors = [];

    if (checkoutData.currentBalance < checkoutData.grandTotal) {
        errors.push('Saldo tidak mencukupi');
        callback(false, errors);
        return;
    }

    const productElements = document.querySelectorAll('.checkout-item');
    const productIds = Array.from(productElements).map(el => el.getAttribute('data-product-id'));
    if (productIds.length === 0) {
        errors.push('Keranjang kosong');
        callback(false, errors);
        return;
    }

    fetch('/api/validate-checkout', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            product_ids: productIds
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            if (data.deletedProducts && data.deletedProducts.length > 0) {
                errors.push('Beberapa produk sudah tidak tersedia dan akan dihapus dari keranjang');
                callback(false, errors);
            } else if (data.insufficientStock && data.insufficientStock.length > 0) {
                errors.push('Stok beberapa produk tidak mencukupi');
                callback(false, errors);
            } else {
                callback(true, []);
            }
        } else {
            errors.push(data.error || 'Validasi gagal');
            callback(false, errors);
        }
    })
    .catch(error => {
        console.error('Validation error:', error);
        callback(true, []);
    });
}

function processCheckout() {
    const confirmBtn = document.getElementById('confirm-checkout');
    const modal = document.getElementById('checkout-modal');
    confirmBtn.disabled = true;
    confirmBtn.textContent = 'Memproses...';

    fetch('/checkout', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            full_name: checkoutData.userFullName,
            address: checkoutData.userAddress
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            modal.classList.remove('show');
            showToast('Checkout berhasil! Mengarahkan ke halaman pesanan...', 'success');
            const cartCountElement = document.getElementById('cart-count');
            if (cartCountElement) {
                cartCountElement.textContent = '0';
            }
            setTimeout(function() {
                window.location.href = '/orders?success=1';
            }, 1500);
        } else {
            confirmBtn.disabled = false;
            confirmBtn.textContent = 'Ya, Lanjutkan';
            modal.classList.remove('show');
            showToast(data.error || 'Checkout gagal', 'error');
            if (data.error && data.error.includes('balance')) {
                setTimeout(function() {
                    location.reload();
                }, 2000);
            }

            if (data.error && data.error.includes('stock')) {
                setTimeout(function() {
                    location.reload();
                }, 2000);
            }
        }
    })
    .catch(error => {
        console.error('Checkout error:', error);
        confirmBtn.disabled = false;
        confirmBtn.textContent = 'Ya, Lanjutkan';
        modal.classList.remove('show');

        showToast('Terjadi kesalahan saat checkout', 'error');
    });
}

function formatNumber(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
