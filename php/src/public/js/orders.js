document.addEventListener('DOMContentLoaded', function() {
    initializeOrders();
});

let currentOrderId = null;

function initializeOrders() {
    setupStatusTabs();
    setupViewDetailButtons();
    setupConfirmButtons();
    setupCancelButtons();
    setupSearch();
    setupFilterDropdown();
    setupResetFilter();
    setupModals();
    setupBrowserNavigation();
    setupPagination();
    setupItemsPerPage();
}

function setupBrowserNavigation() {
    window.addEventListener('popstate', function(event) {
        if (event.state && event.state.status !== undefined) {
            const status = event.state.status;

            const tabs = document.querySelectorAll('.status-tab');
            tabs.forEach(tab => {
                const tabStatus = tab.getAttribute('data-status');
                if (tabStatus === status) {
                    tab.classList.add('active');
                } else {
                    tab.classList.remove('active');
                }
            });
            loadOrdersWithoutHistory(status);
        }
    });
}

function loadOrdersWithoutHistory(status = '') {
    const ordersList = document.getElementById('orders-list');
    if (!ordersList) return;

    ordersList.innerHTML = generateSkeletonCards(3);

    let url = '/orders?ajax=1';
    if (status) {
        url += `&status=${status}`;
    }

    ajax(url, {
        method: 'GET',
        onSuccess: function(data) {
            if (data.success) {
                if (data.orders && data.orders.length > 0) {
                    ordersList.innerHTML = data.orders.map(order => renderOrderCard(order)).join('');
                    setupViewDetailButtons();
                    setupConfirmButtons();
                    setupCancelButtons();
                } else {
                    ordersList.innerHTML = `
                        <div class="empty-state white-box">
                            <div class="empty-icon">📦</div>
                            <h3>Belum ada transaksi</h3>
                            <p>Yuk, mulai belanja sekarang!</p>
                            <a href="/" class="btn btn-primary">Mulai Belanja</a>
                        </div>
                    `;
                }
            }
        },
        onError: function(error) {
            console.error('Error loading orders:', error);
            ordersList.innerHTML = `
                <div class="empty-state white-box">
                    <div class="empty-icon">⚠️</div>
                    <h3>Gagal memuat pesanan</h3>
                    <p>Terjadi kesalahan, silakan coba lagi.</p>
                </div>
            `;
        }
    });
}

function setupStatusTabs() {
    const tabs = document.querySelectorAll('.status-tab');

    tabs.forEach(tab => {
        tab.addEventListener('click', function(e) {
            e.preventDefault();
            const status = this.getAttribute('data-status');
            tabs.forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            loadOrders(status);
        });
    });
}

function setupViewDetailButtons() {
    const viewDetailBtns = document.querySelectorAll('.view-detail-btn');

    viewDetailBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const orderId = this.getAttribute('data-order-id');
            viewOrderDetail(orderId);
        });
    });
}

function viewOrderDetail(orderId) {
    window.location.href = `/orders/${orderId}`;
}


function loadOrders(status = '', page = 1, limit = null) {
    const ordersList = document.getElementById('orders-list');
    if (!ordersList) return;

    ordersList.innerHTML = generateSkeletonCards(3);

    let url = '/orders?ajax=1';
    if (status) {
        url += `&status=${status}`;
    }
    if (page > 1) {
        url += `&page=${page}`;
    }
    if (limit) {
        url += `&limit=${limit}`;
    }

    ajax(url, {
        method: 'GET',
        onSuccess: function(data) {
            if (data.success) {
                let newUrl = '/orders';
                const params = [];
                if (status) params.push(`status=${status}`);
                if (page > 1) params.push(`page=${page}`);
                if (limit) params.push(`limit=${limit}`);
                if (params.length > 0) newUrl += '?' + params.join('&');

                window.history.pushState({ status: status, page: page, limit: limit }, '', newUrl);

                if (data.orders && data.orders.length > 0) {
                    ordersList.innerHTML = data.orders.map(order => renderOrderCard(order)).join('');

                    setupViewDetailButtons();
                    setupConfirmButtons();
                    setupCancelButtons();
                } else {
                    ordersList.innerHTML = `
                        <div class="empty-state white-box">
                            <div class="empty-icon">📦</div>
                            <h3>Belum ada transaksi</h3>
                            <p>Yuk, mulai belanja sekarang!</p>
                            <a href="/" class="btn btn-primary">Mulai Belanja</a>
                        </div>
                    `;
                }

                updatePagination(data.pagination);
                updateResultsInfo(data.orders.length, data.pagination.totalOrders);
            } else {
                throw new Error(data.error || 'Failed to load orders');
            }
        },
        onError: function(error) {
            console.error('Error loading orders:', error);
            ordersList.innerHTML = `
                <div class="empty-state white-box">
                    <div class="empty-icon">⚠️</div>
                    <h3>Gagal memuat pesanan</h3>
                    <p>Terjadi kesalahan, silakan coba lagi.</p>
                </div>
            `;
        }
    });
}

