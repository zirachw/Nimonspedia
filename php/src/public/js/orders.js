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

async function loadOrdersWithoutHistory(status = '') {
    const ordersList = document.getElementById('orders-list');
    if (!ordersList) return;

    // Show skeleton loading
    ordersList.innerHTML = generateSkeletonCards(3);

    try {
        let url = '/orders?ajax=1';
        if (status) {
            url += `&status=${status}`;
        }

        const response = await fetch(url);
        if (!response.ok) {
            throw new Error('Failed to fetch orders');
        }

        const data = await response.json();

        if (data.success) {
            if (data.orders && data.orders.length > 0) {
                ordersList.innerHTML = data.orders.map(order => renderOrderCard(order)).join('');
                setupViewDetailButtons();
                setupConfirmButtons();
                setupCancelButtons();
            } else {
                ordersList.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-icon">📦</div>
                        <h3>Belum ada transaksi</h3>
                        <p>Yuk, mulai belanja sekarang!</p>
                        <a href="/" class="btn btn-primary">Mulai Belanja</a>
                    </div>
                `;
            }
        }
    } catch (error) {
        console.error('Error loading orders:', error);
        ordersList.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">⚠️</div>
                <h3>Gagal memuat pesanan</h3>
                <p>Terjadi kesalahan, silakan coba lagi.</p>
            </div>
        `;
    }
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

function setupConfirmButtons() {
    const confirmBtns = document.querySelectorAll('.confirm-btn');

    confirmBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            currentOrderId = this.getAttribute('data-order-id');
            openConfirmModal();
        });
    });
}

function openConfirmModal() {
    const modal = document.getElementById('confirm-modal');
    if (modal) {
        modal.classList.add('show');
    }
}

function closeConfirmModal() {
    const modal = document.getElementById('confirm-modal');
    if (modal) {
        modal.classList.remove('show');
    }
    currentOrderId = null;
}

function confirmReceived() {
    if (!currentOrderId) return;
    const confirmBtn = document.getElementById('confirm-received');
    if (confirmBtn) {
        confirmBtn.disabled = true;
        confirmBtn.textContent = 'Memproses...';
    }

    fetch(`/orders/${currentOrderId}/confirm`, {
        method: 'POST'
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showToast(data.message || 'Pesanan berhasil dikonfirmasi!', 'success');
            closeConfirmModal();
            setTimeout(() => {
                location.reload();
            }, 1500);
        } else {
            showToast(data.error || 'Gagal mengkonfirmasi pesanan', 'error');
            if (confirmBtn) {
                confirmBtn.disabled = false;
                confirmBtn.textContent = 'Ya, Sudah Diterima';
            }
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showToast('Terjadi kesalahan', 'error');
        if (confirmBtn) {
            confirmBtn.disabled = false;
            confirmBtn.textContent = 'Ya, Sudah Diterima';
        }
    });
}

function setupCancelButtons() {
    const cancelBtns = document.querySelectorAll('.cancel-btn');
    cancelBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            currentOrderId = this.getAttribute('data-order-id');
            openCancelModal();
        });
    });
}

function openCancelModal() {
    const modal = document.getElementById('cancel-modal');
    if (modal) {
        modal.classList.add('show');
    }
}

function closeCancelModal() {
    const modal = document.getElementById('cancel-modal');
    if (modal) {
        modal.classList.remove('show');
    }
    currentOrderId = null;
}

function cancelOrder() {
    if (!currentOrderId) return;

    const confirmBtn = document.getElementById('confirm-cancel');
    if (confirmBtn) {
        confirmBtn.disabled = true;
        confirmBtn.textContent = 'Memproses...';
    }

    fetch(`/orders/${currentOrderId}/cancel`, {
        method: 'POST'
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showToast(data.message || 'Pesanan berhasil dibatalkan!', 'success');
            closeCancelModal();
            setTimeout(() => {
                location.reload();
            }, 1500);
        } else {
            showToast(data.error || 'Gagal membatalkan pesanan', 'error');
            if (confirmBtn) {
                confirmBtn.disabled = false;
                confirmBtn.textContent = 'Ya, Batalkan';
            }
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showToast('Terjadi kesalahan', 'error');
        if (confirmBtn) {
            confirmBtn.disabled = false;
            confirmBtn.textContent = 'Ya, Batalkan';
        }
    });
}

function setupSearch() {
    const searchInput = document.getElementById('order-search');

    if (searchInput) {
        searchInput.addEventListener('input', function() {
            const searchTerm = this.value.toLowerCase();
            filterOrders(searchTerm);
        });
    }
}

