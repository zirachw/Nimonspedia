let checkoutData = {};

document.addEventListener('DOMContentLoaded', function() {
    const mainContent = document.querySelector('.main-content');
    if (mainContent) {
        checkoutData = {
            userId: parseInt(mainContent.dataset.userId),
            currentBalance: parseFloat(mainContent.dataset.currentBalance),
            grandTotal: parseFloat(mainContent.dataset.grandTotal),
            userFullName: mainContent.dataset.userFullname,
            userAddress: mainContent.dataset.userAddress
        };
    }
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

    ajax('/api/validate-checkout', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            product_ids: productIds
        }),
        onSuccess: function(data) {
            if (data.deletedProducts && data.deletedProducts.length > 0) {
                errors.push('Beberapa produk sudah tidak tersedia dan akan dihapus dari keranjang');
                callback(false, errors);
            } else if (data.insufficientStock && data.insufficientStock.length > 0) {
                errors.push('Stok beberapa produk tidak mencukupi');
                callback(false, errors);
            } else {
                callback(true, []);
            }
        },
        onError: function(error) {
            callback(true, []);
        }
    });
}

function processCheckout() {
    const confirmBtn = document.getElementById('confirm-checkout');
    const modal = document.getElementById('checkout-modal');
    confirmBtn.disabled = true;
    confirmBtn.textContent = 'Memproses...';

    ajax('/checkout', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            full_name: checkoutData.userFullName,
            address: checkoutData.userAddress
        }),
        onSuccess: function(data) {
            modal.classList.remove('show');
            showToast('Checkout berhasil! Mengarahkan ke halaman pesanan...', 'success');
            const cartCountElement = document.getElementById('cart-count');
            if (cartCountElement) {
                cartCountElement.textContent = '0';
            }
            setTimeout(function() {
                window.location.href = '/orders?success=1';
            }, 1500);
        },
        onError: function(error) {
            confirmBtn.disabled = false;
            confirmBtn.textContent = 'Ya, Lanjutkan';
            modal.classList.remove('show');
            showToast(error || 'Checkout gagal', 'error');
            if (error && (error.includes('balance') || error.includes('stock'))) {
                setTimeout(function() {
                    location.reload();
                }, 2000);
            }
        }
    });
}