function renderOrderCard(order) {
    const statusClass = order.status.toLowerCase().replace(/_/g, '-');
    const statusLabel = order.status.replace(/_/g, ' ').split(' ').map(word =>
        word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
    const orderDate = new Date(order.created_at);
    const formattedDate = orderDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    const invoiceDate = orderDate.toISOString().slice(0, 10).replace(/-/g, '');
    const invoiceNumber = `${String(order.id)}`;

    let actionButtons = `
        <button class="btn btn-link view-detail-btn" data-order-id="${order.id}">
            Lihat Detail Transaksi
        </button>
    `;

    const formattedTotal = new Intl.NumberFormat('id-ID').format(order.total_amount);

    return `
        <div class="order-card white-box" data-order-id="${order.id}">
            <div class="order-header">
                <div class="order-info">
                    <span class="order-icon">🛒</span>
                    <div class="order-meta">
                        <p class="order-store">${escapeHtml(order.store_name)}</p>
                        <p class="order-id">${invoiceNumber}</p>
                    </div>
                </div>
                <div class="order-status-container">
                    <p class="status-badge status-${statusClass}">
                        ${statusLabel}
                    </p>
                    <p class="order-date">${formattedDate}</p>
                </div>
            </div>
            <div class="order-preview">
                <p class="order-product-count">${order.item_count} Produk</p>
            </div>
            <div class="order-footer">
                <div class="order-total">
                    <p class="total-label">Total Harga</p>
                    <span class="total-value">Rp${formattedTotal}</span>
                </div>
                <div class="order-actions">
                    ${actionButtons}
                </div>
            </div>
        </div>
    `;
}

function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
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
    const paginationContainer = document.getElementById('pagination-container');
    if (!paginationContainer) return;

    paginationContainer.addEventListener('click', function(e) {
        const btn = e.target.closest('.pagination-btn');
        if (!btn || btn.classList.contains('active')) return;

        const page = parseInt(btn.getAttribute('data-page'));
        const urlParams = new URLSearchParams(window.location.search);
        const status = urlParams.get('status') || '';
        const limit = urlParams.get('limit') || null;

        loadOrders(status, page, limit);
    });
}

function updatePagination(pagination) {
    if (!pagination) return;

    const paginationContainer = document.getElementById('pagination-container');
    const mainContent = document.querySelector('.main-content');

    if (pagination.totalPages <= 1) {
        if (paginationContainer) {
            paginationContainer.remove();
        }
        return;
    }

    const { currentPage, totalPages } = pagination;
    const maxVisible = 5;
    const startPage = Math.max(1, currentPage - Math.floor(maxVisible / 2));
    let endPage = Math.min(totalPages, startPage + maxVisible - 1);

    if (endPage - startPage < maxVisible - 1) {
        const newStart = Math.max(1, endPage - maxVisible + 1);
    }

    let html = '';

    // Previous buttons
    if (currentPage > 1) {
        html += `<button class="pagination-btn" data-page="1" title="First">«</button>`;
        html += `<button class="pagination-btn" data-page="${currentPage - 1}" title="Previous">‹</button>`;
    }

    // Page numbers
    for (let i = startPage; i <= endPage; i++) {
        html += `<button class="pagination-btn ${i === currentPage ? 'active' : ''}" data-page="${i}">${i}</button>`;
    }

    // Next buttons
    if (currentPage < totalPages) {
        html += `<button class="pagination-btn" data-page="${currentPage + 1}" title="Next">›</button>`;
        html += `<button class="pagination-btn" data-page="${totalPages}" title="Last">»</button>`;
    }

    if (paginationContainer) {
        paginationContainer.innerHTML = html;
    } else {
        const newPagination = document.createElement('div');
        newPagination.id = 'pagination-container';
        newPagination.className = 'pagination';
        newPagination.innerHTML = html;
        mainContent.appendChild(newPagination);

        setupPagination();
    }
}

function setupItemsPerPage() {
    const itemsPerPageSelect = document.getElementById('items-per-page');
    if (!itemsPerPageSelect) return;

    itemsPerPageSelect.addEventListener('change', function() {
        const limit = parseInt(this.value);
        const urlParams = new URLSearchParams(window.location.search);
        const status = urlParams.get('status') || '';

        loadOrders(status, 1, limit);
    });
}

function updateResultsInfo(resultsCount, totalCount) {
    const resultsCountElement = document.getElementById('results-count');
    const totalCountElement = document.getElementById('total-count');

    if (resultsCountElement) {
        resultsCountElement.textContent = resultsCount;
    }
    if (totalCountElement) {
        totalCountElement.textContent = totalCount;
    }
}
