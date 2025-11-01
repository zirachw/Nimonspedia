<?php
$title = 'Edit Product - ' . htmlspecialchars($data['product']['name']);
$styles = ['base/typography', 'components/buttons', 'components/category-selector', 'pages/seller-common', 'pages/seller-products', 'utilities/image-crop'];
$externalStyles = ['https://cdn.quilljs.com/1.3.6/quill.snow.css'];
$externalScripts = ['https://cdn.quilljs.com/1.3.6/quill.min.js'];
$additionalJS = ['/js/ajax.js', '/js/toast.js', '/js/validation.js', '/js/rich-text.js', '/js/image-crop.js', '/js/category-selector.js'];
require_once __DIR__ . '/../../components/head.php';
require_once __DIR__ . '/../../components/navbar.php';
?>

<main class="main-content">
        <div class="page-header">
            <h1>Edit Product</h1>
            <a href="/seller/products" class="btn btn-secondary">← Back to Products</a>
        </div>

        <div class="form-container">
            <form id="productForm" method="POST" action="/seller/products/<?= $data['product']['id'] ?>/update" enctype="multipart/form-data">
                <input type="hidden" name="id" value="<?= $data['product']['id'] ?>">

                <div class="form-group">
                    <label for="name">Product Name *</label>
                    <input type="text" id="name" name="name" value="<?= htmlspecialchars($data['product']['name']) ?>" required maxlength = "200">
                </div>

                <div class="form-group">
                    <label for="product-description-editor">Description (max 1000 characters)</label>
                    <div id="product-description-editor"></div>
                    <textarea name="description" style="display: none;"><?= htmlspecialchars($data['product']['description'] ?? '') ?></textarea>
                    <div id="description-counter" style="text-align: right; font-size: 0.9em; color: #666; margin-top: 4px;">0 / 1000</div>
                    <div id="description-error" style="color: #dc3545; font-size: 0.9em; margin-top: 4px; display: none;"></div>
                </div>

                <div class="form-row">
                    <div class="form-group">
                        <label for="price">Price (Rp) *</label>
                        <input type="number" id="price" name="price" min="1000" step="100" value="<?= intval($data['product']['price']) ?>" required>
                    </div>

                    <div class="form-group">
                        <label for="stock">Stock *</label>
                        <input type="number" id="stock" name="stock" min="0" value="<?= $data['product']['stock'] ?>" required>
                    </div>
                </div>

                <div class="form-group">
                    <label for="categorySelector">Categories</label>
                    <div id="categorySelector"></div>
                </div>

                <div class="form-group">
                    <label for="image">Product Image (max 2 MB)</label>
                    <?php if ($data['product']['image_path']): ?>
                        <div class="current-image">
                            <img src="<?= htmlspecialchars($data['product']['image_path']) ?>" alt="Current image">
                            <p>Current Image</p>
                        </div>
                    <?php endif; ?>
                    <input type="file" id="image" name="image" accept="image/jpeg,image/jpg,image/png,image/webp" style="display: none;">
                    <div class="image-upload-wrapper">
                        <div id="imagePreview" class="image-preview">
                            <button type="button" class="btn btn-secondary" onclick="document.getElementById('image').click()">
                                Choose New Image
                            </button>
                        </div>
                    </div>
                    <input type="hidden" id="croppedImage" name="cropped_image">
                </div>

                <div class="form-actions">
                    <button type="submit" class="btn btn-primary">Update Product</button>
                    <a href="/seller/products" class="btn btn-secondary">Cancel</a>
                </div>
            </form>
        </div>

    <script>
        // Initialize validator
        const validator = new Validator();

        // Initialize rich text editor for product description
        const productDescriptionTextarea = document.querySelector('textarea[name="description"]');
        const descriptionCounter = document.getElementById('description-counter');
        const descriptionError = document.getElementById('description-error');
        const MAX_DESCRIPTION_LENGTH = 1000;
        let productQuill = null;
        
        if (productDescriptionTextarea) {
            productQuill = initRichTextEditor('product-description-editor', {
                placeholder: 'Enter product description...'
            });

            // Set initial content from textarea
            const initialContent = productDescriptionTextarea.value;
            if (initialContent) {
                productQuill.root.innerHTML = initialContent;
            }
            
            // Update counter with initial content
            const initialText = productQuill.getText();
            const initialLength = initialText.trim().length;
            descriptionCounter.textContent = `${initialLength} / ${MAX_DESCRIPTION_LENGTH}`;

            // Character counter and limit enforcement
            productQuill.on('text-change', function() {
                const text = productQuill.getText();
                const length = text.trim().length;
                
                // Update counter
                descriptionCounter.textContent = `${length} / ${MAX_DESCRIPTION_LENGTH}`;
                descriptionCounter.style.color = length > MAX_DESCRIPTION_LENGTH ? '#dc3545' : '#666';
                
                // Show/hide error message
                if (length > MAX_DESCRIPTION_LENGTH) {
                    descriptionError.textContent = `Description exceeds ${MAX_DESCRIPTION_LENGTH} characters`;
                    descriptionError.style.display = 'block';
                } else {
                    descriptionError.style.display = 'none';
                }
                
                // Prevent exceeding limit
                if (length > MAX_DESCRIPTION_LENGTH) {
                    productQuill.deleteText(MAX_DESCRIPTION_LENGTH, length);
                }
                
                // Sync to hidden textarea
                productDescriptionTextarea.value = productQuill.root.innerHTML;
            });
        }

        // Initialize category selector with available categories
        const availableCategories = <?= json_encode($data['categories'] ?? []) ?>;
        const productCategories = <?= json_encode($data['productCategories'] ?? []) ?>;
        
        window.categorySelector = new CategorySelector('#categorySelector', {
            apiEndpoint: '/seller/api/categories',
            createEndpoint: '/seller/api/categories/create',
            allowCreate: true,
            maxSelections: null, // unlimited
            placeholder: 'Type to search or add categories...',
            initialCategories: productCategories || []
        });

        // Set available categories
        if (availableCategories && availableCategories.length > 0) {
            categorySelector.availableCategories = availableCategories;
        }

        // Initialize image cropper
        let croppedImageFile = null;
        const imageCropper = new ImageCropper({
            targetWidth: 800,
            targetHeight: 800,
            aspectRatio: 1,
            onSave: (file, dataUrl) => {
                croppedImageFile = file;
                document.getElementById('croppedImage').value = dataUrl;
                
                // Show preview
                const preview = document.getElementById('imagePreview');
                preview.innerHTML = `
                    <div style="position: relative; width: 200px; height: 200px;">
                        <img src="${dataUrl}" alt="Preview" style="width: 100%; height: 100%; object-fit: cover; border-radius: 8px;">
                        <button type="button" class="btn btn-sm btn-secondary" onclick="document.getElementById('image').click()" style="position: absolute; bottom: 8px; left: 50%; transform: translateX(-50%);">
                            Change Image
                        </button>
                    </div>
                `;
            },
            onCancel: () => {
                croppedImageFile = null;
                document.getElementById('image').value = '';
                document.getElementById('croppedImage').value = '';
                const preview = document.getElementById('imagePreview');
                preview.innerHTML = `
                    <button type="button" class="btn btn-secondary" onclick="document.getElementById('image').click()">
                        Choose New Image
                    </button>
                `;
            },
            onClose: () => {
                // Just close without removing
            }
        });

        // Handle file selection
        document.getElementById('image').addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (file) {
                // Validate file size (2 MB = 2 * 1024 * 1024 bytes)
                const maxSize = 2 * 1024 * 1024;
                if (file.size > maxSize) {
                    showToast('Image size must not exceed 2 MB', 'error');
                    this.value = '';
                    return;
                }
                
                // Validate file type
                const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
                if (!allowedTypes.includes(file.type)) {
                    showToast('Only JPG, JPEG, PNG, and WEBP images are allowed', 'error');
                    this.value = '';
                    return;
                }
                
                imageCropper.open(file);
            }
        });

        document.getElementById('productForm').addEventListener('submit', async function(e) {
            e.preventDefault();
            
            // Client-side validation
            const formData = new FormData(this);
            const name = formData.get('name');
            const price = parseFloat(formData.get('price'));
            const stock = parseInt(formData.get('stock'));
            const description = formData.get('description');
            
            // Validate required fields
            const errors = [];
            
            if (!name || name.trim() === '') {
                errors.push('Product name is required');
            }
            
            if (!price || price < 1000) {
                errors.push('Price must be at least Rp 1,000');
            }
            
            if (isNaN(stock) || stock < 0) {
                errors.push('Stock must be a non-negative number');
            }
            
            // Validate description length using Quill's getText() to get plain text
            if (productQuill) {
                const textLength = productQuill.getText().trim().length;
                if (textLength > MAX_DESCRIPTION_LENGTH) {
                    descriptionError.textContent = `Description must not exceed ${MAX_DESCRIPTION_LENGTH} characters`;
                    descriptionError.style.display = 'block';
                    // Scroll to description field
                    document.getElementById('product-description-editor').scrollIntoView({ behavior: 'smooth', block: 'center' });
                    return;
                }
            }
            
            // Validate image if selected
            const imageInput = document.getElementById('image');
            if (imageInput.files.length > 0) {
                const imageFile = imageInput.files[0];
                
                // Validate file size
                const validationResult = validator.validate(
                    { image: imageFile },
                    { image: 'fileSize:2|fileType:jpg,jpeg,png,webp' }
                );
                
                if (!validationResult.valid) {
                    Object.values(validationResult.errors).forEach(errorArray => {
                        errors.push(...errorArray);
                    });
                }
            }
            
            if (errors.length > 0) {
                showToast(errors.join('<br>'), 'error');
                return;
            }
            
            // Replace the original image with the cropped one if available
            if (croppedImageFile) {
                formData.delete('image');
                formData.append('image', croppedImageFile, 'product-image.jpg');
            }
            
            try {
                const response = await fetch('/seller/products/<?= $data['product']['id'] ?>/update', {
                    method: 'POST',
                    body: formData,
                    headers: {
                        'X-Requested-With': 'XMLHttpRequest'
                    }
                });

                const result = await response.json();

                if (result.success) {
                    showToast('Product updated successfully!', 'success');
                    setTimeout(() => {
                        window.location.href = '/seller/products';
                    }, 1000);
                } else {
                    const errors = result.errors || [result.message];
                    showToast(errors.join(', '), 'error');
                }
            } catch (error) {
                showToast('An error occurred. Please try again.', 'error');
            }
        });
    </script>
</main>
<?php require_once __DIR__ . '/../../components/footer.php'; ?>
</body>
</html>
