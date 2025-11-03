<?php
$title = 'Edit Product - ' . htmlspecialchars($data['product']['name']);
$styles = ['pages/product', 'utilities/image-crop', 'components/category-selector'];
$externalStyles = ['https://cdn.quilljs.com/1.3.6/quill.snow.css'];
$externalScripts = ['https://cdn.quilljs.com/1.3.6/quill.min.js'];
$additionalJS = ['/js/ajax.js', '/js/toast.js', '/js/validation.js', '/js/rich-text.js', '/js/image-crop.js', '/js/category-selector.js', '/js/product-form.js'];
require_once __DIR__ . '/../../components/head.php';
require_once __DIR__ . '/../../components/navbar.php';
?>

<main class="main-content">
        <div class="form-container white-box">
            <h1 class="page-title">Edit Product</h1>
            <form id="productForm"
                  method="POST"
                  action="/api/seller/products/<?= $data['product']['id'] ?>/update"
                  enctype="multipart/form-data"
                  data-mode="edit"
                  data-categories="<?= htmlspecialchars(json_encode($data['categories']), ENT_QUOTES) ?>"
                  data-existing-categories="<?= htmlspecialchars(json_encode($data['productCategories']), ENT_QUOTES) ?>">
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
                    <input type="file" id="image" name="image" accept="image/jpeg,image/jpg,image/png,image/webp" style="display: none;">
                    <div class="image-upload-container">
                        <div class="image-preview-display">
                            <?php if ($data['product']['image_path']): ?>
                                <img src="<?= htmlspecialchars($data['product']['image_path']) ?>" alt="Current image" id="productImagePreview">
                            <?php else: ?>
                                <img src="/assets/product-placeholder.png" alt="Product image preview" id="productImagePreview">
                            <?php endif; ?>
                        </div>
                        <div class="image-actions">
                            <button type="button" class="btn btn-primary" onclick="document.getElementById('image').click()">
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
</main>
<?php require_once __DIR__ . '/../../components/footer.php'; ?>
</body>
</html>
