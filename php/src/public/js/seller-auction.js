document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('auction-form');
    const productSelect = document.getElementById('product_id');
    const quantityInput = document.getElementById('quantity');
    const startingPriceInput = document.getElementById('starting_price');
    const minIncrementInput = document.getElementById('min_increment');
    const durationInput = document.getElementById('duration');
    const durationUnitSelect = document.getElementById('duration_unit');
    const startTimeInput = document.getElementById('start_time');
    const preview = document.getElementById('auction-preview');
    const submitBtn = document.getElementById('submit-btn');
    const quantityHelp = document.getElementById('quantity-help');

    // Set minimum datetime to now
    if (startTimeInput) {
        const now = new Date();
        // Add 5 minutes buffer to ensure future time
        now.setMinutes(now.getMinutes() + 5);
        const minDateTime = now.toISOString().slice(0, 16);
        startTimeInput.min = minDateTime;
    }

    // Update quantity constraint based on selected product
    productSelect?.addEventListener('change', (e) => {
        const selectedOption = e.target.options[e.target.selectedIndex];
        const productPrice = selectedOption.getAttribute('data-price');
        const productStock = selectedOption.getAttribute('data-stock');
        
        if (productStock) {
            quantityInput.max = productStock;
            quantityHelp.textContent = `Available stock: ${productStock}`;
            
            // Reset quantity if it exceeds stock
            if (parseInt(quantityInput.value) > parseInt(productStock)) {
                quantityInput.value = productStock;
            }
        }
        
        if (productPrice) {
            // Suggest 80% of product price as starting price
            const suggestedPrice = Math.floor(productPrice * 0.7 / 1000) * 1000;
            startingPriceInput.value = suggestedPrice;
            
            const suggestedIncrement = Math.max(1000, Math.floor(productPrice * 0.01 / 1000) * 1000);
            minIncrementInput.value = suggestedIncrement;
        }
        
        updatePreview();
    });

    // Helper function to convert duration to minutes
    function convertToMinutes(value, unit) {
        const val = parseInt(value);
        switch(unit) {
            case 'minutes': return val;
            case 'hours': return val * 60;
            case 'days': return val * 24 * 60;
            default: return val;
        }
    }

    // Update preview when inputs change
    const updatePreview = () => {
        if (!preview) return; // Guard clause if preview element doesn't exist
        
        const selectedProduct = productSelect.options[productSelect.selectedIndex];
        const productName = selectedProduct?.text?.split('(')[0]?.trim() || '-';
        const quantity = quantityInput.value;
        const startingPrice = startingPriceInput.value;
        const minIncrement = minIncrementInput.value;
        const duration = durationInput.value;
        const durationUnit = durationUnitSelect.value;
        const scheduledStartTime = startTimeInput?.value;

        if (productSelect.value && quantity && startingPrice && minIncrement && duration) {
            preview.style.display = 'block';
            
            const previewProduct = document.getElementById('preview-product');
            const previewQuantity = document.getElementById('preview-quantity');
            const previewPrice = document.getElementById('preview-price');
            const previewIncrement = document.getElementById('preview-increment');
            const previewDuration = document.getElementById('preview-duration');
            const previewEndTime = document.getElementById('preview-end-time');
            
            if (previewProduct) previewProduct.textContent = productName;
            if (previewQuantity) previewQuantity.textContent = quantity + ' pcs';
            if (previewPrice) previewPrice.textContent = 
                'Rp' + new Intl.NumberFormat('id-ID').format(startingPrice);
            if (previewIncrement) previewIncrement.textContent = 
                'Rp' + new Intl.NumberFormat('id-ID').format(minIncrement);
            if (previewDuration) previewDuration.textContent = 
                duration + ' ' + durationUnit;
            
            // Calculate start and end times
            const durationMinutes = convertToMinutes(duration, durationUnit);
            let startTime;
            
            if (scheduledStartTime) {
                startTime = new Date(scheduledStartTime);
            } else {
                startTime = new Date();
            }
            
            const endTime = new Date(startTime.getTime() + durationMinutes * 60000);
            if (previewEndTime) previewEndTime.textContent = 
                endTime.toLocaleString('id-ID', { 
                    dateStyle: 'medium', 
                    timeStyle: 'short' 
                });
        } else {
            preview.style.display = 'none';
        }
    };

    quantityInput?.addEventListener('input', updatePreview);
    startingPriceInput?.addEventListener('input', updatePreview);
    minIncrementInput?.addEventListener('input', updatePreview);
    durationInput?.addEventListener('input', updatePreview);
    durationUnitSelect?.addEventListener('change', updatePreview);
    startTimeInput?.addEventListener('change', updatePreview);

    // Handle form submission
    form?.addEventListener('submit', async (e) => {
        e.preventDefault();

        // Show confirmation modal
        showConfirmationModal();
    });

    // Show confirmation modal with auction details
    function showConfirmationModal() {
        const selectedProduct = productSelect.options[productSelect.selectedIndex];
        const productName = selectedProduct?.text?.split('(')[0]?.trim();
        const quantity = quantityInput.value;
        const startingPrice = startingPriceInput.value;
        const minIncrement = minIncrementInput.value;
        const duration = durationInput.value;
        const durationUnit = durationUnitSelect.value;
        const durationText = duration + ' ' + durationUnit;
        const scheduledStartTime = startTimeInput?.value || '';

        console.log('Scheduled start time:', scheduledStartTime); // Debug log

        // Calculate start and end times
        const durationMinutes = convertToMinutes(duration, durationUnit);
        let startTime;
        
        if (scheduledStartTime) {
            startTime = new Date(scheduledStartTime);
        } else {
            startTime = new Date();
        }
        
        const endTime = new Date(startTime.getTime() + durationMinutes * 60000);
        
        const startTimeFormatted = startTime.toLocaleString('id-ID', { 
            dateStyle: 'medium', 
            timeStyle: 'short' 
        });
        
        const endTimeFormatted = endTime.toLocaleString('id-ID', { 
            dateStyle: 'medium', 
            timeStyle: 'short' 
        });

        console.log('Start time formatted:', startTimeFormatted); // Debug log
        console.log('End time formatted:', endTimeFormatted); // Debug log

        // Populate modal with data
        document.getElementById('confirm-product').textContent = productName;
        document.getElementById('confirm-quantity').textContent = quantity + ' pcs';
        document.getElementById('confirm-price').textContent = 
            'Rp' + new Intl.NumberFormat('id-ID').format(startingPrice);
        document.getElementById('confirm-increment').textContent = 
            'Rp' + new Intl.NumberFormat('id-ID').format(minIncrement);
        document.getElementById('confirm-duration').textContent = durationText;
        
        // Set start time text
        const startTimeElement = document.getElementById('confirm-start-time');
        if (startTimeElement) {
            startTimeElement.textContent = scheduledStartTime ? startTimeFormatted : 'Immediately';
            console.log('Set start time element to:', startTimeElement.textContent); // Debug log
        } else {
            console.error('confirm-start-time element not found!'); // Debug log
        }
        
        // Set end time text
        const endTimeElement = document.getElementById('confirm-end-time');
        if (endTimeElement) {
            endTimeElement.textContent = endTimeFormatted;
            console.log('Set end time element to:', endTimeElement.textContent); // Debug log
        } else {
            console.error('confirm-end-time element not found!'); // Debug log
        }

        // Show modal
        const modal = document.getElementById('confirmModal');
        modal.style.display = 'flex';
    }

    // Close confirmation modal
    window.closeConfirmModal = function() {
        const modal = document.getElementById('confirmModal');
        modal.style.display = 'none';
    };

    // Confirm and create auction
    window.confirmAuctionCreation = async function() {
        const confirmBtn = document.getElementById('confirm-submit-btn');
        const originalText = confirmBtn.textContent;
        
        confirmBtn.disabled = true;
        confirmBtn.textContent = '⏳ Creating...';
        submitBtn.disabled = true;
        submitBtn.textContent = '⏳ Creating Auction...';

        // Convert FormData to JSON
        const formData = new FormData(form);
        const durationValue = parseInt(formData.get('duration'));
        const durationUnit = formData.get('duration_unit');
        const durationInMinutes = convertToMinutes(durationValue, durationUnit);
        const scheduledStartTime = formData.get('start_time');
        
        const data = {
            product_id: parseInt(formData.get('product_id')),
            quantity: parseInt(formData.get('quantity')),
            starting_price: parseFloat(formData.get('starting_price')),
            min_increment: parseFloat(formData.get('min_increment')),
            duration: durationInMinutes
        };
        
        // Add start_time if scheduled
        if (scheduledStartTime) {
            data.start_time = scheduledStartTime;
        }

        try {
            const response = await fetch('/api/seller/auction/create', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data),
                credentials: 'include'
            });

            const contentType = response.headers.get('content-type');
            
            // Log response for debugging
            console.log('Response status:', response.status);
            console.log('Response content-type:', contentType);
            
            if (!contentType || !contentType.includes('application/json')) {
                // Try to get response text for better error message
                const responseText = await response.text();
                console.error('Non-JSON response:', responseText.substring(0, 200));
                
                if (response.status === 401 || response.status === 403) {
                    throw new Error('You are not logged in or do not have permission. Please login as a seller.');
                } else if (response.status === 404) {
                    throw new Error('API endpoint not found. Please contact administrator.');
                } else {
                    throw new Error('Server error. Please try again later or contact administrator.');
                }
            }

            const result = await response.json();

            if (result.success) {
                closeConfirmModal();
                showToast('Auction created successfully! Redirecting to auction page...', 'success');
                setTimeout(() => {
                    window.location.href = `/react/auctions/${result.data.auction_id}`;
                }, 1500);
            } else {
                throw new Error(result.error || 'Failed to create auction');
            }
        } catch (error) {
            console.error('Error creating auction:', error);
            showToast(error.message, 'error');
            confirmBtn.disabled = false;
            confirmBtn.textContent = originalText;
            submitBtn.disabled = false;
            submitBtn.textContent = 'Start Auction';
            closeConfirmModal();
        }
    };

    // Close modal when clicking outside
    window.onclick = function(event) {
        const modal = document.getElementById('confirmModal');
        if (event.target === modal) {
            closeConfirmModal();
        }
    };
});
