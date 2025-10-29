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
    <link rel="stylesheet" href="/css/components/category-selector.css">
    <link rel="stylesheet" href="/css/layouts/container.css">
    <link rel="stylesheet" href="/css/utilities/common.css">
    <link rel="stylesheet" href="/css/pages/seller-products.css">
    <link rel="stylesheet" href="/css/utilities/image-crop.css">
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
                    <label for="description">Description</label>
                    <textarea id="description" name="description" rows="5"></textarea>
                </div>

                <div class="form-row">
                    <div class="form-group">
                        <label for="price">Price (Rp) *</label>
                        <input type="number" id="price" name="price" min="0" step="0.01" required>
                    </div>

                    <div class="form-group">
                        <label for="stock">Stock *</label>
                        <input type="number" id="stock" name="stock" min="0" value="0" required>
                    </div>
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

    <script src="/js/ajax.js"></script>
    <script src="/js/toast.js"></script>
    <script src="/js/image-crop.js"></script>
    <script>
        document.getElementById('productForm').addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const formData = new FormData(this);
            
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

        // Image preview
        document.getElementById('image').addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function(event) {
                    const preview = document.getElementById('imagePreview');
                    preview.innerHTML = `<img src="${event.target.result}" alt="Preview">`;
                };
                reader.readAsDataURL(file);
            }
        });
    </script>

</body>
</html>