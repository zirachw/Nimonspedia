document.addEventListener("DOMContentLoaded", function () {
  initializeOrders();
  initializeOrderDetail();
});

let currentOrderId = null;

function initializeOrders() {
  setupStatusTabs();
  setupViewDetailButtons();
  setupBrowserNavigation();
  setupPagination();
  setupItemsPerPage();
}

function initializeOrderDetail() {
  setupConfirmButton();
  setupRejectionModal();
}

function setupConfirmButton() {
  const confirmBtn = document.querySelector('.confirm-btn');
  if (!confirmBtn) return;

  confirmBtn.addEventListener('click', function() {
    if (this.disabled) return;

    const orderId = this.getAttribute('data-order-id');
    const deliveryTime = this.getAttribute('data-delivery-time');

    if (!deliveryTime) {
      openConfirmModal(orderId);
      return;
    }

    const currentDate = new Date();
    const deliveryDate = new Date(deliveryTime);

    if (currentDate >= deliveryDate) {
      openConfirmModal(orderId);
    } else {
      showToast('Package has not arrived yet. Please wait until the estimated delivery time.', 'warning');
    }
  });
}

function openConfirmModal(orderId) {
  currentOrderId = orderId;
  const modal = document.getElementById('confirm-modal');
  if (modal) {
    modal.style.display = 'flex';
  }
}

function setupRejectionModal() {
  const viewRejectionBtn = document.getElementById('view-rejection-reason');
  const rejectionModal = document.getElementById('rejection-modal');
  const closeRejectionBtn = document.getElementById('close-rejection-btn');

  if (viewRejectionBtn && rejectionModal) {
    viewRejectionBtn.addEventListener('click', function(e) {
      e.preventDefault();
      rejectionModal.style.display = 'flex';
    });
  }

  if (closeRejectionBtn && rejectionModal) {
    closeRejectionBtn.addEventListener('click', function() {
      rejectionModal.style.display = 'none';
    });
  }

  const cancelConfirmBtn = document.getElementById('cancel-confirm');
  const confirmReceivedBtn = document.getElementById('confirm-received');
  const confirmModal = document.getElementById('confirm-modal');

  if (cancelConfirmBtn && confirmModal) {
    cancelConfirmBtn.addEventListener('click', function() {
      confirmModal.style.display = 'none';
      currentOrderId = null;
    });
  }

  if (confirmReceivedBtn) {
    confirmReceivedBtn.addEventListener('click', function() {
      if (!currentOrderId) return;

      ajax(`/api/orders/${currentOrderId}/confirm`, {
        method: 'POST',
        onSuccess: function(data) {
          if (data.success) {
            showToast('Order confirmed successfully!', 'success');
            setTimeout(() => {
              window.location.reload();
            }, 1000);
          } else {
            showToast(data.message || 'Failed to confirm order', 'error');
          }
        },
        onError: function(error) {
          showToast('Failed to confirm order', 'error');
          console.error('Error:', error);
        }
      });

      if (confirmModal) {
        confirmModal.style.display = 'none';
      }
    });
  }

  if (confirmModal) {
    confirmModal.addEventListener('click', function(e) {
      if (e.target === this) {
        this.style.display = 'none';
        currentOrderId = null;
      }
    });
  }

  if (rejectionModal) {
    rejectionModal.addEventListener('click', function(e) {
      if (e.target === this) {
        this.style.display = 'none';
      }
    });
  }
}

function setupBrowserNavigation() {
  window.addEventListener("popstate", function (event) {
    if (event.state && event.state.status !== undefined) {
      const status = event.state.status;

      const tabs = document.querySelectorAll(".status-tab");
      tabs.forEach((tab) => {
        const tabStatus = tab.getAttribute("data-status");
        if (tabStatus === status) {
          tab.classList.add("active");
        } else {
          tab.classList.remove("active");
        }
      });
      loadOrdersWithoutHistory(status);
    }
  });
}

function loadOrdersWithoutHistory(status = "") {
  const ordersList = document.getElementById("orders-list");
  if (!ordersList) return;

  ordersList.innerHTML = generateSkeletonCards(3);

  let url = "/api/orders";
  if (status) {
    url += `?status=${status}`;
  }

  ajax(url, {
    method: "GET",
    onSuccess: function (data) {
      if (data.success) {
        if (data.orders && data.orders.length > 0) {
          ordersList.innerHTML = data.orders.map((order) => renderOrderCard(order)).join("");
          setupViewDetailButtons();
        } else {
          ordersList.innerHTML = renderEmptyState(status);
        }
      }
    },
    onError: function (error) {
      console.error("Error loading orders:", error);
      ordersList.innerHTML = `
                <div class="empty-state white-box">
                    <div class="empty-icon">⚠️</div>
                    <h3>Failed to load orders</h3>
                    <p>An error occurred, please try again.</p>
                </div>
            `;
    },
  });
}

