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
  const totalCountEl = document.getElementById("total-count");

  let currentPage = 1;
  let isDropdownOpen = false;

  function getApiEndpoint() {
    return "/api/products";
  }

  function toggleDropdown() {
    isDropdownOpen = !isDropdownOpen;
    categoryDropdownMenu.style.display = isDropdownOpen ? "block" : "none";
    categoryDropdownBtn.setAttribute("aria-expanded", isDropdownOpen);
  }

  function closeDropdown() {
    isDropdownOpen = false;
    categoryDropdownMenu.style.display = "none";
    categoryDropdownBtn.setAttribute("aria-expanded", "false");
  }

  function updateDropdownLabel() {
    const checkedCheckboxes = Array.from(categoryCheckboxes).filter((cb) => cb.checked);
    if (checkedCheckboxes.length === 0) {
      categoryDropdownLabel.textContent = "All Categories";
    } else if (checkedCheckboxes.length === 1) {
      const label = checkedCheckboxes[0].nextSibling.textContent.trim();
      categoryDropdownLabel.textContent = label;
    } else {
      categoryDropdownLabel.textContent = `${checkedCheckboxes.length} Categories`;
    }
  }

  categoryDropdownBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    toggleDropdown();
  });

  document.addEventListener("click", function (e) {
    if (!categoryDropdownMenu.contains(e.target) && e.target !== categoryDropdownBtn) {
      closeDropdown();
    }
  });

  categoryDropdownMenu.addEventListener("click", function (e) {
    e.stopPropagation();
  });

  categoryCheckboxes.forEach((checkbox) => {
    checkbox.addEventListener("change", updateDropdownLabel);
  });

  function getSelectedCategories() {
    return Array.from(categoryCheckboxes)
      .filter((cb) => cb.checked)
      .map((cb) => cb.value);
  }

  function buildUrlParams(page) {
    const params = new URLSearchParams();

    const search = searchInput.value.trim();
    const categories = getSelectedCategories();
    const minPrice = minPriceInput.value.trim();
    const maxPrice = maxPriceInput.value.trim();
    const limit = limitSelect.value;

    if (search) params.set("search", search);
    categories.forEach((catId) => params.append("category[]", catId));
    if (minPrice) params.set("min_price", minPrice);
    if (maxPrice) params.set("max_price", maxPrice);
    if (limit) params.set("limit", limit);
    if (page) params.set("page", page);

    return params.toString();
  }

  function getFilterParams() {
    return buildUrlParams(currentPage);
  }

  function buildPaginationUrl(page) {
    return "?" + buildUrlParams(page);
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
                    <div class="empty-icon" aria-hidden="true">🔍</div>
                    <p class="empty-title">No products found</p>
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

        const categories = product.categories ? product.categories.split(", ") : [];
        const firstCategory = categories[0] || null;
        const remainingCount = categories.length - 1;

        const categoryBadges = firstCategory
          ? `
          <div class="product-category-badges">
            <span class="category-badge">${firstCategory}</span>
            ${
              remainingCount > 0
                ? `<span class="category-badge category-badge-more">+${remainingCount}</span>`
                : ""
            }
          </div>
        `
          : "";

        return `
                <div class="product-card${outOfStock}">
                    <a href="/products/${
                      product.id
                    }" style="text-decoration: none; color: inherit;">
                        <div class="product-image-wrapper">
                            ${categoryBadges}
                            <img src="${imageSrc}" alt="${escapeHtml(
          product.name
        )}" class="product-image"
                                 loading="lazy"
                                 onerror="this.onerror=null; this.src='/assets/product-placeholder.png';">
                        </div>
                        <div class="product-info">
                            <h2 class="product-name">${escapeHtml(product.name)}</h2>
                            <p class="product-price">${price}</p>
                            <div class="product-meta">
                                <span class="product-stock">Stock: ${product.stock}</span>
                            </div>
                            <a href="${storeLink}" class="product-store-tag" onclick="event.stopPropagation()">${escapeHtml(
          storeName
        )}</a>
                        </div>
                    </a>
                </div>
            `;
      })
      .join("");

    updateResultsCount(products.length);
  }

  function updateResultsCount(count, total) {
    if (resultsCountEl) {
      resultsCountEl.textContent = count;
    }
    if (totalCountEl && total !== undefined) {
      totalCountEl.textContent = total;
    }
  }

  function renderPagination(pagination) {
    const { page, totalPages } = pagination;

    if (totalPages <= 1) {
      paginationContainer.innerHTML = "";
      return;
    }

    let html = "";

    const prevDisabled = page <= 1 ? " disabled" : "";
    const prevDisabledAttr = page <= 1 ? " disabled" : "";
    const prevAria = page <= 1 ? ' aria-disabled="true"' : "";
    html += `<button class="pagination-btn${prevDisabled}" data-page="${
      page - 1
    }"${prevDisabledAttr}${prevAria}>Previous</button>`;

    const maxButtons = 5;
    let startPage = Math.max(1, page - Math.floor(maxButtons / 2));
    let endPage = Math.min(totalPages, startPage + maxButtons - 1);

    if (endPage - startPage < maxButtons - 1) {
      startPage = Math.max(1, endPage - maxButtons + 1);
    }

    if (startPage > 1) {
      html += `<button class="pagination-btn" data-page="1">1</button>`;
      if (startPage > 2) {
        html += `<span class="pagination-ellipsis">...</span>`;
      }
    }

    for (let i = startPage; i <= endPage; i++) {
      const activeClass = i === page ? " active" : "";
      const ariaCurrent = i === page ? ' aria-current="page"' : "";
      html += `<button class="pagination-btn${activeClass}" data-page="${i}"${ariaCurrent}>${i}</button>`;
    }

    if (endPage < totalPages) {
      if (endPage < totalPages - 1) {
        html += `<span class="pagination-ellipsis">...</span>`;
      }
      html += `<button class="pagination-btn" data-page="${totalPages}">${totalPages}</button>`;
    }

    const nextDisabled = page >= totalPages ? " disabled" : "";
    const nextDisabledAttr = page >= totalPages ? " disabled" : "";
    const nextAria = page >= totalPages ? ' aria-disabled="true"' : "";
    html += `<button class="pagination-btn${nextDisabled}" data-page="${
      page + 1
    }"${nextDisabledAttr}${nextAria}>Next</button>`;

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
        if (data.pagination && data.pagination.total !== undefined) {
          updateResultsCount(data.products.length, data.pagination.total);
        }
      },
      onError: function (error) {
        console.error("Error fetching products:", error);
        productGrid.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-icon" aria-hidden="true">⚠️</div>
                        <p class="empty-title">Error loading products</p>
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
      categoryCheckboxes.forEach((cb) => (cb.checked = false));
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

    categoryCheckboxes.forEach((cb) => (cb.checked = false));
    const categories = params.getAll("category[]");
    categories.forEach((catId) => {
      const checkbox = Array.from(categoryCheckboxes).find((cb) => cb.value === catId);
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
