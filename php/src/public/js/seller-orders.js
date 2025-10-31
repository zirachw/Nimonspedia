document.addEventListener('DOMContentLoaded', function () {
    initializeOrderActions();
    initializeAjaxFiltering();
});

function initializeOrderActions() {
    const approveButtons = document.querySelectorAll('.approve-btn');
    approveButtons.forEach(button => {
        button.addEventListener('click', function () {
            const orderId = this.getAttribute('data-id');
            showConfirmModal(
                'Approve Order',
                'Are you sure you want to approve this order?',
                () => handleOrderAction(orderId, 'approve', this)
            );
        });
    });

    const rejectButtons = document.querySelectorAll('.reject-btn');
    rejectButtons.forEach(button => {
        button.addEventListener('click', function () {
            const orderId = this.getAttribute('data-id');
            showConfirmModal(
                'Reject Order',
                'Are you sure you want to reject this order? The buyer will be refunded.',
                () => handleOrderAction(orderId, 'reject', this),
                true
            );
        });
    });

    const shipButtons = document.querySelectorAll('.ship-btn');
    shipButtons.forEach(button => {
        button.addEventListener('click', function () {
            const orderId = this.getAttribute('data-id');
            showConfirmModal(
                'Ship Order',
                'Mark this order as shipped?',
                () => handleOrderAction(orderId, 'ship', this)
            );
        });
    });
}

function showConfirmModal(title, message, onConfirm, isDanger = false) {
    // Create modal if it doesn't exist
    let modal = document.getElementById('confirmModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'confirmModal';
        modal.className = 'modal';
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
                    <button class="btn ${isDanger ? 'btn-danger' : 'btn-primary'}" id="confirmModalBtn">Confirm</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }

    // Update content
    document.getElementById('confirmModalTitle').textContent = title;
    document.getElementById('confirmModalMessage').textContent = message;

    const confirmBtn = document.getElementById('confirmModalBtn');
    confirmBtn.className = isDanger ? 'btn btn-danger' : 'btn btn-primary';

    // Remove old event listeners by cloning
    const newConfirmBtn = confirmBtn.cloneNode(true);
    confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);

    // Add new event listener
    newConfirmBtn.addEventListener('click', function () {
        closeConfirmModal();
        onConfirm();
    });

    modal.classList.add('show');
}

function closeConfirmModal() {
    const modal = document.getElementById('confirmModal');
    if (modal) {
        modal.classList.remove('show');
    }
}

// Close modal when clicking outside
document.addEventListener('click', function (e) {
    const modal = document.getElementById('confirmModal');
    if (modal && e.target === modal) {
        closeConfirmModal();
    }
});

function initializeAjaxFiltering() {
    // Handle search input
    const searchInput = document.getElementById('order-search-input');
    if (searchInput) {
        let searchTimeout;
        searchInput.addEventListener('input', function () {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                const searchValue = this.value.trim();
                const urlParams = new URLSearchParams(window.location.search);

                if (searchValue) {
                    urlParams.set('search', searchValue);
                } else {
                    urlParams.delete('search');
                }

                loadOrders(urlParams.toString());
            }, 500); // Debounce 500ms
        });
    }

    // Handle filter tab clicks
    const filterTabs = document.querySelectorAll('.filter-tab');
    filterTabs.forEach(tab => {
        tab.addEventListener('click', function (e) {
            e.preventDefault();
            const url = new URL(this.href);
            const urlParams = new URLSearchParams(url.search);

            // Preserve search if exists
            const searchInput = document.getElementById('order-search-input');
            if (searchInput && searchInput.value.trim()) {
                urlParams.set('search', searchInput.value.trim());
            }

            loadOrders(urlParams.toString());
        });
    });

    // Handle pagination clicks
    document.addEventListener('click', function (e) {
        if (e.target.closest('.pagination-link:not(.disabled)')) {
            e.preventDefault();
            const link = e.target.closest('.pagination-link');
            const url = new URL(link.href, window.location.origin);
            loadOrders(url.search || '');
        }
    });
}

