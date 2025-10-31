let pendingDeleteProductId = null;
let debounceTimer = null;
let isLoading = false;
let isDropdownOpen = false;

document.addEventListener('DOMContentLoaded', function () {
    initializeFilters();
    initializeDeleteButtons();
    initializeCategoryDropdown();
});

function initializeCategoryDropdown() {
    const categoryDropdownBtn = document.getElementById('category-dropdown-btn');
    const categoryDropdownMenu = document.getElementById('category-dropdown-menu');
    const categoryCheckboxes = document.querySelectorAll('.category-checkbox');

    if (!categoryDropdownBtn || !categoryDropdownMenu) return;

    // Toggle dropdown
    categoryDropdownBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        toggleDropdown();
    });

    // Close dropdown when clicking outside
    document.addEventListener('click', function (e) {
        if (!categoryDropdownMenu.contains(e.target) && e.target !== categoryDropdownBtn) {
            closeDropdown();
        }
    });

    // Prevent dropdown from closing when clicking inside
    categoryDropdownMenu.addEventListener('click', function (e) {
        e.stopPropagation();
    });

    // Update label when checkboxes change
    categoryCheckboxes.forEach(checkbox => {
        checkbox.addEventListener('change', function () {
            updateDropdownLabel();
        });
    });

    // Initialize dropdown label
    updateDropdownLabel();
}

function toggleDropdown() {
    isDropdownOpen = !isDropdownOpen;
    const categoryDropdownMenu = document.getElementById('category-dropdown-menu');
    if (categoryDropdownMenu) {
        categoryDropdownMenu.style.display = isDropdownOpen ? 'block' : 'none';
    }
}

function closeDropdown() {
    isDropdownOpen = false;
    const categoryDropdownMenu = document.getElementById('category-dropdown-menu');
    if (categoryDropdownMenu) {
        categoryDropdownMenu.style.display = 'none';
    }
}

function updateDropdownLabel() {
    const categoryCheckboxes = document.querySelectorAll('.category-checkbox');
    const categoryDropdownLabel = document.getElementById('category-dropdown-label');

    if (!categoryDropdownLabel) return;

    const checkedCheckboxes = Array.from(categoryCheckboxes).filter(cb => cb.checked);

    if (checkedCheckboxes.length === 0) {
        categoryDropdownLabel.textContent = 'All Categories';
    } else if (checkedCheckboxes.length === 1) {
        const label = checkedCheckboxes[0].parentElement.textContent.trim();
        categoryDropdownLabel.textContent = label;
    } else {
        categoryDropdownLabel.textContent = `${checkedCheckboxes.length} Categories`;
    }
}

function initializeFilters() {
    const searchInput = document.getElementById('search-input');
    const categoryCheckboxes = document.querySelectorAll('.category-checkbox');
    const includeDeletedCheckbox = document.getElementById('include-deleted');
    const sortFilter = document.getElementById('sort-filter');
    const sortOrderBtn = document.getElementById('sort-order-btn');
    const applyButton = document.getElementById('apply-filters');
    const clearButton = document.getElementById('clear-filters');

    // Debounced search
    if (searchInput) {
        searchInput.addEventListener('input', function () {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                applyFilters();
            }, 500);
        });
    }

    // Apply filters button
    if (applyButton) {
        applyButton.addEventListener('click', applyFilters);
    }

    // Clear filters button
    if (clearButton) {
        clearButton.addEventListener('click', function () {
            if (searchInput) searchInput.value = '';
            categoryCheckboxes.forEach(cb => cb.checked = false);
            updateDropdownLabel();
            if (includeDeletedCheckbox) includeDeletedCheckbox.checked = true;
            if (sortFilter) sortFilter.value = 'created_at';
            if (sortOrderBtn) {
                sortOrderBtn.setAttribute('data-order', 'desc');
                sortOrderBtn.querySelector('.sort-icon').textContent = '↓';
            }
            applyFilters();
        });
    }

    // Auto-apply on category checkbox change
    categoryCheckboxes.forEach(checkbox => {
        checkbox.addEventListener('change', applyFilters);
    });

    // Auto-apply on include deleted checkbox change
    if (includeDeletedCheckbox) {
        includeDeletedCheckbox.addEventListener('change', applyFilters);
    }

    // Auto-apply on sort dropdown change
    if (sortFilter) {
        sortFilter.addEventListener('change', applyFilters);
    }

    // Toggle sort order button
    if (sortOrderBtn) {
        sortOrderBtn.addEventListener('click', function () {
            const currentOrder = this.getAttribute('data-order');
            const newOrder = currentOrder === 'asc' ? 'desc' : 'asc';
            this.setAttribute('data-order', newOrder);
            this.querySelector('.sort-icon').textContent = newOrder === 'asc' ? '↑' : '↓';
            applyFilters();
        });
    }
}

function getSelectedCategories() {
    const categoryCheckboxes = document.querySelectorAll('.category-checkbox');
    return Array.from(categoryCheckboxes)
        .filter(cb => cb.checked)
        .map(cb => cb.value);
}

function buildUrlParams() {
    const searchInput = document.getElementById('search-input');
    const includeDeletedCheckbox = document.getElementById('include-deleted');
    const sortFilter = document.getElementById('sort-filter');
    const sortOrderBtn = document.getElementById('sort-order-btn');

    const params = new URLSearchParams();

    const search = searchInput ? searchInput.value.trim() : '';
    const categories = getSelectedCategories();
    const includeDeleted = includeDeletedCheckbox ? includeDeletedCheckbox.checked : true;
    const sort = sortFilter ? sortFilter.value : 'created_at';
    const order = sortOrderBtn ? sortOrderBtn.getAttribute('data-order') : 'desc';

    if (search) params.set('search', search);
    categories.forEach(catId => params.append('category[]', catId));
    params.set('include_deleted', includeDeleted ? '1' : '0');
    if (sort) params.set('sort', sort);
    if (order) params.set('order', order);

    return params.toString();
}

