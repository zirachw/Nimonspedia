// Seller Products JavaScript

document.addEventListener('DOMContentLoaded', function() {
    // Handle product deletion
    const deleteButtons = document.querySelectorAll('.btn-delete');
    
    deleteButtons.forEach(button => {
        button.addEventListener('click', async function() {
            const productId = this.getAttribute('data-id');
            
            if (!confirm('Are you sure you want to delete this product?')) {
                return;
            }

            try {
                const response = await fetch('/seller/products/' + productId + '/delete', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded',
                        'X-Requested-With': 'XMLHttpRequest'
                    },
                    body: 'id=' + productId
                });

                const result = await response.json();

                if (result.success) {
                    showToast('Product deleted successfully!', 'success');
                    // Remove the product card from DOM
                    setTimeout(() => {
                        this.closest('.product-card').remove();
                    }, 500);
                } else {
                    showToast(result.message || 'Failed to delete product', 'error');
                }
            } catch (error) {
                console.error('Error:', error);
                showToast('An error occurred. Please try again.', 'error');
            }
        });
    });
});