function setupStatusTabs() {
  const tabs = document.querySelectorAll(".status-tab");

  tabs.forEach((tab) => {
    tab.addEventListener("click", function (e) {
      e.preventDefault();
      const status = this.getAttribute("data-status");
      tabs.forEach((t) => t.classList.remove("active"));
      this.classList.add("active");
      loadOrders(status);
    });
  });
}

function setupViewDetailButtons() {
  const viewDetailBtns = document.querySelectorAll(".view-detail-btn");

  viewDetailBtns.forEach((btn) => {
    btn.addEventListener("click", function () {
      const orderId = this.getAttribute("data-order-id");
      viewOrderDetail(orderId);
    });
  });
}

function viewOrderDetail(orderId) {
  window.location.href = `/orders/${orderId}`;
}

function loadOrders(status = "", page = 1, limit = null) {
  const ordersList = document.getElementById("orders-list");
  if (!ordersList) return;

  ordersList.innerHTML = generateSkeletonCards(3);

  let url = "/api/orders";
  const params = [];
  if (status) params.push(`status=${status}`);
  if (page > 1) params.push(`page=${page}`);
  if (limit) params.push(`limit=${limit}`);
  if (params.length > 0) url += "?" + params.join("&");

  ajax(url, {
    method: "GET",
    onSuccess: function (data) {
      if (data.success) {
        let newUrl = "/orders";
        const urlParams = [];
        if (status) urlParams.push(`status=${status}`);
        if (page > 1) urlParams.push(`page=${page}`);
        if (limit) urlParams.push(`limit=${limit}`);
        if (urlParams.length > 0) newUrl += "?" + urlParams.join("&");

        window.history.pushState({ status: status, page: page, limit: limit }, "", newUrl);

        if (data.orders && data.orders.length > 0) {
          ordersList.innerHTML = data.orders.map((order) => renderOrderCard(order)).join("");

          setupViewDetailButtons();
        } else {
          ordersList.innerHTML = renderEmptyState(status);
        }

        updatePagination(data.pagination);
        updateResultsInfo(data.orders.length, data.pagination.totalOrders);
      } else {
        throw new Error(data.error || "Failed to load orders");
      }
    },
    onError: function (error) {
      console.error("Error loading orders:", error);
      ordersList.innerHTML = `
                <div class="empty-state white-box">
                    <div class="empty-icon">⚠️</div>
                    <h3>Failed to load orders</h3>
                    <p>An error occurred, please try again.</p>
                </div>
            `;
    },
  });
}

function renderOrderCard(order) {
  const statusClass = order.status.toLowerCase().replace(/_/g, "-");
  const statusLabel = order.status
    .replace(/_/g, " ")
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
  const orderDate = new Date(order.created_at);
  const formattedDate = orderDate.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const formattedTotal = new Intl.NumberFormat("id-ID").format(order.total_amount);

  return `
        <div class="order-card white-box" data-order-id="${order.id}">
            <div class="order-header">
                <div class="order-info">
                    <span class="order-icon">🛒</span>
                    <div class="order-meta">
                        <p class="order-store">${escapeHtml(order.store_name)}</p>
                        <p>Order ID: ${order.id}</p>
                    </div>
                </div>
                <div class="order-status-container">
                    <p class="status-badge status-${statusClass}">
                        ${statusLabel}
                        <p>${formattedDate}</p>
                    </p>
                </div>
            </div>
            <div class="order-preview">
                <p>${order.item_count} Product(s)</p>
            </div>
            <div class="order-footer">
                <div class="order-total">
                    <p class="total-label">Total Price</p>
                    <span class="total-value">Rp${formattedTotal}</span>
                </div>
                <button class="btn btn-link view-detail-btn" data-order-id="${order.id}">
                    View Transaction Details
                </button>
            </div>
        </div>
    `;
}

