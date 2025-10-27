document.addEventListener("DOMContentLoaded", function () {
  const searchInput = document.getElementById("search-input");
  const categoryFilter = document.getElementById("category-filter");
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

  function debounce(func, delay) {
    return function () {
      const context = this;
      const args = arguments;
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => func.apply(context, args), delay);
    };
  }

  function buildUrlParams(page, includeAjax) {
    const params = new URLSearchParams();

    const search = searchInput.value.trim();
    const category = categoryFilter.value;
    const minPrice = minPriceInput.value.trim();
    const maxPrice = maxPriceInput.value.trim();
    const limit = limitSelect.value;

    if (search) params.set("search", search);
    if (category) params.set("category", category);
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
        const categoryName = product.category_name || "";

        return `
                <div class="product-card${outOfStock}">
                    <a href="/products/${
                      product.id
                    }" style="text-decoration: none; color: inherit;">
                        <div class="product-image-wrapper">
                            <img src="${imageSrc}" alt="${product.name}" class="product-image"
                                 onerror="this.onerror=null; this.src='/assets/placeholder.png'">
                        </div>
                        <div class="product-info">
                            <h3 class="product-name">${product.name}</h3>
                            <p class="product-price">${price}</p>
                            <div class="product-meta">
                                <span class="product-stock">Stock: ${product.stock}</span>
                                ${
                                  categoryName
                                    ? `<span class="product-category">${categoryName}</span>`
                                    : ""
                                }
                            </div>
                            <a href="${storeLink}" class="product-store-tag" onclick="event.stopPropagation()">${storeName}</a>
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

    // Previous button (always shown, disabled on first page)
    const prevUrl = page > 1 ? buildPaginationUrl(page - 1) : "#";
    const prevDisabled = page <= 1 ? " disabled" : "";
    const prevAria = page <= 1 ? ' aria-disabled="true"' : "";
    html += `<div><a href="${prevUrl}" class="pagination-link${prevDisabled}"${prevAria}>Previous</a></div>`;

    // Page numbers with ellipsis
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

    // Next button (always shown, disabled on last page)
    const nextUrl = page < totalPages ? buildPaginationUrl(page + 1) : "#";
    const nextDisabled = page >= totalPages ? " disabled" : "";
    const nextAria = page >= totalPages ? ' aria-disabled="true"' : "";
    html += `<div><a href="${nextUrl}" class="pagination-link${nextDisabled}"${nextAria}>Next</a></div>`;

    paginationContainer.innerHTML = html;
  }

  function fetchProducts() {
    showSkeleton();

    const currentPath = window.location.pathname;
    const url = `${currentPath}?${getFilterParams()}`;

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

  // Search input: debounced auto-trigger (as per spec)
  searchInput.addEventListener("input", debounce(resetToFirstPage, 500));

  // Items per page: immediate trigger
  limitSelect.addEventListener("change", resetToFirstPage);

  // Apply filters button: manual trigger for category and price filters
  if (applyFiltersBtn) {
    applyFiltersBtn.addEventListener("click", resetToFirstPage);
  }

  // Clear filters button
  if (clearFiltersBtn) {
    clearFiltersBtn.addEventListener("click", function () {
      searchInput.value = "";
      categoryFilter.value = "";
      minPriceInput.value = "";
      maxPriceInput.value = "";
      resetToFirstPage();
    });
  }

  // Enter key on search input triggers filter
  searchInput.addEventListener("keypress", function (e) {
    if (e.key === "Enter") {
      resetToFirstPage();
    }
  });

  document.addEventListener("click", (e) => {
    // Handle pagination link clicks (server-rendered <a> tags)
    if (e.target.classList.contains("pagination-link")) {
      // Skip if disabled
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

    // Handle pagination button clicks (JS-rendered <button> tags - legacy support)
    if (e.target.classList.contains("pagination-btn") && !e.target.disabled) {
      const page = parseInt(e.target.dataset.page);
      if (page) goToPage(page);
    }
  });

  // Handle browser back/forward buttons
  window.addEventListener("popstate", function () {
    initFromUrl();
    fetchProducts();
  });

  // Initialize filters from URL on page load
  function initFromUrl() {
    const params = new URLSearchParams(window.location.search);

    if (params.has("search")) searchInput.value = params.get("search");
    if (params.has("category")) categoryFilter.value = params.get("category");
    if (params.has("min_price")) minPriceInput.value = params.get("min_price");
    if (params.has("max_price")) maxPriceInput.value = params.get("max_price");
    if (params.has("limit")) limitSelect.value = params.get("limit");
    if (params.has("page")) currentPage = parseInt(params.get("page"));
  }

  // Initialize from URL on page load (for direct navigation to filtered URLs)
  initFromUrl();
});