function filterOrders(searchTerm) {
    const orderCards = document.querySelectorAll('.order-card');

    orderCards.forEach(card => {
        const storeName = card.querySelector('.order-store')?.textContent.toLowerCase() || '';
        const orderId = card.querySelector('.order-id')?.textContent.toLowerCase() || '';

        if (storeName.includes(searchTerm) || orderId.includes(searchTerm)) {
            card.style.display = '';
        } else {
            card.style.display = 'none';
        }
    });
    const visibleOrders = Array.from(orderCards).filter(card => card.style.display !== 'none');
    const emptyState = document.querySelector('.empty-state');

    if (visibleOrders.length === 0 && !emptyState) {
        const ordersList = document.getElementById('orders-list');
        const noResults = document.createElement('div');
        noResults.className = 'empty-state';
        noResults.id = 'no-results';
        noResults.innerHTML = `
            <div class="empty-icon">🔍</div>
            <h3>Tidak ada hasil</h3>
            <p>Coba kata kunci lain</p>
        `;
        ordersList.appendChild(noResults);
    } else if (visibleOrders.length > 0) {
        const noResults = document.getElementById('no-results');
        if (noResults) {
            noResults.remove();
        }
    }
}

function setupFilterDropdown() {
    const filterSelect = document.getElementById('status-filter');

    if (filterSelect) {
        filterSelect.addEventListener('change', function() {
            const status = this.value;

            if (status) {
                window.location.href = `/orders?status=${status}`;
            } else {
                window.location.href = '/orders';
            }
        });
    }
}

function setupResetFilter() {
    const resetBtn = document.getElementById('reset-filter');

    if (resetBtn) {
        resetBtn.addEventListener('click', function() {
            window.location.href = '/orders';
        });
    }
}

function setupModals() {
    const confirmModal = document.getElementById('confirm-modal');
    const closeConfirmBtn = document.getElementById('close-confirm-modal');
    const cancelConfirmBtn = document.getElementById('cancel-confirm');
    const confirmReceivedBtn = document.getElementById('confirm-received');
    if (closeConfirmBtn) {
        closeConfirmBtn.addEventListener('click', closeConfirmModal);
    }
    if (cancelConfirmBtn) {
        cancelConfirmBtn.addEventListener('click', closeConfirmModal);
    }
    if (confirmReceivedBtn) {
        confirmReceivedBtn.addEventListener('click', confirmReceived);
    }
    if (confirmModal) {
        confirmModal.addEventListener('click', function(e) {
            if (e.target === confirmModal) {
                closeConfirmModal();
            }
        });
    }

    const cancelModal = document.getElementById('cancel-modal');
    const closeCancelBtn = document.getElementById('close-cancel-modal');
    const cancelCancelBtn = document.getElementById('cancel-cancel');
    const confirmCancelBtn = document.getElementById('confirm-cancel');

    if (closeCancelBtn) {
        closeCancelBtn.addEventListener('click', closeCancelModal);
    }
    if (cancelCancelBtn) {
        cancelCancelBtn.addEventListener('click', closeCancelModal);
    }
    if (confirmCancelBtn) {
        confirmCancelBtn.addEventListener('click', cancelOrder);
    }
    if (cancelModal) {
        cancelModal.addEventListener('click', function(e) {
            if (e.target === cancelModal) {
                closeCancelModal();
            }
        });
    }

    const detailModal = document.getElementById('order-detail-modal');
    const closeDetailBtn = document.getElementById('close-detail-modal');

    if (closeDetailBtn) {
        closeDetailBtn.addEventListener('click', function() {
            detailModal.classList.remove('show');
        });
    }
    if (detailModal) {
        detailModal.addEventListener('click', function(e) {
            if (e.target === detailModal) {
                detailModal.classList.remove('show');
            }
        });
    }

    const rejectionModal = document.getElementById('rejection-modal');
    const viewRejectionReasonBtn = document.getElementById('view-rejection-reason');
    const closeRejectionModalBtn = document.getElementById('close-rejection-modal');
    const closeRejectionBtn = document.getElementById('close-rejection-btn');

    if (viewRejectionReasonBtn) {
        viewRejectionReasonBtn.addEventListener('click', function(e) {
            e.preventDefault();
            if (rejectionModal) {
                rejectionModal.classList.add('show');
            }
        });
    }

    if (closeRejectionModalBtn) {
        closeRejectionModalBtn.addEventListener('click', function() {
            if (rejectionModal) {
                rejectionModal.classList.remove('show');
            }
        });
    }

    if (closeRejectionBtn) {
        closeRejectionBtn.addEventListener('click', function() {
            if (rejectionModal) {
                rejectionModal.classList.remove('show');
            }
        });
    }

    if (rejectionModal) {
        rejectionModal.addEventListener('click', function(e) {
            if (e.target === rejectionModal) {
                rejectionModal.classList.remove('show');
            }
        });
    }
}

