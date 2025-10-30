// Seller Orders JavaScript

document.addEventListener('DOMContentLoaded', function() {
    // Handle order approval
    const approveButtons = document.querySelectorAll('.approve-btn');
    approveButtons.forEach(button => {
        button.addEventListener('click', async function() {
            const orderId = this.getAttribute('data-id');
            
            if (!confirm('Are you sure you want to approve this order?')) {
                return;
            }

            await handleOrderAction(orderId, 'approve', this);
        });
    });

    // Handle order rejection
    const rejectButtons = document.querySelectorAll('.reject-btn');
    rejectButtons.forEach(button => {
        button.addEventListener('click', async function() {
            const orderId = this.getAttribute('data-id');
            
            if (!confirm('Are you sure you want to reject this order? The buyer will be refunded.')) {
                return;
            }

            await handleOrderAction(orderId, 'reject', this);
        });
    });

    // Handle order shipping
    const shipButtons = document.querySelectorAll('.ship-btn');
    shipButtons.forEach(button => {
        button.addEventListener('click', async function() {
            const orderId = this.getAttribute('data-id');
            
            if (!confirm('Mark this order as shipped?')) {
                return;
            }

            await handleOrderAction(orderId, 'ship', this);
        });
    });
});

async function handleOrderAction(orderId, action, button) {
    const originalText = button.textContent;
    button.disabled = true;
    button.textContent = 'Processing...';

    try {
        const response = await fetch('/seller/orders/' + orderId + '/' + action, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'X-Requested-With': 'XMLHttpRequest'
            },
            body: 'id=' + orderId
        });

        const result = await response.json();

        if (result.success) {
            showToast(result.message, 'success');
            // Reload page after a short delay
            setTimeout(() => {
                window.location.reload();
            }, 1000);
        } else {
            showToast(result.message || 'Failed to process order', 'error');
            button.disabled = false;
            button.textContent = originalText;
        }
    } catch (error) {
        console.error('Error:', error);
        showToast('An error occurred. Please try again.', 'error');
        button.disabled = false;
        button.textContent = originalText;
    }
}