function renderEmptyState(status = "") {
  const emptyMessages = {
    waiting_approval: {
      title: "No orders waiting approval",
      desc: "Check back soon to see your pending orders",
    },
    approved: {
      title: "No approved orders",
      desc: "Your approved orders will show up here",
    },
    on_delivery: {
      title: "No orders in delivery",
      desc: "Track your shipments here once they're on the way",
    },
    received: {
      title: "No completed orders",
      desc: "Your order history will appear here",
    },
    rejected: {
      title: "No rejected orders",
      desc: "Rejected transactions will be listed here",
    },
  };

  const message = emptyMessages[status] || {
    title: "Your order list is empty",
    desc: "Discover amazing products and start shopping!",
  };

  const showButton = !status;

  return `
        <div class="empty-state white-box">
            <div class="empty-icon">🛍️</div>
            <h3>${message.title}</h3>
            <p>${message.desc}</p>
            ${showButton ? '<a href="/" class="btn btn-primary">Browse Products</a>' : ""}
        </div>
    `;
}

function generateSkeletonCards(count = 3) {
  const skeletonCard = `
        <div class="skeleton-order-card white-box">
            <div class="skeleton-header">
                <div class="skeleton-store-info">
                    <div class="skeleton skeleton-icon"></div>
                    <div class="skeleton-text-group">
                        <div class="skeleton skeleton-text large"></div>
                        <div class="skeleton skeleton-id"></div>
                    </div>
                </div>
                <div class="skeleton-status">
                    <div class="skeleton skeleton-badge"></div>
                    <div class="skeleton skeleton-text small"></div>
                </div>
            </div>
            <div class="skeleton-preview">
                <div class="skeleton skeleton-preview-text"></div>
            </div>
            <div class="skeleton-footer">
                <div class="skeleton-total">
                    <div class="skeleton skeleton-total-label"></div>
                    <div class="skeleton skeleton-total-value"></div>
                </div>
                <div class="skeleton-actions">
                    <div class="skeleton skeleton-button"></div>
                </div>
            </div>
        </div>
    `;

  return skeletonCard.repeat(count);
}

function setupPagination() {
  const paginationContainer = document.getElementById("pagination-container");
  if (!paginationContainer) return;

  paginationContainer.addEventListener("click", function (e) {
    const btn = e.target.closest(".pagination-btn");
    if (!btn || btn.classList.contains("active")) return;

    const page = parseInt(btn.getAttribute("data-page"));
    const urlParams = new URLSearchParams(window.location.search);
    const status = urlParams.get("status") || "";
    const limit = urlParams.get("limit") || null;

    loadOrders(status, page, limit);
  });
}

function updatePagination(pagination) {
  if (!pagination) return;

  const paginationContainer = document.getElementById("pagination-container");
  const mainContent = document.querySelector(".main-content");

  if (pagination.totalPages <= 1) {
    if (paginationContainer) {
      paginationContainer.remove();
    }
    return;
  }

  const { currentPage, totalPages } = pagination;
  const maxVisible = 5;
  let startPage = Math.max(1, currentPage - Math.floor(maxVisible / 2));
  let endPage = Math.min(totalPages, startPage + maxVisible - 1);

  if (endPage - startPage < maxVisible - 1) {
    startPage = Math.max(1, endPage - maxVisible + 1);
  }

  let html = "";

  if (currentPage > 1) {
    html += `<button class="pagination-btn" data-page="1" title="First">«</button>`;
    html += `<button class="pagination-btn" data-page="${
      currentPage - 1
    }" title="Previous">‹</button>`;
  }

  for (let i = startPage; i <= endPage; i++) {
    html += `<button class="pagination-btn ${
      i === currentPage ? "active" : ""
    }" data-page="${i}">${i}</button>`;
  }

  if (currentPage < totalPages) {
    html += `<button class="pagination-btn" data-page="${currentPage + 1}" title="Next">›</button>`;
    html += `<button class="pagination-btn" data-page="${totalPages}" title="Last">»</button>`;
  }

  if (paginationContainer) {
    paginationContainer.innerHTML = html;
  } else {
    const newPagination = document.createElement("div");
    newPagination.id = "pagination-container";
    newPagination.className = "pagination";
    newPagination.innerHTML = html;
    mainContent.appendChild(newPagination);

    setupPagination();
  }
}

function setupItemsPerPage() {
  const itemsPerPageSelect = document.getElementById("items-per-page");
  if (!itemsPerPageSelect) return;

  itemsPerPageSelect.addEventListener("change", function () {
    const limit = parseInt(this.value);
    const urlParams = new URLSearchParams(window.location.search);
    const status = urlParams.get("status") || "";

    loadOrders(status, 1, limit);
  });
}

function updateResultsInfo(resultsCount, totalCount) {
  const resultsCountElement = document.getElementById("results-count");
  const totalCountElement = document.getElementById("total-count");

  if (resultsCountElement) {
    resultsCountElement.textContent = resultsCount;
  }
  if (totalCountElement) {
    totalCountElement.textContent = totalCount;
  }
}
