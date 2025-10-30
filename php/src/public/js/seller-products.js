// Global delete function with modal
let pendingDeleteProductId = null;

function deleteProduct(productId) {
    pendingDeleteProductId = productId;
    const modal = document.getElementById('deleteModal');
    modal.classList.add('show');
}

function closeDeleteModal() {
    const modal = document.getElementById('deleteModal');
    modal.classList.remove('show');
    pendingDeleteProductId = null;
}

async function confirmDelete() {
    if (!pendingDeleteProductId) return;

    const productId = pendingDeleteProductId;
    closeDeleteModal();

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
            // Reload the page to show updated product status
            setTimeout(() => {
                window.location.reload();
            }, 1000);
        } else {
            showToast(result.message || 'Failed to delete product', 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showToast('An error occurred. Please try again.', 'error');
    }
}

// Close modal when clicking outside
window.addEventListener('click', function (event) {
    const modal = document.getElementById('deleteModal');
    if (event.target === modal) {
        closeDeleteModal();
    }
});

document.addEventListener('DOMContentLoaded', function () {
    // Handle product deletion with event listeners (backup)
    const deleteButtons = document.querySelectorAll('.btn-delete');

    deleteButtons.forEach(button => {
        button.addEventListener('click', async function () {
            const productId = this.getAttribute('data-id');
            await deleteProduct(productId);
        });
    });
});
