document.addEventListener("DOMContentLoaded", function () {
  initializeOrderActions();
  initializeAjaxFiltering();
});

function initializeOrderActions() {
  const viewButtons = document.querySelectorAll(".btn-view");
  viewButtons.forEach((button) => {
    button.addEventListener("click", function () {
      const orderId = this.getAttribute("data-id");
      window.location.href = `/seller/orders/${orderId}`;
    });
  });

  const approveButtons = document.querySelectorAll(".btn-approve");
  approveButtons.forEach((button) => {
    button.addEventListener("click", function () {
      const orderId = this.getAttribute("data-id");
      showConfirmModal("Approve Order", "Are you sure you want to approve this order?", () =>
        handleOrderAction(orderId, "approve", this)
      );
    });
  });

  const rejectButtons = document.querySelectorAll(".btn-reject");
  rejectButtons.forEach((button) => {
    button.addEventListener("click", function () {
      const orderId = this.getAttribute("data-id");
      showRejectModal(orderId, this);
    });
  });

  const shipButtons = document.querySelectorAll(".btn-ship");
  shipButtons.forEach((button) => {
    button.addEventListener("click", function () {
      const orderId = this.getAttribute("data-id");
      showShipModal(orderId, this);
    });
  });
}

function showConfirmModal(title, message, onConfirm, isDanger = false) {
  // Create modal if it doesn't exist
  let modal = document.getElementById("confirmModal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "confirmModal";
    modal.className = "modal";
    modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3 id="confirmModalTitle"></h3>
                    <button class="modal-close" onclick="closeConfirmModal()">&times;</button>
                </div>
                <div class="modal-body">
                    <p id="confirmModalMessage"></p>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="closeConfirmModal()">Cancel</button>
                    <button class="btn ${
                      isDanger ? "btn-danger" : "btn-primary"
                    }" id="confirmModalBtn">Confirm</button>
                </div>
            </div>
        `;
    document.body.appendChild(modal);
  }

  // Update content
  document.getElementById("confirmModalTitle").textContent = title;
  document.getElementById("confirmModalMessage").textContent = message;

  const confirmBtn = document.getElementById("confirmModalBtn");
  confirmBtn.className = isDanger ? "btn btn-danger" : "btn btn-primary";

  // Remove old event listeners by cloning
  const newConfirmBtn = confirmBtn.cloneNode(true);
  confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);

  // Add new event listener
  newConfirmBtn.addEventListener("click", function () {
    closeConfirmModal();
    onConfirm();
  });

  modal.classList.add("show");
}

function closeConfirmModal() {
  const modal = document.getElementById("confirmModal");
  if (modal) {
    modal.classList.remove("show");
  }
}

// Close modal when clicking outside
document.addEventListener("click", function (e) {
  const modal = document.getElementById("confirmModal");
  if (modal && e.target === modal) {
    closeConfirmModal();
  }
});

function showRejectModal(orderId, button) {
  let modal = document.getElementById("rejectModal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "rejectModal";
    modal.className = "modal";
    modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Reject Order</h3>
                    <button class="modal-close" onclick="closeRejectModal()">&times;</button>
                </div>
                <div class="modal-body">
                    <p>Please provide a reason for rejecting this order. The buyer will be refunded.</p>
                    <div style="margin-top: 1rem;">
                        <label for="rejectReason" style="display: block; margin-bottom: 0.5rem; font-weight: 600;">Reject Reason *</label>
                        <textarea 
                            id="rejectReason" 
                            rows="4" 
                            style="width: 100%; padding: 0.5rem; border: 2px solid #dee2e6; border-radius: 4px; font-family: var(--font-family); resize: vertical;"
                            placeholder="Enter reason for rejection..."
                            required
                        ></textarea>
                        <div id="rejectReasonError" style="color: #dc3545; font-size: 0.875rem; margin-top: 0.25rem; display: none;"></div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="closeRejectModal()">Cancel</button>
                    <button class="btn btn-danger" id="rejectConfirmBtn">Reject Order</button>
                </div>
            </div>
        `;
    document.body.appendChild(modal);
  }

  // Clear previous input
  document.getElementById("rejectReason").value = "";
  document.getElementById("rejectReasonError").style.display = "none";

  const confirmBtn = document.getElementById("rejectConfirmBtn");
  const newConfirmBtn = confirmBtn.cloneNode(true);
  confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);

  newConfirmBtn.addEventListener("click", function () {
    const reason = document.getElementById("rejectReason").value.trim();
    const errorDiv = document.getElementById("rejectReasonError");

    if (!reason) {
      errorDiv.textContent = "Please provide a reason for rejection";
      errorDiv.style.display = "block";
      return;
    }

    if (reason.length < 10) {
      errorDiv.textContent = "Reason must be at least 10 characters";
      errorDiv.style.display = "block";
      return;
    }

    closeRejectModal();
    handleOrderAction(orderId, "reject", button, { reject_reason: reason });
  });

  modal.classList.add("show");
}

