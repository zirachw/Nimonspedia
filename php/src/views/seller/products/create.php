<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Add New Product - <?= htmlspecialchars($data['store']['name']) ?></title>
    <link rel="stylesheet" href="/css/base/reset.css">
    <link rel="stylesheet" href="/css/base/variables.css">
    <link rel="stylesheet" href="/css/base/typography.css">
    <link rel="stylesheet" href="/css/components/navbar.css">
    <link rel="stylesheet" href="/css/components/buttons.css">
    <link rel="stylesheet" href="/css/components/category-selector.css">
    <link rel="stylesheet" href="/css/layouts/container.css">
    <link rel="stylesheet" href="/css/utilities/common.css">
    <link rel="stylesheet" href="/css/pages/seller-products.css">
    <link rel="stylesheet" href="/css/utilities/image-crop.css">
    <link href="https://cdn.quilljs.com/1.3.6/quill.snow.css" rel="stylesheet">
</head>
<body>
    <?php include __DIR__ . '/../../components/navbar.php'; ?>

    <div class="container">
        <div class="page-header">
            <h1>Add New Product</h1>
            <a href="/seller/products" class="btn btn-secondary">← Back to Products</a>
        </div>

        <div class="form-container">
            <form id="productForm" method="POST" action="/seller/products/create" enctype="multipart/form-data">
                <div class="form-group">
                    <label for="name">Product Name *</label>
                    <input type="text" id="name" name="name" required>
                </div>

                <div class="form-group">
                    <label for="product-description-editor">Description</label>
                    <div id="product-description-editor"></div>
                    <textarea name="description" style="display: none;"></textarea>
                </div>

                <div class="form-row">
                    <div class="form-group">
                        <label for="price">Price (Rp) *</label>
                        <input type="number" id="price" name="price" min="0" step="100" required>
                    </div>

                    <div class="form-group">
                        <label for="stock">Stock *</label>
                        <input type="number" id="stock" name="stock" min="0" value="1" required>
                    </div>
                </div>

                <div class="form-group">
                    <label for="categorySelector">Categories</label>
                    <div id="categorySelector"></div>
                </div>

                <div class="form-group">
                    <label for="image">Product Image</label>
                    <input type="file" id="image" name="image" accept="image/*" style="display: none;">
                    <div class="image-upload-wrapper">
                        <div id="imagePreview" class="image-preview">
                            <button type="button" class="btn btn-secondary" onclick="document.getElementById('image').click()">
                                Choose Image
                            </button>
                        </div>
                    </div>
                    <input type="hidden" id="croppedImage" name="cropped_image">
                </div>

                <div class="form-actions">
                    <button type="submit" class="btn btn-primary">Create Product</button>
                    <a href="/seller/products" class="btn btn-secondary">Cancel</a>
                </div>
            </form>
        </div>
    </div>

    <script src="https://cdn.quilljs.com/1.3.6/quill.min.js"></script>
    <script src="/js/ajax.js"></script>
    <script src="/js/toast.js"></script>
    <script src="/js/rich-text.js"></script>
    <script src="/js/image-crop.js"></script>
    <script src="/js/category-selector.js"></script>
    <script>
        // Initialize rich text editor for product description
        const productDescriptionTextarea = document.querySelector('textarea[name="description"]');
        if (productDescriptionTextarea) {
            const quill = initRichTextEditor('product-description-editor', {
                placeholder: 'Enter product description...'
            });

            // Sync Quill content to hidden textarea
            quill.on('text-change', function() {
                productDescriptionTextarea.value = quill.root.innerHTML;
            });
        }

        // Initialize category selector with available categories
        const availableCategories = <?= json_encode($data['categories']) ?>;
        
        window.categorySelector = new CategorySelector('#categorySelector', {
            apiEndpoint: '/seller/api/categories',
            createEndpoint: '/seller/api/categories/create',
            allowCreate: true,
            maxSelections: null, // unlimited
            placeholder: 'Type to search or add categories...'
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
                        Choose Image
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
                imageCropper.open(file);
            }
        });

        document.getElementById('productForm').addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const formData = new FormData(this);
            
            // Replace the original image with the cropped one if available
            if (croppedImageFile) {
                formData.delete('image');
                formData.append('image', croppedImageFile, 'product-image.jpg');
            }
            
            try {
                const response = await fetch('/seller/products/create', {
                    method: 'POST',
                    body: formData,
                    headers: {
                        'X-Requested-With': 'XMLHttpRequest'
                    }
                });

                const result = await response.json();

                if (result.success) {
                    showToast('Product created successfully!', 'success');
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
</body>
</html>
