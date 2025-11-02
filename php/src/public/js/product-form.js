document.addEventListener('DOMContentLoaded', function() {
    const productForm = document.getElementById('productForm');
    if (!productForm) return;

    const mode = productForm.dataset.mode || 'create';
    const availableCategories = JSON.parse(productForm.dataset.categories || '[]');
    const existingCategories = JSON.parse(productForm.dataset.existingCategories || '[]');

    const validator = new Validator();
    const productDescriptionTextarea = document.querySelector('textarea[name="description"]');
    const descriptionCounter = document.getElementById('description-counter');
    const descriptionError = document.getElementById('description-error');
    const MAX_DESCRIPTION_LENGTH = 1000;
    let productQuill = null;
    let croppedImageFile = null;

    if (productDescriptionTextarea) {
        const existingDescription = productDescriptionTextarea.value;
        productQuill = initRichTextEditor('product-description-editor', {
            placeholder: 'Enter product description...'
        });

        if (existingDescription) {
            productQuill.root.innerHTML = existingDescription;
        }

        productQuill.on('text-change', function() {
            const text = productQuill.getText();
            const length = text.trim().length;

            descriptionCounter.textContent = `${length} / ${MAX_DESCRIPTION_LENGTH}`;
            descriptionCounter.style.color = length > MAX_DESCRIPTION_LENGTH ? '#dc3545' : '#666';

            if (length > MAX_DESCRIPTION_LENGTH) {
                descriptionError.textContent = `Description exceeds ${MAX_DESCRIPTION_LENGTH} characters`;
                descriptionError.style.display = 'block';
            } else {
                descriptionError.style.display = 'none';
            }

            if (length > MAX_DESCRIPTION_LENGTH) {
                productQuill.deleteText(MAX_DESCRIPTION_LENGTH, length);
            }

            productDescriptionTextarea.value = productQuill.root.innerHTML;
        });
    }

    window.categorySelector = new CategorySelector('#categorySelector', {
        apiEndpoint: '/seller/api/categories',
        createEndpoint: '/seller/api/categories/create',
        allowCreate: true,
        maxSelections: null,
        placeholder: 'Type to search or add categories...',
        initialCategories: existingCategories
    });

    if (availableCategories && availableCategories.length > 0) {
        categorySelector.availableCategories = availableCategories;
    }

    const imageCropper = new ImageCropper({
        targetWidth: 800,
        targetHeight: 800,
        aspectRatio: 1,
        onSave: (file, dataUrl) => {
            croppedImageFile = file;
            document.getElementById('croppedImage').value = dataUrl;
            const previewImg = document.getElementById('productImagePreview');
            previewImg.src = dataUrl;
        },
        onCancel: () => {
            croppedImageFile = null;
            document.getElementById('image').value = '';
            document.getElementById('croppedImage').value = '';
        },
        onClose: () => {}
    });

    document.getElementById('image').addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            const maxSize = 2 * 1024 * 1024;
            if (file.size > maxSize) {
                showToast('Image size must not exceed 2 MB', 'error');
                this.value = '';
                return;
            }

            const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
            if (!allowedTypes.includes(file.type)) {
                showToast('Only JPG, JPEG, PNG, and WEBP images are allowed', 'error');
                this.value = '';
                return;
            }

            imageCropper.open(file);
        }
    });

    productForm.addEventListener('submit', function(e) {
        const formData = new FormData(this);
        const name = formData.get('name');
        const price = formData.get('price');
        const stock = formData.get('stock');

        if (productQuill) {
            const textLength = productQuill.getText().trim().length;
            if (textLength > MAX_DESCRIPTION_LENGTH) {
                e.preventDefault();
                descriptionError.textContent = `Description must not exceed ${MAX_DESCRIPTION_LENGTH} characters`;
                descriptionError.style.display = 'block';
                document.getElementById('product-description-editor').scrollIntoView({ behavior: 'smooth', block: 'center' });
                return;
            }
        }

        const dataToValidate = { name, price, stock };
        const rules = {
            name: 'required',
            price: 'required|numeric|minValue:1000',
            stock: 'required|numeric|minValue:0'
        };

        const imageInput = document.getElementById('image');
        if (imageInput.files.length > 0) {
            dataToValidate.image = imageInput.files[0];
            rules.image = 'fileSize:2|fileType:jpg,jpeg,png,webp';
        }

        const validationResult = validator.validate(dataToValidate, rules);

        if (!validationResult.valid) {
            e.preventDefault();
            const allErrors = [];
            Object.values(validationResult.errors).forEach(errorArray => {
                allErrors.push(...errorArray);
            });
            showToast(allErrors.join('<br>'), 'error');
            return;
        }

        if (croppedImageFile) {
            const dt = new DataTransfer();
            dt.items.add(croppedImageFile);
            imageInput.files = dt.files;
        }
    });
});