function closeRejectModal() {
  const modal = document.getElementById("rejectModal");
  if (modal) {
    modal.classList.remove("show");
  }
}

function showShipModal(orderId, button) {
  let modal = document.getElementById("shipModal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "shipModal";
    modal.className = "modal";
    modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Ship Order</h3>
                    <button class="modal-close" onclick="closeShipModal()">&times;</button>
                </div>
                <div class="modal-body">
                    <p>Please provide the estimated delivery date for this order.</p>
                    <div style="margin-top: 1rem;">
                        <label for="deliveryDate" style="display: block; margin-bottom: 0.5rem; font-weight: 600;">Estimated Delivery Date *</label>
                        <input 
                            type="date" 
                            id="deliveryDate" 
                            style="width: 100%; padding: 0.5rem; border: 2px solid #dee2e6; border-radius: 4px; font-family: var(--font-family);"
                            required
                        />
                        <div id="deliveryDateError" style="color: #dc3545; font-size: 0.875rem; margin-top: 0.25rem; display: none;"></div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="closeShipModal()">Cancel</button>
                    <button class="btn btn-primary" id="shipConfirmBtn">Ship Order</button>
                </div>
            </div>
        `;
    document.body.appendChild(modal);
  }

  // Set minimum date to today
  const today = new Date().toISOString().split("T")[0];
  const dateInput = document.getElementById("deliveryDate");
  dateInput.min = today;
  dateInput.value = "";
  document.getElementById("deliveryDateError").style.display = "none";

  const confirmBtn = document.getElementById("shipConfirmBtn");
  const newConfirmBtn = confirmBtn.cloneNode(true);
  confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);

  newConfirmBtn.addEventListener("click", function () {
    const deliveryDate = document.getElementById("deliveryDate").value;
    const errorDiv = document.getElementById("deliveryDateError");

    if (!deliveryDate) {
      errorDiv.textContent = "Please select an estimated delivery date";
      errorDiv.style.display = "block";
      return;
    }

    const selectedDate = new Date(deliveryDate);
    const todayDate = new Date(today);

    if (selectedDate < todayDate) {
      errorDiv.textContent = "Delivery date cannot be in the past";
      errorDiv.style.display = "block";
      return;
    }

    closeShipModal();
    handleOrderAction(orderId, "ship", button, { delivery_time: deliveryDate });
  });

  modal.classList.add("show");
}

function closeShipModal() {
  const modal = document.getElementById("shipModal");
  if (modal) {
    modal.classList.remove("show");
  }
}

function initializeAjaxFiltering() {
  // Handle search input
  const searchInput = document.getElementById("order-search-input");
  if (searchInput) {
    let searchTimeout;
    searchInput.addEventListener("input", function () {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        const searchValue = this.value.trim();
        const urlParams = new URLSearchParams(window.location.search);

        if (searchValue) {
          urlParams.set("search", searchValue);
        } else {
          urlParams.delete("search");
        }

        // Reset to page 1 when searching
        urlParams.delete("page");

        loadOrders(urlParams.toString());
      }, 500); // Debounce 500ms
    });
  }

  // Handle items per page dropdown
  const itemsPerPageSelect = document.getElementById("items-per-page");
  if (itemsPerPageSelect) {
    itemsPerPageSelect.addEventListener("change", function () {
      const urlParams = new URLSearchParams(window.location.search);
      urlParams.set("limit", this.value);
      urlParams.delete("page"); // Reset to page 1 when changing limit
      loadOrders(urlParams.toString());
    });
  }

  // Handle status tab clicks
  const statusTabs = document.querySelectorAll(".status-tab");
  statusTabs.forEach((tab) => {
    tab.addEventListener("click", function (e) {
      e.preventDefault();

      // Remove active class from all tabs
      statusTabs.forEach((t) => t.classList.remove("active"));
      // Add active class to clicked tab
      this.classList.add("active");

      const status = this.getAttribute("data-status");
      const urlParams = new URLSearchParams();

      if (status) {
        urlParams.set("status", status);
      }

      // Preserve search if exists
      const searchInput = document.getElementById("order-search-input");
      if (searchInput && searchInput.value.trim()) {
        urlParams.set("search", searchInput.value.trim());
      }

      // Preserve limit if exists
      const currentLimit = new URLSearchParams(window.location.search).get("limit");
      if (currentLimit) {
        urlParams.set("limit", currentLimit);
      }

      loadOrders(urlParams.toString());
    });
  });

  // Handle pagination clicks
  document.addEventListener("click", function (e) {
    if (e.target.closest(".pagination-btn:not(.disabled)")) {
      e.preventDefault();
      const btn = e.target.closest(".pagination-btn");
      const page = btn.getAttribute("data-page");
      const urlParams = new URLSearchParams(window.location.search);
      urlParams.set("page", page);
      loadOrders(urlParams.toString());
    }
  });
}

function loadOrders(queryString) {
  const ordersTable = document.querySelector(".orders-table");
  const emptyState = document.querySelector(".empty-state");
  const pagination = document.getElementById("pagination");
  const resultsInfo = document.querySelector(".results-info");

  // Get current limit from URL or items-per-page select
  const urlParams = new URLSearchParams(window.location.search);
  const itemsPerPageSelect = document.getElementById("items-per-page");
  const currentLimit =
    urlParams.get("limit") || (itemsPerPageSelect ? itemsPerPageSelect.value : "10");
  const skeletonCount = parseInt(currentLimit) || 10;

  // Show skeleton loading state
  if (ordersTable) {
    const tbody = ordersTable.querySelector("tbody");
    if (tbody) {
      tbody.innerHTML = generateSkeletonRows(skeletonCount);
    }
  } else if (emptyState) {
    emptyState.style.display = "none";
  }

  // Ensure queryString starts with ? or is empty
  const separator = queryString && !queryString.startsWith("?") ? "?" : "";
  const ajaxParam = queryString ? "&ajax=1" : "?ajax=1";

  ajax("/seller/orders" + separator + queryString + ajaxParam, {
    method: "GET",
    onSuccess: function (data) {
      if (data.success) {
        // Update URL without reloading
        const cleanQueryString = queryString.startsWith("?")
          ? queryString
          : queryString
          ? "?" + queryString
          : "";
        window.history.pushState({}, "", "/seller/orders" + cleanQueryString);

        // Update active status tab
        const urlParams = new URLSearchParams(queryString);
        const currentStatus = urlParams.get("status") || "";

        document.querySelectorAll(".status-tab").forEach((tab) => {
          const tabStatus = tab.getAttribute("data-status") || "";
          if (tabStatus === currentStatus) {
            tab.classList.add("active");
          } else {
            tab.classList.remove("active");
          }
        });

        // Update results info
        if (resultsInfo && data.orders) {
          const resultsCount = document.getElementById("results-count");
          const totalCount = document.getElementById("total-count");
          const itemsPerPage = document.getElementById("items-per-page");

          if (resultsCount) resultsCount.textContent = data.orders.length;
          if (totalCount) totalCount.textContent = data.pagination?.total || data.orders.length;
          if (itemsPerPage && data.limit) {
            itemsPerPage.value = data.limit;
          }
        }

        // Update table content
        if (data.orders && data.orders.length > 0) {
          if (emptyState) emptyState.style.display = "none";
          if (resultsInfo) resultsInfo.style.display = "flex";
          if (ordersTable) {
            ordersTable.style.display = "block";
            updateOrdersTable(data.orders);
          } else {
            // Create table if it doesn't exist
            const container = document.querySelector(".main-content");
            const tableHTML = createOrdersTable(data.orders);
            const tempDiv = document.createElement("div");
            tempDiv.innerHTML = tableHTML;
            if (emptyState) {
              emptyState.replaceWith(tempDiv.firstElementChild);
            } else {
              container.appendChild(tempDiv.firstElementChild);
            }
          }
        } else {
          if (ordersTable) ordersTable.style.display = "none";
          if (resultsInfo) resultsInfo.style.display = "none";

          // Get status-specific empty message
          const emptyMessages = {
            waiting_approval: "No orders waiting for approval",
            approved: "No approved orders yet",
            on_delivery: "No orders currently on delivery",
            received: "No completed orders yet",
            rejected: "No rejected orders",
          };
          const currentStatus = data.currentStatus || null;
          const message = emptyMessages[currentStatus] || "No orders found";

          if (emptyState) {
            emptyState.style.display = "block";
            emptyState.innerHTML = `
                        <div class="empty-icon">📦</div>
                        <h3>${message}</h3>
                        <p>Orders will appear here when customers make purchases</p>
                    `;
          } else {
            const container = document.querySelector(".main-content");
            const emptyDiv = document.createElement("div");
            emptyDiv.className = "empty-state white-box";
            emptyDiv.innerHTML = `
                        <div class="empty-icon">📦</div>
                        <h3>${message}</h3>
                        <p>Orders will appear here when customers make purchases</p>
                    `;
            if (ordersTable) {
              ordersTable.style.display = "none";
            }
            container.appendChild(emptyDiv);
          }
        }

        // Update pagination - only show if more than 1 page
        if (data.paginationHTML && data.pagination?.totalPages > 1) {
          if (pagination) {
            pagination.outerHTML = data.paginationHTML;
          } else {
            // Add pagination if it doesn't exist
            const container = document.querySelector(".main-content");
            const tempDiv = document.createElement("div");
            tempDiv.innerHTML = data.paginationHTML;
            container.appendChild(tempDiv.firstElementChild);
          }
        } else {
          // Hide pagination if 1 page or less
          if (pagination) {
            pagination.remove();
          }
        }

        // Reinitialize button listeners
        initializeOrderActions();

        // Reinitialize items-per-page listener
        const itemsPerPageSelect = document.getElementById("items-per-page");
        if (itemsPerPageSelect) {
          itemsPerPageSelect.addEventListener("change", function () {
            const urlParams = new URLSearchParams(window.location.search);
            urlParams.set("limit", this.value);
            urlParams.delete("page");
            loadOrders(urlParams.toString());
          });
        }
      }
    },
    onError: function (error) {
      console.error("Error loading orders:", error);

      // Show error state
      const ordersTable = document.querySelector(".orders-table");
      const emptyState = document.querySelector(".empty-state");

      if (ordersTable) ordersTable.style.display = "none";

      if (emptyState) {
        emptyState.style.display = "block";
        emptyState.innerHTML = `
          <div class="empty-icon">⚠️</div>
          <h3>Failed to load orders</h3>
          <p>Something went wrong. Please try again.</p>
        `;
      } else {
        const container = document.querySelector(".main-content");
        const errorDiv = document.createElement("div");
        errorDiv.className = "empty-state white-box";
        errorDiv.innerHTML = `
          <div class="empty-icon">⚠️</div>
          <h3>Failed to load orders</h3>
          <p>Something went wrong. Please try again.</p>
        `;
        container.appendChild(errorDiv);
      }
    },
  });
}

function updateOrdersTable(orders) {
  const tbody = document.querySelector(".orders-table tbody");
  if (!tbody) return;

  tbody.innerHTML = orders.map((order) => createOrderRow(order)).join("");
}

function createOrdersTable(orders) {
  return `
        <div class="orders-table">
            <table>
                <thead>
                    <tr>
                        <th>Order ID</th>
                        <th>Date</th>
                        <th>Buyer</th>
                        <th>Product List</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${orders.map((order) => createOrderRow(order)).join("")}
                </tbody>
            </table>
        </div>
    `;
}

function createOrderRow(order) {
  const productList =
    order.items && order.items.length > 0
      ? `<div class="product-list">
            ${order.items
              .slice(0, 2)
              .map(
                (item) =>
                  `<div class="product-item-small">${escapeHtml(item.product_name)} (×${
                    item.quantity
                  })</div>`
              )
              .join("")}
            ${
              order.items.length > 2
                ? `<div class="product-more">+${order.items.length - 2} more</div>`
                : ""
            }
           </div>`
      : "";

  const actions = createActionButtons(order);

  return `
        <tr>
            <td>#${order.id}</td>
            <td>${formatDate(order.created_at)}</td>
            <td>${escapeHtml(order.buyer_name)}</td>
            <td>${productList}</td>
            <td>Rp ${formatNumber(order.total_amount)}</td>
            <td>
                <span class="status-badge status-${order.status}">
                    ${formatStatus(order.status)}
                </span>
            </td>
            <td>
                <div class="action-buttons">
                    ${actions}
                </div>
            </td>
        </tr>
    `;
}

function createActionButtons(order) {
  let buttons = `<button class="btn-sm btn-view" data-id="${order.id}" type="button">View</button>`;

  if (order.status === "waiting_approval") {
    buttons += `
            <button class="btn-sm btn-success btn-approve" data-id="${order.id}" type="button">Approve</button>
            <button class="btn-sm btn-danger btn-reject" data-id="${order.id}" type="button">Reject</button>
        `;
  } else if (order.status === "approved") {
    buttons += `<button class="btn-sm btn-primary btn-ship" data-id="${order.id}" type="button">Ship</button>`;
  }

  return buttons;
}

function formatDate(dateString) {
  const date = new Date(dateString);
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

function formatStatus(status) {
  return status
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function generateSkeletonRows(count = 5) {
  const skeletonRow = `
    <tr class="skeleton-row">
      <td><div class="skeleton skeleton-text"></div></td>
      <td><div class="skeleton skeleton-text"></div></td>
      <td><div class="skeleton skeleton-text"></div></td>
      <td><div class="skeleton skeleton-text large"></div></td>
      <td><div class="skeleton skeleton-text"></div></td>
      <td><div class="skeleton skeleton-badge"></div></td>
      <td>
        <div class="skeleton-actions">
          <div class="skeleton skeleton-button"></div>
        </div>
      </td>
    </tr>
  `;

  return skeletonRow.repeat(count);
}

function handleOrderAction(orderId, action, button, additionalData = {}) {
  const originalText = button.textContent;
  button.disabled = true;
  button.textContent = "Processing...";

  // Build form data
  const formData = new URLSearchParams();
  formData.append("id", orderId);

  // Add additional data (reject_reason or estimated_delivery_date)
  for (const key in additionalData) {
    if (additionalData.hasOwnProperty(key)) {
      formData.append(key, additionalData[key]);
    }
  }

  ajax("/seller/orders/" + orderId + "/" + action, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: formData.toString(),
    onSuccess: function (result) {
      if (result.success) {
        showToast(result.message, "success");

        // Check if we're on the detail page or orders list page
        const isDetailPage =
          window.location.pathname.includes("/seller/orders/") &&
          window.location.pathname.split("/").length > 3;

        if (isDetailPage) {
          // Redirect to orders list if on detail page
          setTimeout(function () {
            window.location.href = "/seller/orders";
          }, 1000);
        } else {
          // Reload current view with AJAX if on list page
          setTimeout(function () {
            loadOrders(window.location.search);
          }, 1000);
        }
      } else {
        showToast(result.message || "Failed to process order", "error");
        button.disabled = false;
        button.textContent = originalText;
      }
    },
    onError: function (error) {
      console.error("Error:", error);
      button.disabled = false;
      button.textContent = originalText;
    },
  });
}