async function loadOrders(queryString) {
    const ordersTable = document.querySelector('.orders-table');
    const emptyState = document.querySelector('.empty-state');
    const pagination = document.getElementById('pagination');

    // Show loading state
    if (ordersTable) {
        ordersTable.style.opacity = '0.5';
        ordersTable.style.pointerEvents = 'none';
    }

    try {
        // Ensure queryString starts with ? or is empty
        const separator = queryString && !queryString.startsWith('?') ? '?' : '';
        const ajaxParam = queryString ? '&ajax=1' : '?ajax=1';

        const response = await fetch('/seller/orders' + separator + queryString + ajaxParam, {
            headers: {
                'X-Requested-With': 'XMLHttpRequest'
            }
        });

        const data = await response.json();

        if (data.success) {
            // Update URL without reloading
            const cleanQueryString = queryString.startsWith('?') ? queryString : (queryString ? '?' + queryString : '');
            window.history.pushState({}, '', '/seller/orders' + cleanQueryString);

            // Update active filter tab
            document.querySelectorAll('.filter-tab').forEach(tab => {
                tab.classList.remove('active');
                const tabUrl = new URL(tab.href);
                const currentUrl = new URL(window.location);

                // Check if both are empty or both match
                const tabSearch = tabUrl.search || '';
                const currentSearch = currentUrl.search || '';

                if (tabSearch === currentSearch) {
                    tab.classList.add('active');
                }
            });

            // Update table content
            if (data.orders && data.orders.length > 0) {
                if (emptyState) emptyState.style.display = 'none';
                if (ordersTable) {
                    ordersTable.style.display = 'block';
                    updateOrdersTable(data.orders);
                } else {
                    // Create table if it doesn't exist
                    const container = document.querySelector('.main-content');
                    const tableHTML = createOrdersTable(data.orders);
                    const tempDiv = document.createElement('div');
                    tempDiv.innerHTML = tableHTML;
                    if (emptyState) {
                        emptyState.replaceWith(tempDiv.firstElementChild);
                    } else {
                        container.appendChild(tempDiv.firstElementChild);
                    }
                }
            } else {
                if (ordersTable) ordersTable.style.display = 'none';
                if (emptyState) {
                    emptyState.style.display = 'block';
                } else {
                    const container = document.querySelector('.main-content');
                    const emptyDiv = document.createElement('div');
                    emptyDiv.className = 'empty-state';
                    emptyDiv.innerHTML = '<p>No orders found</p>';
                    if (ordersTable) {
                        ordersTable.style.display = 'none';
                    }
                    container.appendChild(emptyDiv);
                }
            }

            // Update pagination
            if (pagination && data.paginationHTML) {
                pagination.outerHTML = data.paginationHTML;
            }

            // Reinitialize button listeners
            initializeOrderActions();
        }
    } catch (error) {
        console.error('Error loading orders:', error);
        showToast('Failed to load orders', 'error');
    } finally {
        if (ordersTable) {
            ordersTable.style.opacity = '1';
            ordersTable.style.pointerEvents = 'auto';
        }
    }
}

function updateOrdersTable(orders) {
    const tbody = document.querySelector('.orders-table tbody');
    if (!tbody) return;

    tbody.innerHTML = orders.map(order => createOrderRow(order)).join('');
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
                    ${orders.map(order => createOrderRow(order)).join('')}
                </tbody>
            </table>
        </div>
    `;
}

function createOrderRow(order) {
    const productList = order.items && order.items.length > 0
        ? `<div class="product-list">
            ${order.items.slice(0, 2).map(item =>
            `<div class="product-item-small">${escapeHtml(item.product_name)} (×${item.quantity})</div>`
        ).join('')}
            ${order.items.length > 2 ? `<div class="product-more">+${order.items.length - 2} more</div>` : ''}
           </div>`
        : '';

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
    let buttons = `<a href="/seller/orders/${order.id}" class="btn-sm">View</a>`;

    if (order.status === 'waiting_approval') {
        buttons += `
            <button class="btn-sm btn-success approve-btn" data-id="${order.id}">Approve</button>
            <button class="btn-sm btn-danger reject-btn" data-id="${order.id}">Reject</button>
        `;
    } else if (order.status === 'approved') {
        buttons += `<button class="btn-sm btn-primary ship-btn" data-id="${order.id}">Ship</button>`;
    }

    return buttons;
}

function formatDate(dateString) {
    const date = new Date(dateString);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

function formatNumber(num) {
    return new Intl.NumberFormat('id-ID').format(num);
}

function formatStatus(status) {
    return status.split('_').map(word =>
        word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

async function handleOrderAction(orderId, action, button) {
    const originalText = button.textContent;
    button.disabled = true;
    button.textContent = 'Processing...';

    try {
        const response = await fetch('/seller/orders/' + orderId + '/' + action, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'X-Requested-With': 'XMLHttpRequest'
            },
            body: 'id=' + orderId
        });

        const result = await response.json();

        if (result.success) {
            showToast(result.message, 'success');

            // Reload current view with AJAX
            setTimeout(() => {
                loadOrders(window.location.search);
            }, 1000);
        } else {
            showToast(result.message || 'Failed to process order', 'error');
            button.disabled = false;
            button.textContent = originalText;
        }
    } catch (error) {
        console.error('Error:', error);
        showToast('An error occurred. Please try again.', 'error');
        button.disabled = false;
        button.textContent = originalText;
    }
}
