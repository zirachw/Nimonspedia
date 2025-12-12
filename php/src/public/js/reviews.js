const ReviewSystem = (() => {
  let selectedRating = 0;
  let selectedFiles = [];
  const MAX_PHOTOS = 3;

  function initRatingStars() {
    const ratingStars = document.querySelectorAll('.rating-input-star');
    if (!ratingStars.length) return;

    ratingStars.forEach((star, index) => {
      star.addEventListener('click', () => {
        selectedRating = index + 1;
        updateRatingDisplay(index + 1);
      });

      star.addEventListener('mouseenter', () => {
        updateRatingDisplay(index + 1, true);
      });
    });

    const ratingContainer = document.querySelector('.rating-input');
    if (ratingContainer) {
      ratingContainer.addEventListener('mouseleave', () => {
        updateRatingDisplay(selectedRating);
      });
    }
  }

  function updateRatingDisplay(rating, isHover = false) {
    const stars = document.querySelectorAll('.rating-input-star');
    stars.forEach((star, index) => {
      if (index < rating) {
        star.classList.add('active');
      } else {
        star.classList.remove('active');
      }
    });
  }

  function initPhotoUpload() {
    const fileInput = document.getElementById('review-photos');
    const uploadArea = document.querySelector('.photo-upload-area');
    const previewsContainer = document.querySelector('.photo-previews');

    if (!fileInput || !uploadArea) return;

    uploadArea.addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', (e) => {
      handleFileSelect(e.target.files);
    });

    uploadArea.addEventListener('dragover', (e) => {
      e.preventDefault();
      uploadArea.style.borderColor = 'var(--color-primary)';
    });

    uploadArea.addEventListener('dragleave', () => {
      uploadArea.style.borderColor = 'var(--color-border)';
    });

    uploadArea.addEventListener('drop', (e) => {
      e.preventDefault();
      uploadArea.style.borderColor = 'var(--color-border)';
      handleFileSelect(e.dataTransfer.files);
    });
  }

  function handleFileSelect(files) {
    const validFiles = Array.from(files).filter(file => {
      return file.type.startsWith('image/') && file.size <= 2 * 1024 * 1024;
    });

    const remainingSlots = MAX_PHOTOS - selectedFiles.length;
    const filesToAdd = validFiles.slice(0, remainingSlots);

    selectedFiles = [...selectedFiles, ...filesToAdd];
    updatePhotoPreview();
  }

  function updatePhotoPreview() {
    const previewsContainer = document.querySelector('.photo-previews');
    if (!previewsContainer) return;

    previewsContainer.innerHTML = '';

    selectedFiles.forEach((file, index) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const preview = document.createElement('div');
        preview.className = 'photo-preview';
        preview.innerHTML = `
          <img src="${e.target.result}" alt="Preview ${index + 1}">
          <button type="button" class="photo-preview-remove" data-index="${index}">&times;</button>
        `;
        previewsContainer.appendChild(preview);

        const removeBtn = preview.querySelector('.photo-preview-remove');
        removeBtn.addEventListener('click', () => removePhoto(index));
      };
      reader.readAsDataURL(file);
    });
  }

  function removePhoto(index) {
    selectedFiles.splice(index, 1);
    updatePhotoPreview();
  }

  function initCharCounter() {
    const textarea = document.getElementById('review-comment');
    const counter = document.querySelector('.char-counter');

    if (!textarea || !counter) return;

    textarea.addEventListener('input', () => {
      const length = textarea.value.length;
      counter.textContent = `${length}/500`;

      if (length > 500) {
        counter.style.color = 'var(--color-danger)';
      } else {
        counter.style.color = 'var(--color-text-lighter)';
      }
    });
  }

  function openReviewModal(productId, orderId) {
    const modal = document.getElementById('review-modal');
    if (!modal) return;

    document.getElementById('review-product-id').value = productId;
    document.getElementById('review-order-id').value = orderId;

    selectedRating = 0;
    selectedFiles = [];
    updateRatingDisplay(0);
    updatePhotoPreview();

    document.getElementById('review-comment').value = '';
    document.querySelector('.char-counter').textContent = '0/500';

    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
  }

  function closeReviewModal() {
    const modal = document.getElementById('review-modal');
    if (!modal) return;

    modal.classList.remove('show');
    document.body.style.overflow = '';
  }

  function initModalControls() {
    const modal = document.getElementById('review-modal');
    if (!modal) return;

    const closeBtn = modal.querySelector('.review-modal-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', closeReviewModal);
    }

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeReviewModal();
      }
    });

    const cancelBtn = document.getElementById('review-cancel');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', closeReviewModal);
    }
  }

  async function submitReview(e) {
    e.preventDefault();

    if (selectedRating === 0) {
      showToast('Please select a rating', 'error');
      return;
    }

    const comment = document.getElementById('review-comment').value.trim();
    if (!comment) {
      showToast('Please write a review', 'error');
      return;
    }

    const formData = new FormData();
    formData.append('product_id', document.getElementById('review-product-id').value);
    formData.append('order_id', document.getElementById('review-order-id').value);
    formData.append('rating', selectedRating);
    formData.append('comment', comment);

    selectedFiles.forEach(file => {
      formData.append('photos[]', file);
    });

    try {
      const response = await fetch('/review/create', {
        method: 'POST',
        body: formData
      });

      const data = await response.json();

      if (data.success) {
        showToast('Review submitted successfully!', 'success');
        closeReviewModal();
        setTimeout(() => location.reload(), 1500);
      } else {
        showToast(data.error || 'Failed to submit review', 'error');
      }
    } catch (error) {
      showToast('An error occurred. Please try again.', 'error');
      console.error('Review submission error:', error);
    }
  }

  function initSellerResponse() {
    const respondBtns = document.querySelectorAll('.respond-review-btn');

    respondBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const reviewId = btn.dataset.reviewId;
        const existingResponse = btn.dataset.existingResponse || '';
        openResponseModal(reviewId, existingResponse);
      });
    });
  }

  function openResponseModal(reviewId, existingResponse = '') {
    const modal = document.getElementById('seller-response-modal');
    if (!modal) {
      createResponseModal();
      return openResponseModal(reviewId, existingResponse);
    }

    document.getElementById('response-review-id').value = reviewId;
    document.getElementById('seller-response').value = existingResponse;
    updateResponseCharCounter();

    const title = modal.querySelector('.review-modal-title');
    title.textContent = existingResponse ? 'Update Seller Response' : 'Add Seller Response';

    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
  }

  function createResponseModal() {
    const modal = document.createElement('div');
    modal.id = 'seller-response-modal';
    modal.className = 'review-modal';
    modal.innerHTML = `
      <div class="review-modal-content">
        <div class="review-modal-header">
          <h2 class="review-modal-title">Add Seller Response</h2>
          <button class="review-modal-close" aria-label="Close modal">&times;</button>
        </div>
        <form id="seller-response-form">
          <input type="hidden" id="response-review-id" name="review_id">
          <div class="review-form-group">
            <label for="seller-response" class="review-form-label required">Your Response</label>
            <textarea id="seller-response" name="response" class="review-form-textarea" placeholder="Write your response to this review..." maxlength="500" required></textarea>
            <div class="char-counter response-char-counter">0/500</div>
          </div>
          <div class="review-form-actions">
            <button type="button" id="seller-response-cancel" class="btn btn-secondary">Cancel</button>
            <button type="submit" class="btn btn-primary">Submit Response</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(modal);

    const closeBtn = modal.querySelector('.review-modal-close');
    closeBtn.addEventListener('click', closeResponseModal);

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeResponseModal();
      }
    });

    const cancelBtn = modal.querySelector('#seller-response-cancel');
    cancelBtn.addEventListener('click', closeResponseModal);

    const responseTextarea = modal.querySelector('#seller-response');
    responseTextarea.addEventListener('input', updateResponseCharCounter);

    const form = modal.querySelector('#seller-response-form');
    form.addEventListener('submit', submitSellerResponse);
  }

  function closeResponseModal() {
    const modal = document.getElementById('seller-response-modal');
    if (!modal) return;

    modal.classList.remove('show');
    document.body.style.overflow = '';
  }

  function updateResponseCharCounter() {
    const textarea = document.getElementById('seller-response');
    const counter = document.querySelector('.response-char-counter');

    if (!textarea || !counter) return;

    const length = textarea.value.length;
    counter.textContent = `${length}/500`;

    if (length > 500) {
      counter.style.color = 'var(--color-danger)';
    } else {
      counter.style.color = 'var(--color-text-lighter)';
    }
  }

  async function submitSellerResponse(e) {
    e.preventDefault();

    const reviewId = document.getElementById('response-review-id').value;
    const response = document.getElementById('seller-response').value.trim();

    if (!response) {
      showToast('Please enter a response', 'error');
      return;
    }

    if (response.length > 500) {
      showToast('Response must not exceed 500 characters', 'error');
      return;
    }

    const formData = new FormData();
    formData.append('response', response);

    try {
      const res = await fetch(`/api/reviews/${reviewId}/seller-response`, {
        method: 'POST',
        body: formData
      });

      const data = await res.json();

      if (data.success) {
        showToast('Response submitted successfully!', 'success');
        closeResponseModal();
        setTimeout(() => location.reload(), 1000);
      } else {
        showToast(data.error || 'Failed to submit response', 'error');
      }
    } catch (error) {
      showToast('An error occurred. Please try again.', 'error');
      console.error('Submit response error:', error);
    }
  }

  function init() {
    initRatingStars();
    initPhotoUpload();
    initCharCounter();
    initModalControls();
    initSellerResponse();

    const reviewForm = document.getElementById('review-form');
    if (reviewForm) {
      reviewForm.addEventListener('submit', submitReview);
    }
  }

  return {
    init,
    openReviewModal,
    closeReviewModal
  };
})();

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', ReviewSystem.init);
} else {
  ReviewSystem.init();
}
