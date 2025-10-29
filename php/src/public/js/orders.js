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
}

function setupStatusTabs() {
    const tabs = document.querySelectorAll('.status-tab');

    tabs.forEach(tab => {
        tab.addEventListener('click', function() {
            const status = this.getAttribute('data-status');
            if (status) {
                window.location.href = `/orders?status=${status}`;
            } else {
                window.location.href = '/orders';
            }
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
