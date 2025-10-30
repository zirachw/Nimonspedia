function openTopupModal() {
    const modal = document.getElementById('topup-modal');
    if (modal) {
        document.getElementById('topup-form').reset();
        document.querySelectorAll('.quick-amount-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        const currentBalance = getCurrentBalance();
        const currentBalanceDisplay = document.getElementById('current-balance-display');
        if (currentBalanceDisplay) {
            currentBalanceDisplay.textContent = 'Rp' + formatNumber(currentBalance);
        }
        updateTopupDisplay(0);
        modal.classList.add('show');
    }
}

function closeTopupModal() {
    const modal = document.getElementById('topup-modal');
    if (modal) {
        modal.classList.remove('show');
        document.getElementById('topup-form').reset();
        document.querySelectorAll('.quick-amount-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        updateTopupDisplay(0);
    }
}
document.addEventListener('DOMContentLoaded', () => {
    const modal = document.getElementById('topup-modal');
    const openModalBtn = document.getElementById('open-topup-modal-btn');
    const closeModalBtn = document.getElementById('close-topup-modal');

    if (openModalBtn && modal) {
        openModalBtn.addEventListener('click', () => {
            modal.classList.add('show');
        });
    }
    if (closeModalBtn && modal) {
        closeModalBtn.addEventListener('click', () => {
            modal.classList.remove('show');
        });
    }
    if (modal) {
        modal.addEventListener('click', (event) => {
            if (event.target === modal) {
                modal.classList.remove('show');
            }
        });
    }
});
document.addEventListener('DOMContentLoaded', function() {
    initializeTopupModal();
});

function initializeTopupModal() {
    setupQuickAmountButtons();
    setupAmountInput();
    setupConfirmTopup();
    setupTopupModalControls();
}

function setupQuickAmountButtons() {
    const quickAmountBtns = document.querySelectorAll('.quick-amount-btn');
    quickAmountBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const amount = parseInt(this.getAttribute('data-amount'));
            const amountInput = document.getElementById('topup-amount');

            if (amountInput) {
                amountInput.value = amount;
                updateTopupDisplay(amount);
            }
            quickAmountBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
        });
    });
}

function setupAmountInput() {
    const amountInput = document.getElementById('topup-amount');
    if (amountInput) {
        amountInput.addEventListener('input', function() {
            const amount = parseInt(this.value) || 0;
            updateTopupDisplay(amount);
            document.querySelectorAll('.quick-amount-btn').forEach(btn => {
                btn.classList.remove('active');
            });
        });
    }
}

function updateTopupDisplay(topupAmount) {
    const currentBalance = getCurrentBalance();
    const newBalance = currentBalance + topupAmount;
    const topupAmountDisplay = document.getElementById('topup-amount-display');
    const newBalanceDisplay = document.getElementById('new-balance-display');

    if (topupAmountDisplay) {
        topupAmountDisplay.textContent = 'Rp' + formatNumber(topupAmount);
    }
    if (newBalanceDisplay) {
        newBalanceDisplay.textContent = 'Rp' + formatNumber(newBalance);
    }
}

function getCurrentBalance() {
    const navbarBalance = document.getElementById('user-balance');
    if (navbarBalance && navbarBalance.textContent) {
        const balanceText = navbarBalance.textContent.replace(/[^0-9]/g, '');
        const balance = parseInt(balanceText);
        if (!isNaN(balance)) {
            return balance;
        }
    }
    const profileBalance = document.getElementById('user-balance-display');
    if (profileBalance && profileBalance.textContent) {
        const balanceText = profileBalance.textContent.replace(/[^0-9]/g, '');
        const balance = parseInt(balanceText);
        if (!isNaN(balance)) {
            return balance;
        }
    }
    return 0;
}

function setupConfirmTopup() {
    const confirmBtn = document.getElementById('confirm-topup');

    if (confirmBtn) {
        confirmBtn.addEventListener('click', function() {
            processTopup();
        });
    }
}

function processTopup() {
    const amountInput = document.getElementById('topup-amount');
    const amount = parseInt(amountInput.value) || 0;

    if (amount < 10000) {
        showToast('Minimal top-up Rp10.000', 'error');
        return;
    }
    if (amount > 10000000) {
        showToast('Maksimal top-up Rp10.000.000', 'error');
        return;
    }
    const confirmBtn = document.getElementById('confirm-topup');
    const btnText = confirmBtn.querySelector('.btn-text');
    const btnLoading = confirmBtn.querySelector('.btn-loading');
    confirmBtn.disabled = true;
    btnText.style.display = 'none';
    btnLoading.style.display = 'flex';
    const formData = new FormData();
    formData.append('amount', amount);

    fetch('/profile/topup', {
        method: 'POST',
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showToast(data.message || 'Top-up berhasil!', 'success');
            updateAllBalanceDisplays(data.newBalance);
            const topUpEvent = new CustomEvent('topUpSuccess', {
                detail: { newBalance: data.newBalance }
            });
            document.dispatchEvent(topUpEvent);
            closeTopupModal();
            document.getElementById('topup-form').reset();
        } else {
            showToast(data.error || 'Gagal melakukan top-up', 'error');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showToast('Terjadi kesalahan', 'error');
    })
    .finally(() => {
        confirmBtn.disabled = false;
        btnText.style.display = 'inline';
        btnLoading.style.display = 'none';
    });
}

function updateAllBalanceDisplays(newBalance) {
    const formattedBalance = 'Rp' + formatNumber(newBalance);
    const navbarBalance = document.getElementById('user-balance');
    if (navbarBalance) {
        navbarBalance.textContent = formattedBalance;
    }
    const profileBalance = document.getElementById('user-balance-display');
    if (profileBalance) {
        profileBalance.textContent = formattedBalance;
    }
    const currentBalanceDisplay = document.getElementById('current-balance-display');
    if (currentBalanceDisplay) {
        currentBalanceDisplay.textContent = formattedBalance;
    }
}

function setupTopupModalControls() {
    const modal = document.getElementById('topup-modal');
    const closeBtn = document.getElementById('close-topup-modal');
    const cancelBtn = document.getElementById('cancel-topup');

    if (closeBtn) {
        closeBtn.addEventListener('click', closeTopupModal);
    }
    if (cancelBtn) {
        cancelBtn.addEventListener('click', closeTopupModal);
    }
    if (modal) {
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                closeTopupModal();
            }
        });
    }
}

function formatNumber(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
