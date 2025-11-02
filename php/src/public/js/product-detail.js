document.addEventListener('DOMContentLoaded', function() {
    const quantityInput = document.getElementById('quantity');
    const decreaseBtn = document.getElementById('qty-decrease');
    const increaseBtn = document.getElementById('qty-increase');
    const subtotalEl = document.getElementById('subtotal');
    const addToCartBtn = document.getElementById('add-to-cart');

    if (!quantityInput || !addToCartBtn) return;

    const price = parseFloat(quantityInput.dataset.price);
    const maxStock = parseInt(quantityInput.max);
    const productId = parseInt(quantityInput.dataset.productId);

    function updateSubtotal() {
        const qty = parseInt(quantityInput.value) || 1;
        const total = price * qty;
        subtotalEl.textContent = 'Rp ' + formatNumber(total);
    }

    if (decreaseBtn) {
        decreaseBtn.addEventListener('click', () => {
            const currentValue = parseInt(quantityInput.value) || 1;
            if (currentValue > 1) {
                quantityInput.value = currentValue - 1;
                updateSubtotal();
            }
        });
    }

    if (increaseBtn) {
        increaseBtn.addEventListener('click', () => {
            const currentValue = parseInt(quantityInput.value) || 1;
            if (currentValue < maxStock) {
                quantityInput.value = currentValue + 1;
                updateSubtotal();
            }
        });
    }

    quantityInput.addEventListener('change', () => {
        let value = parseInt(quantityInput.value) || 1;
        if (value < 1) value = 1;
        if (value > maxStock) value = maxStock;
        quantityInput.value = value;
        updateSubtotal();
    });

    addToCartBtn.addEventListener('click', function() {
        const quantity = parseInt(quantityInput.value) || 1;

        addToCartBtn.disabled = true;
        addToCartBtn.textContent = 'Adding...';

        const formData = new FormData();
        formData.append('product_id', productId);
        formData.append('quantity', quantity);

        ajax('/api/cart/add', {
            method: 'POST',
            body: formData,
            onSuccess: function(data) {
                showToast(data.message || 'Product added to cart!', 'success');
                if (data.productCount !== undefined) {
                    const cartCountElement = document.getElementById('cart-count');
                    if (cartCountElement) {
                        cartCountElement.textContent = data.productCount;
                        cartCountElement.style.display = data.productCount > 0 ? 'block' : 'none';
                    }
                }
                quantityInput.value = 1;
                updateSubtotal();
                addToCartBtn.disabled = false;
                addToCartBtn.textContent = 'Add to Cart';
            },
            onError: function(error) {
                showToast(error || 'Failed to add product to cart', 'error');
                addToCartBtn.disabled = false;
                addToCartBtn.textContent = 'Add to Cart';
            }
        });
    });
});
