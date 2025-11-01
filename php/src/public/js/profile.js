document.addEventListener('DOMContentLoaded', function () {
    initializeProfile();
    const tabLinks = document.querySelectorAll('.tab-link');
    const tabContentPanels = document.querySelectorAll('.tab-content-panel');

    tabLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetTab = link.getAttribute('data-tab');
            tabLinks.forEach(item => item.classList.remove('active'));
            tabContentPanels.forEach(panel => panel.classList.remove('active'));
            link.classList.add('active');
            document.getElementById(targetTab).classList.add('active');
        });
    });
});

let profileFormData = null;
let passwordFormData = null;

function initializeProfile() {
    setupPasswordToggles();
    setupPasswordValidation();
    setupProfileForm();
    setupPasswordForm();
    setupModals();
}

function setupPasswordToggles() {
    const toggleButtons = document.querySelectorAll('.password-toggle');
    toggleButtons.forEach(btn => {
        btn.addEventListener('click', function () {
            const targetId = this.getAttribute('data-target');
            const input = document.getElementById(targetId);

            if (input.type === 'password') {
                input.type = 'text';
                this.querySelector('.toggle-icon').textContent = '👁️';
            } else {
                input.type = 'password';
                this.querySelector('.toggle-icon').textContent = '👁️‍🗨️';
            }
        });
    });
}

function setupPasswordValidation() {
    const newPasswordInput = document.getElementById('new-password');
    const confirmPasswordInput = document.getElementById('confirm-password');
    const matchMessage = document.getElementById('password-match-message');

    if (newPasswordInput) {
        newPasswordInput.addEventListener('input', function () {
            validatePasswordStrength(this.value);
            checkPasswordMatch();
        });
    }
    if (confirmPasswordInput) {
        confirmPasswordInput.addEventListener('input', function () {
            checkPasswordMatch();
        });
    }
}

function validatePasswordStrength(password) {
    const requirements = {
        length: password.length >= 8,
        uppercase: /[A-Z]/.test(password),
        lowercase: /[a-z]/.test(password),
        number: /[0-9]/.test(password),
        symbol: /[^A-Za-z0-9]/.test(password)
    };

    Object.keys(requirements).forEach(key => {
        const item = document.querySelector(`.requirement-item[data-requirement="${key}"]`);
        if (item) {
            if (requirements[key]) {
                item.classList.add('met');
            } else {
                item.classList.remove('met');
            }
        }
    });

    return Object.values(requirements).every(v => v);
}

function checkPasswordMatch() {
    const newPassword = document.getElementById('new-password').value;
    const confirmPassword = document.getElementById('confirm-password').value;
    const matchMessage = document.getElementById('password-match-message');

    if (confirmPassword.length === 0) {
        matchMessage.textContent = '';
        matchMessage.className = 'form-help';
        return;
    }
    if (newPassword === confirmPassword) {
        matchMessage.textContent = '✓ Password cocok';
        matchMessage.className = 'form-help match';
        return true;
    } else {
        matchMessage.textContent = '✗ Password tidak cocok';
        matchMessage.className = 'form-help no-match';
        return false;
    }
}

function setupProfileForm() {
    const form = document.getElementById('profile-form');

    if (form) {
        form.addEventListener('submit', function (e) {
            e.preventDefault();

            profileFormData = new FormData(form);

            openProfileConfirmModal();
        });
    }
}

function openProfileConfirmModal() {
    const modal = document.getElementById('profile-confirm-modal');
    if (modal) {
        modal.classList.add('show');
    }
}

function closeProfileConfirmModal() {
    const modal = document.getElementById('profile-confirm-modal');
    if (modal) {
        modal.classList.remove('show');
    }
}

function submitProfileUpdate() {
    if (!profileFormData) return;

    const saveBtn = document.getElementById('save-profile-btn');
    const btnText = saveBtn.querySelector('.btn-text');
    const btnLoading = saveBtn.querySelector('.btn-loading');

    saveBtn.disabled = true;
    btnText.style.display = 'none';
    btnLoading.style.display = 'flex';

    fetch('/profile/update', {
        method: 'POST',
        body: profileFormData
    })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                showToast(data.message || 'Profil berhasil diperbarui', 'success');
                closeProfileConfirmModal();
                const navbarName = document.querySelector('.navbar-user-toggle span:last-child');
                if (navbarName) {
                    navbarName.textContent = profileFormData.get('full_name');
                }
            } else {
                showToast(data.error || 'Gagal memperbarui profil', 'error');
            }
        })
        .catch(error => {
            console.error('Error:', error);
            showToast('Terjadi kesalahan', 'error');
        })
        .finally(() => {
            saveBtn.disabled = false;
            btnText.style.display = 'inline';
            btnLoading.style.display = 'none';
            profileFormData = null;
        });
}