function loadOrderDetailModal(orderId) {
    const modal = document.getElementById('order-detail-modal');
    const content = document.getElementById('order-detail-content');
    if (!modal || !content) return;
    modal.classList.add('show');
    content.innerHTML = '<div class="loading">Memuat detail...</div>';

    fetch(`/orders/${orderId}?ajax=1`)
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            content.innerHTML = renderOrderDetail(data.order, data.items);
        } else {
            content.innerHTML = '<div class="loading">Gagal memuat detail pesanan</div>';
        }
    })
    .catch(error => {
        console.error('Error:', error);
        content.innerHTML = '<div class="loading">Terjadi kesalahan</div>';
    });
}

async function loadOrders(status = '', page = 1, limit = null) {
    const ordersList = document.getElementById('orders-list');
    if (!ordersList) return;

    ordersList.innerHTML = generateSkeletonCards(3);

    try {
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

        const response = await fetch(url);
        if (!response.ok) {
            throw new Error('Failed to fetch orders');
        }

        const data = await response.json();

        if (data.success) {
            let newUrl = '/orders';
            const params = [];
            if (status) params.push(`status=${status}`);
            if (page > 1) params.push(`page=${page}`);
            if (limit) params.push(`limit=${limit}`);
            if (params.length > 0) newUrl += '?' + params.join('&');

            window.history.pushState({ status, page, limit }, '', newUrl);

            if (data.orders && data.orders.length > 0) {
                ordersList.innerHTML = data.orders.map(order => renderOrderCard(order)).join('');

                setupViewDetailButtons();
                setupConfirmButtons();
                setupCancelButtons();
            } else {
                ordersList.innerHTML = `
                    <div class="empty-state">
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
    } catch (error) {
        console.error('Error loading orders:', error);
        ordersList.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">⚠️</div>
                <h3>Gagal memuat pesanan</h3>
                <p>Terjadi kesalahan, silakan coba lagi.</p>
            </div>
        `;
    }
}

function renderOrderCard(order) {
    const statusClass = order.status.toLowerCase().replace(/_/g, '-');
    const statusLabel = order.status.replace(/_/g, ' ').split(' ').map(word =>
        word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
    const orderDate = new Date(order.created_at);
    const formattedDate = orderDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    const invoiceDate = orderDate.toISOString().slice(0, 10).replace(/-/g, '');
    const invoiceNumber = `INV/${invoiceDate}/${String(order.id).padStart(10, '0')}`;

    let actionButtons = `
        <button class="btn btn-link view-detail-btn" data-order-id="${order.id}">
            Lihat Detail Transaksi
        </button>
    `;

    if (order.status === 'on_delivery') {
        actionButtons += `
            <button class="btn btn-primary confirm-btn" data-order-id="${order.id}">
                Konfirmasi Diterima
            </button>
        `;
    }

    let rejectionInfo = '';
    if (order.status === 'rejected') {
        const formattedAmount = new Intl.NumberFormat('id-ID').format(order.total_amount);
        rejectionInfo = `
            <div class="rejection-info">
                <div class="rejection-icon">⚠️</div>
                <div class="rejection-details">
                    <strong>Dana Dikembalikan:</strong> Rp${formattedAmount}
                    <br>
                    <span class="rejection-reason">Pesanan ditolak oleh penjual</span>
                </div>
            </div>
        `;
    }

    const formattedTotal = new Intl.NumberFormat('id-ID').format(order.total_amount);

    return `
        <div class="order-card" data-order-id="${order.id}">
            <div class="order-header">
                <div class="order-info">
                    <span class="order-icon">🛒</span>
                    <div class="order-meta">
                        <span class="order-store">${escapeHtml(order.store_name)}</span>
                        <span class="order-date">${formattedDate}</span>
                    </div>
                </div>
                <div class="order-status-container">
                    <span class="status-badge status-${statusClass}">
                        ${statusLabel}
                    </span>
                    <span class="order-id">${invoiceNumber}</span>
                </div>
            </div>
            <div class="order-preview">
                <span class="order-product-count">${order.item_count} Produk</span>
            </div>
            <div class="order-footer">
                <div class="order-total">
                    <span class="total-label">Total Harga</span>
                    <span class="total-value">Rp${formattedTotal}</span>
                </div>
                <div class="order-actions">
                    ${actionButtons}
                </div>
            </div>
            ${rejectionInfo}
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
        <div class="skeleton-order-card">
            <div class="skeleton-header">
                <div class="skeleton-store-info">
                    <div class="skeleton skeleton-icon"></div>
                    <div class="skeleton-text-group">
                        <div class="skeleton skeleton-text large"></div>
                        <div class="skeleton skeleton-text small"></div>
                    </div>
                </div>
                <div class="skeleton-status">
                    <div class="skeleton skeleton-badge"></div>
                    <div class="skeleton skeleton-id"></div>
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
