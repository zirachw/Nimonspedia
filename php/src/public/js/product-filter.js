document.addEventListener("DOMContentLoaded", function () {
  const searchInput = document.getElementById("search-input");
  const categoryDropdownBtn = document.getElementById("category-dropdown-btn");
  const categoryDropdownMenu = document.getElementById("category-dropdown-menu");
  const categoryDropdownLabel = document.getElementById("category-dropdown-label");
  const categoryCheckboxes = document.querySelectorAll(".category-checkbox");
  const minPriceInput = document.getElementById("min-price");
  const maxPriceInput = document.getElementById("max-price");
  const limitSelect = document.getElementById("items-per-page");
  const productGrid = document.getElementById("product-grid");
  const paginationContainer = document.getElementById("pagination");
  const applyFiltersBtn = document.getElementById("apply-filters");
  const clearFiltersBtn = document.getElementById("clear-filters");
  const resultsCountEl = document.getElementById("results-count");

  let currentPage = 1;
  let debounceTimer;
  let isDropdownOpen = false;

  function isStorePage() {
    return window.location.pathname.startsWith("/stores/");
  }

  function getStoreId() {
    const match = window.location.pathname.match(/^\/stores\/(\d+)/);
    return match ? match[1] : null;
  }

  function getApiEndpoint() {
    if (isStorePage()) {
      const storeId = getStoreId();
      return `/stores/${storeId}/products`;
    }
    return "/products";
  }

  function toggleDropdown() {
    isDropdownOpen = !isDropdownOpen;
    categoryDropdownMenu.style.display = isDropdownOpen ? "block" : "none";
  }

  function closeDropdown() {
    isDropdownOpen = false;
    categoryDropdownMenu.style.display = "none";
  }

  function updateDropdownLabel() {
    const checkedCheckboxes = Array.from(categoryCheckboxes).filter(cb => cb.checked);
    if (checkedCheckboxes.length === 0) {
      categoryDropdownLabel.textContent = "All Categories";
    } else if (checkedCheckboxes.length === 1) {
      const label = checkedCheckboxes[0].nextSibling.textContent.trim();
      categoryDropdownLabel.textContent = label;
    } else {
      categoryDropdownLabel.textContent = `${checkedCheckboxes.length} Categories`;
    }
  }

  categoryDropdownBtn.addEventListener("click", function(e) {
    e.stopPropagation();
    toggleDropdown();
  });

  document.addEventListener("click", function(e) {
    if (!categoryDropdownMenu.contains(e.target) && e.target !== categoryDropdownBtn) {
      closeDropdown();
    }
  });

  categoryDropdownMenu.addEventListener("click", function(e) {
    e.stopPropagation();
  });

  categoryCheckboxes.forEach(checkbox => {
    checkbox.addEventListener("change", updateDropdownLabel);
  });

  function debounce(func, delay) {
    return function () {
      const context = this;
      const args = arguments;
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => func.apply(context, args), delay);
    };
  }

  function getSelectedCategories() {
    return Array.from(categoryCheckboxes)
      .filter(cb => cb.checked)
      .map(cb => cb.value);
  }

  function buildUrlParams(page, includeAjax) {
    const params = new URLSearchParams();

    const search = searchInput.value.trim();
    const categories = getSelectedCategories();
    const minPrice = minPriceInput.value.trim();
    const maxPrice = maxPriceInput.value.trim();
    const limit = limitSelect.value;

    if (search) params.set("search", search);
    categories.forEach(catId => params.append("category[]", catId));
    if (minPrice) params.set("min_price", minPrice);
    if (maxPrice) params.set("max_price", maxPrice);
    if (limit) params.set("limit", limit);
    if (page) params.set("page", page);
    if (includeAjax) params.set("ajax", "1");

    return params.toString();
  }

  function getFilterParams() {
    return buildUrlParams(currentPage, true);
  }

  function buildPaginationUrl(page) {
    return "?" + buildUrlParams(page, false);
  }

  function showSkeleton() {
    productGrid.innerHTML = `
            <div class="skeleton-card">
                <div class="skeleton-image"></div>
                <div class="skeleton-info">
                    <div class="skeleton-line title"></div>
                    <div class="skeleton-line price"></div>
                    <div class="skeleton-line meta"></div>
                </div>
            </div>
        `.repeat(parseInt(limitSelect.value) || 15);
  }

  function renderProducts(products) {
    if (products.length === 0) {
      productGrid.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">🔍</div>
                    <h3>No products found</h3>
                    <p>Try adjusting your search or filters</p>
                </div>
            `;
      updateResultsCount(0);
      return;
    }

    productGrid.innerHTML = products
      .map((product) => {
        const outOfStock = product.stock == 0 ? " out-of-stock" : "";
        const imageSrc = product.image_path || "/assets/placeholder.png";
        const price = new Intl.NumberFormat("id-ID", {
          style: "currency",
          currency: "IDR",
          minimumFractionDigits: 0,
        }).format(product.price);
        const storeLink = product.store_id ? `/stores/${product.store_id}` : "#";
        const storeName = product.store_name || "Unknown Store";
        const showStoreTag = !isStorePage();

        const categories = product.categories ? product.categories.split(', ') : [];
        const firstCategory = categories[0] || null;
        const remainingCount = categories.length - 1;

        const categoryBadges = firstCategory ? `
          <div class="product-category-badges">
            <span class="category-badge">${firstCategory}</span>
            ${remainingCount > 0 ? `<span class="category-badge category-badge-more">+${remainingCount}</span>` : ''}
          </div>
        ` : '';

        return `
                <div class="product-card${outOfStock}">
                    <a href="/products/${
                      product.id
                    }" style="text-decoration: none; color: inherit;">
                        <div class="product-image-wrapper">
                            ${categoryBadges}
                            <img src="${imageSrc}" alt="${product.name}" class="product-image"
                                 onerror="this.onerror=null; this.src='/assets/placeholder.png'">
                        </div>
                        <div class="product-info">
                            <h3 class="product-name">${product.name}</h3>
                            <p class="product-price">${price}</p>
                            <div class="product-meta">
                                <span class="product-stock">Stock: ${product.stock}</span>
                            </div>
                            ${showStoreTag ? `<a href="${storeLink}" class="product-store-tag" onclick="event.stopPropagation()">${storeName}</a>` : ''}
                        </div>
                    </a>
                </div>
            `;
      })
      .join("");

    updateResultsCount(products.length);
  }

  function updateResultsCount(count) {
    if (resultsCountEl) {
      resultsCountEl.textContent = count;
    }
  }

  function renderPagination(pagination) {
    const { page, totalPages } = pagination;

    if (totalPages <= 1) {
      paginationContainer.innerHTML = "";
      return;
    }

    let html = "";

    const prevUrl = page > 1 ? buildPaginationUrl(page - 1) : "#";
    const prevDisabled = page <= 1 ? " disabled" : "";
    const prevAria = page <= 1 ? ' aria-disabled="true"' : "";
    html += `<div><a href="${prevUrl}" class="pagination-link${prevDisabled}"${prevAria}>Previous</a></div>`;

    const maxButtons = 5;
    let startPage = Math.max(1, page - Math.floor(maxButtons / 2));
    let endPage = Math.min(totalPages, startPage + maxButtons - 1);

    if (endPage - startPage < maxButtons - 1) {
      startPage = Math.max(1, endPage - maxButtons + 1);
    }

    if (startPage > 1) {
      const url1 = buildPaginationUrl(1);
      html += `<div><a href="${url1}" class="pagination-link">1</a></div>`;
      if (startPage > 2) {
        html += `<span class="pagination-ellipsis">...</span>`;
      }
    }

    for (let i = startPage; i <= endPage; i++) {
      const activeClass = i === page ? " active" : "";
      const ariaCurrent = i === page ? ' aria-current="page"' : "";
      const pageUrl = buildPaginationUrl(i);
      html += `<div><a href="${pageUrl}" class="pagination-link${activeClass}"${ariaCurrent}>${i}</a></div>`;
    }

    if (endPage < totalPages) {
      if (endPage < totalPages - 1) {
        html += `<span class="pagination-ellipsis">...</span>`;
      }
      const urlLast = buildPaginationUrl(totalPages);
      html += `<div><a href="${urlLast}" class="pagination-link">${totalPages}</a></div>`;
    }

    const nextUrl = page < totalPages ? buildPaginationUrl(page + 1) : "#";
    const nextDisabled = page >= totalPages ? " disabled" : "";
    const nextAria = page >= totalPages ? ' aria-disabled="true"' : "";
    html += `<div><a href="${nextUrl}" class="pagination-link${nextDisabled}"${nextAria}>Next</a></div>`;

    paginationContainer.innerHTML = html;
  }

  function fetchProducts() {
    showSkeleton();

    const apiEndpoint = getApiEndpoint();
    const url = `${apiEndpoint}?${getFilterParams()}`;

    ajax(url, {
      method: "GET",
      onSuccess: function (data) {
        renderProducts(data.products);
        renderPagination(data.pagination);
        updateBrowserUrl();
      },
      onError: function (error) {
        console.error("Error fetching products:", error);
        productGrid.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-state-icon">⚠️</div>
                        <h3>Error loading products</h3>
                        <p>Please try again later</p>
                    </div>
                `;
      },
    });
  }

  function updateBrowserUrl() {
    const newUrl = window.location.pathname + buildPaginationUrl(currentPage);
    window.history.pushState(null, "", newUrl);
  }

  function resetToFirstPage() {
    currentPage = 1;
    fetchProducts();
  }

  function goToPage(page) {
    currentPage = page;
    fetchProducts();
  }

  searchInput.addEventListener("input", debounce(resetToFirstPage, 500));

  limitSelect.addEventListener("change", resetToFirstPage);

  if (applyFiltersBtn) {
    applyFiltersBtn.addEventListener("click", resetToFirstPage);
  }

  if (clearFiltersBtn) {
    clearFiltersBtn.addEventListener("click", function () {
      searchInput.value = "";
      categoryCheckboxes.forEach(cb => cb.checked = false);
      updateDropdownLabel();
      minPriceInput.value = "";
      maxPriceInput.value = "";
      resetToFirstPage();
    });
  }

  searchInput.addEventListener("keypress", function (e) {
    if (e.key === "Enter") {
      resetToFirstPage();
    }
  });

  document.addEventListener("click", (e) => {
    if (e.target.classList.contains("pagination-link")) {
      if (e.target.classList.contains("disabled")) {
        e.preventDefault();
        return;
      }

      e.preventDefault();
      const url = new URL(e.target.href, window.location.origin);
      const page = parseInt(url.searchParams.get("page"));
      if (page) goToPage(page);
      return;
    }

    if (e.target.classList.contains("pagination-btn") && !e.target.disabled) {
      const page = parseInt(e.target.dataset.page);
      if (page) goToPage(page);
    }
  });

  window.addEventListener("popstate", function () {
    initFromUrl();
    fetchProducts();
  });

  function initFromUrl() {
    const params = new URLSearchParams(window.location.search);

    if (params.has("search")) searchInput.value = params.get("search");

    categoryCheckboxes.forEach(cb => cb.checked = false);
    const categories = params.getAll("category[]");
    categories.forEach(catId => {
      const checkbox = Array.from(categoryCheckboxes).find(cb => cb.value === catId);
      if (checkbox) checkbox.checked = true;
    });
    updateDropdownLabel();

    if (params.has("min_price")) minPriceInput.value = params.get("min_price");
    if (params.has("max_price")) maxPriceInput.value = params.get("max_price");
    if (params.has("limit")) limitSelect.value = params.get("limit");
    if (params.has("page")) currentPage = parseInt(params.get("page"));
  }

  initFromUrl();
});