function showLoadingIndicator() {
    const loadingIndicator = document.getElementById('loading-indicator');
    if (loadingIndicator) {
        loadingIndicator.style.display = 'block';
    }
}

function hideLoadingIndicator() {
    const loadingIndicator = document.getElementById('loading-indicator');
    if (loadingIndicator) {
        loadingIndicator.style.display = 'none';
    }
}

function showProductGrid() {
    const productGrid = document.getElementById('product-grid');
    if (productGrid) {
        productGrid.style.opacity = '1';
        productGrid.style.pointerEvents = 'auto';
    }
}

function dimProductGrid() {
    const productGrid = document.getElementById('product-grid');
    if (productGrid) {
        productGrid.style.opacity = '0.5';
        productGrid.style.pointerEvents = 'none';
    }
}

async function applyFilters() {
    if (isLoading) return;

    isLoading = true;
    dimProductGrid();
    showLoadingIndicator();

    const urlParams = buildUrlParams();
    const url = '/seller/products?' + urlParams + '&ajax=1';

    try {
        const response = await fetch(url, {
            headers: {
                'X-Requested-With': 'XMLHttpRequest'
            }
        });

        const data = await response.json();

        if (data.success) {
            // Update URL without reloading
            const newUrl = urlParams ? '/seller/products?' + urlParams : '/seller/products';
            window.history.pushState({}, '', newUrl);

            // Update product grid
            updateProductGrid(data.products);
        } else {
            showToast('Failed to load products', 'error');
        }
    } catch (error) {
        console.error('Error loading products:', error);
        showToast('An error occurred while loading products', 'error');
    } finally {
        isLoading = false;
        hideLoadingIndicator();
        showProductGrid();
    }
}

function updateProductGrid(products) {
    const productGrid = document.getElementById('product-grid');
    if (!productGrid) return;

    if (products.length === 0) {
        productGrid.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">🔍</div>
                <h3>No products found</h3>
                <p>Try adjusting your search or filters</p>
            </div>
        `;
        return;
    }

    productGrid.innerHTML = products.map(product => renderProductCard(product)).join('');
    initializeDeleteButtons();
}

function renderProductCard(product) {
    const isDeleted = product.deleted_at ? true : false;
    const deletedClass = isDeleted ? ' deleted-product' : '';
    const deletedLabel = isDeleted ? '<div class="deleted-label">DELETED</div>' : '';

    const outOfStock = product.stock == 0 ? ' out-of-stock' : '';
    const imageSrc = product.image_path || '/assets/placeholder.png';
    const price = new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0
    }).format(product.price);

    const categories = product.categories ? product.categories.split(', ') : [];
    const firstCategory = categories[0] || null;
    const remainingCount = categories.length - 1;

    const categoryBadges = firstCategory ? `
        <div class="product-category-badges">
            <span class="category-badge">${firstCategory}</span>
            ${remainingCount > 0 ? `<span class="category-badge category-badge-more">+${remainingCount}</span>` : ''}
        </div>
    ` : '';

    const actions = isDeleted ?
        '<span class="deleted-text">This product has been deleted</span>' :
        `<a href="/seller/products/${product.id}/edit" class="btn btn-sm btn-primary">Edit</a>
         <button class="btn btn-sm btn-danger delete-btn" data-id="${product.id}">Delete</button>`;

    return `
        <div class="seller-product-wrapper${deletedClass}">
            <div class="product-card${outOfStock}">
                <a href="/products/${product.id}" style="text-decoration: none; color: inherit;">
                    <div class="product-image-wrapper">
                        ${categoryBadges}
                        <img src="${imageSrc}" alt="${escapeHtml(product.name)}" class="product-image"
                             onerror="this.onerror=null; this.src='/assets/placeholder.png'">
                    </div>
                    <div class="product-info">
                        <h3 class="product-name">${escapeHtml(product.name)}</h3>
                        <p class="product-price">${price}</p>
                        <div class="product-meta">
                            <span class="product-stock">Stock: ${product.stock}</span>
                        </div>
                    </div>
                </a>
            </div>
            ${deletedLabel}
            <div class="seller-card-actions">
                ${actions}
            </div>
        </div>
    `;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function initializeDeleteButtons() {
    const deleteButtons = document.querySelectorAll('.delete-btn');
    deleteButtons.forEach(button => {
        button.addEventListener('click', function () {
            const productId = this.getAttribute('data-id');
            deleteProduct(productId);
        });
    });
}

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
    const deleteButton = document.querySelector(`button[data-id="${productId}"]`);

    if (deleteButton) {
        deleteButton.disabled = true;
        deleteButton.textContent = 'Deleting...';
    }

    closeDeleteModal();
    showLoadingIndicator();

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

            // Reload products with current filters
            setTimeout(() => {
                applyFilters();
            }, 500);
        } else {
            showToast(result.message || 'Failed to delete product', 'error');
            if (deleteButton) {
                deleteButton.disabled = false;
                deleteButton.textContent = 'Delete';
            }
        }
    } catch (error) {
        console.error('Error:', error);
        showToast('An error occurred. Please try again.', 'error');
        if (deleteButton) {
            deleteButton.disabled = false;
            deleteButton.textContent = 'Delete';
        }
    } finally {
        hideLoadingIndicator();
    }
}

// Close modal when clicking outside
window.addEventListener('click', function (event) {
    const modal = document.getElementById('deleteModal');
    if (event.target === modal) {
        closeDeleteModal();
    }
});