function setupPasswordForm() {
    const form = document.getElementById('password-form');

    if (form) {
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            if (!checkPasswordMatch()) {
                showToast('Password tidak cocok', 'error');
                return;
            }
            const newPassword = document.getElementById('new-password').value;
            if (!validatePasswordStrength(newPassword)) {
                showToast('Password tidak memenuhi persyaratan', 'error');
                return;
            }

            passwordFormData = new FormData(form);
            openPasswordConfirmModal();
        });
    }
}

function openPasswordConfirmModal() {
    const modal = document.getElementById('password-confirm-modal');
    if (modal) {
        modal.classList.add('show');
    }
}

function closePasswordConfirmModal() {
    const modal = document.getElementById('password-confirm-modal');
    if (modal) {
        modal.classList.remove('show');
    }
}

function submitPasswordUpdate() {
    if (!passwordFormData) return;

    const saveBtn = document.getElementById('save-password-btn');
    const btnText = saveBtn.querySelector('.btn-text');
    const btnLoading = saveBtn.querySelector('.btn-loading');
    saveBtn.disabled = true;
    btnText.style.display = 'none';
    btnLoading.style.display = 'flex';

    fetch('/profile/update-password', {
        method: 'POST',
        body: passwordFormData
    })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                showToast(data.message || 'Password berhasil diperbarui', 'success');
                closePasswordConfirmModal();
                document.getElementById('password-form').reset();
                document.querySelectorAll('.requirement-item').forEach(item => {
                    item.classList.remove('met');
                });
                const matchMessage = document.getElementById('password-match-message');
                matchMessage.textContent = '';
                matchMessage.className = 'form-help';
            } else {
                showToast(data.error || 'Gagal memperbarui password', 'error');
            }
        })
        .catch(error => {
            console.error('Error:', error);
            showToast('Terjadi kesalahan', 'error');
        })
        .finally(() => {
            saveBtn.disabled = false;
            btnText.style.display = 'inline';
            btnLoading.style.display = 'none';
            passwordFormData = null;
        });
}

function setupModals() {
    const profileModal = document.getElementById('profile-confirm-modal');
    const closeProfileBtn = document.getElementById('close-profile-modal');
    const cancelProfileBtn = document.getElementById('cancel-profile-update');
    const confirmProfileBtn = document.getElementById('confirm-profile-update');

    if (closeProfileBtn) {
        closeProfileBtn.addEventListener('click', closeProfileConfirmModal);
    }
    if (cancelProfileBtn) {
        cancelProfileBtn.addEventListener('click', closeProfileConfirmModal);
    }
    if (confirmProfileBtn) {
        confirmProfileBtn.addEventListener('click', submitProfileUpdate);
    }
    if (profileModal) {
        profileModal.addEventListener('click', function (e) {
            if (e.target === profileModal) {
                closeProfileConfirmModal();
            }
        });
    }

    const passwordModal = document.getElementById('password-confirm-modal');
    const closePasswordBtn = document.getElementById('close-password-modal');
    const cancelPasswordBtn = document.getElementById('cancel-password-update');
    const confirmPasswordBtn = document.getElementById('confirm-password-update');

    if (closePasswordBtn) {
        closePasswordBtn.addEventListener('click', closePasswordConfirmModal);
    }
    if (cancelPasswordBtn) {
        cancelPasswordBtn.addEventListener('click', closePasswordConfirmModal);
    }
    if (confirmPasswordBtn) {
        confirmPasswordBtn.addEventListener('click', submitPasswordUpdate);
    }
    if (passwordModal) {
        passwordModal.addEventListener('click', function (e) {
            if (e.target === passwordModal) {
                closePasswordConfirmModal();
            }
        });
    }
}
