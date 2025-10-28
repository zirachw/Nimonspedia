document.addEventListener("DOMContentLoaded", function () {
  const searchInput = document.getElementById("search-input");
  const categoryDropdownBtn = document.getElementById("category-dropdown-btn");
  const categoryDropdownMenu = document.getElementById("category-dropdown-menu");
  const categoryDropdownLabel = document.getElementById("category-dropdown-label");
  const categoryCheckboxes = document.querySelectorAll(".category-checkbox");
  const minPriceInput = document.getElementById("min-price");
  const maxPriceInput = document.getElementById("max-price");
  const productGrid = document.getElementById("product-grid");
  const loadingIndicator = document.getElementById("loading-indicator");
  const applyFiltersBtn = document.getElementById("apply-filters");
  const clearFiltersBtn = document.getElementById("clear-filters");

  let currentPage = 2;
  let loading = false;
  let hasMore = true;
  let isDropdownOpen = false;
  let debounceTimer;
  const itemsPerLoad = 4;

  function getStoreId() {
    const match = window.location.pathname.match(/^\/stores\/(\d+)/);
    return match ? match[1] : null;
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

  function buildUrlParams(includeAjax) {
    const params = new URLSearchParams();

    const search = searchInput.value.trim();
    const categories = getSelectedCategories();
    const minPrice = minPriceInput.value.trim();
    const maxPrice = maxPriceInput.value.trim();

    if (search) params.set("search", search);
    categories.forEach((catId) => params.append("category[]", catId));
    if (minPrice) params.set("min_price", minPrice);
    if (maxPrice) params.set("max_price", maxPrice);
    if (includeAjax) {
      params.set("limit", itemsPerLoad);
      params.set("page", currentPage);
      params.set("ajax", "1");
    }

    return params.toString();
  }

  function buildApiUrl(page) {
    const storeId = getStoreId();
    const params = new URLSearchParams();

    const search = searchInput.value.trim();
    const categories = getSelectedCategories();
    const minPrice = minPriceInput.value.trim();
    const maxPrice = maxPriceInput.value.trim();

    if (search) params.set("search", search);
    categories.forEach((catId) => params.append("category[]", catId));
    if (minPrice) params.set("min_price", minPrice);
    if (maxPrice) params.set("max_price", maxPrice);
    params.set("limit", itemsPerLoad);
    params.set("page", page);
    params.set("ajax", "1");

    return `/stores/${storeId}/products?${params.toString()}`;
  }

  function renderProductCard(product) {
    const outOfStock = product.stock == 0 ? " out-of-stock" : "";
    const imageSrc = product.image_path || "/assets/placeholder.png";
    const price = new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(product.price);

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
        <a href="/products/${product.id}" style="text-decoration: none; color: inherit;">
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
          </div>
        </a>
      </div>
    `;
  }

  function appendProducts(products) {
    products.forEach((product) => {
      const html = renderProductCard(product);
      productGrid.insertAdjacentHTML("beforeend", html);
    });
  }

  function showEmptyState() {
    productGrid.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🔍</div>
        <h3>No products found</h3>
        <p>Try adjusting your search or filters</p>
      </div>
    `;
  }

  function showLoadingIndicator() {
    if (loadingIndicator) {
      loadingIndicator.style.display = "block";
    }
  }

  function hideLoadingIndicator() {
    if (loadingIndicator) {
      loadingIndicator.style.display = "none";
    }
  }

  function loadMoreProducts() {
    if (loading || !hasMore) return;

    loading = true;
    showLoadingIndicator();

    const url = buildApiUrl(currentPage);

    ajax(url, {
      method: "GET",
      onSuccess: function (data) {
        if (currentPage === 1 && data.products.length === 0) {
          showEmptyState();
        } else {
          appendProducts(data.products);
        }

        hasMore = currentPage < data.pagination.totalPages;
        loading = false;
        hideLoadingIndicator();

        if (hasMore) {
          currentPage++;
        }
      },
      onError: function (error) {
        console.error("Error loading products:", error);
        loading = false;
        hideLoadingIndicator();
      },
    });
  }

  function handleScroll() {
    const scrollTop = window.scrollY;
    const windowHeight = window.innerHeight;
    const documentHeight = document.documentElement.scrollHeight;

    const scrollThreshold = 100;
    const distanceFromBottom = documentHeight - (scrollTop + windowHeight);

    if (distanceFromBottom < scrollThreshold && !loading && hasMore) {
      loadMoreProducts();
    }
  }

  function throttle(func, delay) {
    let timeout = null;
    return function (...args) {
      if (!timeout) {
        timeout = setTimeout(() => {
          func.apply(this, args);
          timeout = null;
        }, delay);
      }
    };
  }

  function debounce(func, delay) {
    return function () {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => func.apply(this, arguments), delay);
    };
  }

  function updateBrowserUrl() {
    const storeId = getStoreId();
    const urlParams = buildUrlParams(false);
    const newUrl = urlParams ? `/stores/${storeId}?${urlParams}` : `/stores/${storeId}`;
    window.history.pushState(null, "", newUrl);
  }

  function resetFilters() {
    currentPage = 1;
    hasMore = true;
    productGrid.innerHTML = "";
    updateBrowserUrl();
    loadMoreProducts();
  }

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
  }

  window.addEventListener("scroll", throttle(handleScroll, 200));

  if (applyFiltersBtn) {
    applyFiltersBtn.addEventListener("click", resetFilters);
  }

  if (clearFiltersBtn) {
    clearFiltersBtn.addEventListener("click", function () {
      searchInput.value = "";
      categoryCheckboxes.forEach((cb) => (cb.checked = false));
      updateDropdownLabel();
      minPriceInput.value = "";
      maxPriceInput.value = "";
      resetFilters();
    });
  }

  searchInput.addEventListener("input", debounce(resetFilters, 500));

  searchInput.addEventListener("keypress", function (e) {
    if (e.key === "Enter") {
      resetFilters();
    }
  });

  window.addEventListener("popstate", function () {
    initFromUrl();
    resetFilters();
  });

  initFromUrl();
  loadMoreProducts();
});
