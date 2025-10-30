<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Profile - <?= htmlspecialchars($data['store']['name'] ?? 'Seller') ?></title>
    <link rel="stylesheet" href="/css/base/reset.css">
    <link rel="stylesheet" href="/css/base/variables.css">
    <link rel="stylesheet" href="/css/base/typography.css">
    <link rel="stylesheet" href="/css/components/navbar.css">
    <link rel="stylesheet" href="/css/layouts/container.css">
    <link rel="stylesheet" href="/css/pages/seller-common.css">
    <link rel="stylesheet" href="/css/pages/seller-profile.css">
    <link rel="stylesheet" href="/css/utilities/image-crop.css">
</head>
<body>
    <?php include __DIR__ . '/../components/navbar.php'; ?>

    <div class="container profile-container">
        <h1>Account Settings</h1>

        <div class="profile-tabs">
            <button class="tab-button active" data-tab="personal">Personal Information</button>
            <button class="tab-button" data-tab="store">Store Settings</button>
            <button class="tab-button" data-tab="security">Security</button>
        </div>

        <!-- Personal Information Tab -->
        <div class="tab-content active" id="personal">
            <div class="profile-card">
                <h2>Personal Information</h2>
                <div class="info-note">
                    <strong>Note:</strong> User ID and email address cannot be changed for security reasons.
                </div>
                <form id="personalForm">
                    <div class="form-group">
                        <label for="user_id">User ID</label>
                        <input type="text" id="user_id" value="<?= htmlspecialchars($data['user']['id']) ?>" disabled>
                    </div>

                    <div class="form-group">
                        <label for="email">Email Address</label>
                        <input type="email" id="email" value="<?= htmlspecialchars($data['user']['email']) ?>" disabled>
                    </div>

                    <div class="form-group">
                        <label for="full_name">Full Name *</label>
                        <input type="text" id="full_name" name="full_name" value="<?= htmlspecialchars($data['user']['full_name']) ?>" required>
                    </div>

                    <div class="form-group">
                        <label for="address">Address *</label>
                        <textarea id="address" name="address" rows="3" required><?= htmlspecialchars($data['user']['address']) ?></textarea>
                    </div>

                    <div class="btn-group">
                        <button type="submit" class="btn btn-primary">Save Changes</button>
                    </div>
                </form>
            </div>
        </div>

        <!-- Store Settings Tab -->
        <div class="tab-content" id="store">
            <div class="profile-card">
                <h2>Store Settings</h2>
                <form id="storeForm" enctype="multipart/form-data">
                    <div class="form-group">
                        <label for="store_name">Store Name *</label>
                        <input type="text" id="store_name" name="store_name" value="<?= htmlspecialchars($data['store']['name'] ?? '') ?>" required>
                    </div>

                    <div class="form-group">
                        <label for="store_description">Store Description</label>
                        <textarea id="store_description" name="store_description" rows="4"><?= htmlspecialchars($data['store']['description'] ?? '') ?></textarea>
                    </div>

                    <div class="form-group">
                        <label class="center-label">Store Logo</label>
                        <div class="logo-upload-section">
                            <div class="logo-display" id="logoDisplay">
                                <?php if (!empty($data['store']['logo'])): ?>
                                    <img src="<?= htmlspecialchars($data['store']['logo']) ?>" alt="Store Logo" class="current-logo-img" id="currentLogoImg">
                                <?php else: ?>
                                    <div class="logo-placeholder-large" id="logoPlaceholder">
                                        <?= strtoupper(substr($data['store']['name'] ?? 'S', 0, 1)) ?>
                                    </div>
                                <?php endif; ?>
                            </div>
                            <div class="logo-actions">
                                <input type="file" id="store_logo" name="store_logo" accept="image/*" style="display: none;">
                                <button type="button" class="btn btn-secondary" id="btnSelectLogo">
                                    <?php if (!empty($data['store']['logo'])): ?>
                                        Change Logo
                                    <?php else: ?>
                                        Upload Logo
                                    <?php endif; ?>
                                </button>
                                <?php if (!empty($data['store']['logo'])): ?>
                                    <button type="button" class="btn btn-danger" id="btnRemoveLogo">Remove Logo</button>
                                <?php endif; ?>
                            </div>
                        </div>
                        <input type="hidden" id="croppedLogoData" name="cropped_logo">
                        <input type="hidden" id="removeLogo" name="remove_logo" value="0">
                    </div>

                    <div class="btn-group">
                        <button type="submit" class="btn btn-primary">Update Store</button>
                    </div>
                </form>
            </div>
        </div>

        <!-- Security Tab -->
        <div class="tab-content" id="security">
            <div class="profile-card">
                <h2>Change Password</h2>
                <div class="info-note">
                    <strong>Security Tip:</strong> Use a strong password with at least 6 characters.
                </div>
                <form id="passwordForm">
                    <div class="form-group">
                        <label for="current_password">Current Password *</label>
                        <input type="password" id="current_password" name="current_password" required>
                    </div>

                    <div class="form-group">
                        <label for="new_password">New Password *</label>
                        <input type="password" id="new_password" name="new_password" minlength="6" required>
                    </div>

                    <div class="form-group">
                        <label for="confirm_password">Confirm New Password *</label>
                        <input type="password" id="confirm_password" name="confirm_password" minlength="6" required>
                    </div>

                    <div class="btn-group">
                        <button type="submit" class="btn btn-primary">Change Password</button>
                    </div>
                </form>
            </div>
        </div>
    </div>

    <script src="/js/ajax.js"></script>
    <script src="/js/toast.js"></script>
    <script src="/js/image-crop.js"></script>
    <script>
        // Image Cropper instance
        let logoCropper = null;
        let croppedLogoFile = null;

        // Initialize Image Cropper for logo
        document.addEventListener('DOMContentLoaded', function() {
            logoCropper = new ImageCropper({
                targetWidth: 400,
                targetHeight: 400,
                aspectRatio: 1, // Square
                onSave: (file, dataUrl) => {
                    croppedLogoFile = file;
                    document.getElementById('croppedLogoData').value = dataUrl;
                    
                    // Update logo display
                    const logoDisplay = document.getElementById('logoDisplay');
                    const existingImg = document.getElementById('currentLogoImg');
                    const placeholder = document.getElementById('logoPlaceholder');
                    
                    if (existingImg) {
                        existingImg.src = dataUrl;
                    } else if (placeholder) {
                        logoDisplay.innerHTML = `<img src="${dataUrl}" alt="Store Logo" class="current-logo-img" id="currentLogoImg">`;
                    } else {
                        logoDisplay.innerHTML = `<img src="${dataUrl}" alt="Store Logo" class="current-logo-img" id="currentLogoImg">`;
                    }
                    
                    // Update button text and show remove button if hidden
                    document.getElementById('btnSelectLogo').textContent = 'Change Logo';
                    const removeBtn = document.getElementById('btnRemoveLogo');
                    if (!removeBtn) {
                        const actionsDiv = document.querySelector('.logo-actions');
                        const newRemoveBtn = document.createElement('button');
                        newRemoveBtn.type = 'button';
                        newRemoveBtn.className = 'btn btn-danger';
                        newRemoveBtn.id = 'btnRemoveLogo';
                        newRemoveBtn.textContent = 'Remove Logo';
                        newRemoveBtn.onclick = removeLogo;
                        actionsDiv.insertBefore(newRemoveBtn, actionsDiv.querySelector('.form-text'));
                    }
                    
                    document.getElementById('removeLogo').value = '0';
                    showToast('Logo cropped successfully. Click "Update Store" to save.', 'success');
                },
                onCancel: () => {
                    // Remove logo action
                    removeLogo();
                },
                onClose: () => {
                    // Just close without doing anything
                }
            });
        });

        // Select logo button
        document.getElementById('btnSelectLogo')?.addEventListener('click', function() {
            document.getElementById('store_logo').click();
        });

        // Handle file selection
        document.getElementById('store_logo')?.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (file && logoCropper) {
                logoCropper.open(file);
            }
            // Reset the input so the same file can be selected again
            e.target.value = '';
        });

        // Remove logo function
        function removeLogo() {
            const storeName = document.getElementById('store_name').value || 'S';
            const firstLetter = storeName.charAt(0).toUpperCase();
            
            document.getElementById('logoDisplay').innerHTML = `
                <div class="logo-placeholder-large" id="logoPlaceholder">
                    ${firstLetter}
                </div>
            `;
            
            document.getElementById('croppedLogoData').value = '';
            document.getElementById('removeLogo').value = '1';
            croppedLogoFile = null;
            
            // Update button
            document.getElementById('btnSelectLogo').textContent = 'Upload Logo';
            const removeBtn = document.getElementById('btnRemoveLogo');
            if (removeBtn) {
                removeBtn.remove();
            }
            
            showToast('Logo removed. Click "Update Store" to save changes.', 'info');
        }

        // Attach remove logo event if button exists
        document.getElementById('btnRemoveLogo')?.addEventListener('click', removeLogo);

        // Tab functionality
        document.querySelectorAll('.tab-button').forEach(button => {
            button.addEventListener('click', function() {
                const tabName = this.getAttribute('data-tab');
                
                // Remove active class from all tabs and contents
                document.querySelectorAll('.tab-button').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
                
                // Add active class to clicked tab and corresponding content
                this.classList.add('active');
                document.getElementById(tabName).classList.add('active');
                
                // Update URL hash
                window.location.hash = tabName;
            });
        });

        // Check URL hash on load
        window.addEventListener('DOMContentLoaded', function() {
            const hash = window.location.hash.substring(1);
            if (hash && ['personal', 'store', 'security'].includes(hash)) {
                document.querySelector(`[data-tab="${hash}"]`).click();
            }
        });

        // Personal Information Form
        document.getElementById('personalForm').addEventListener('submit', async function(e) {
            e.preventDefault();
            const formData = new FormData(this);
            
            try {
                const response = await fetch('/seller/profile/update', {
                    method: 'POST',
                    body: formData,
                    headers: {
                        'X-Requested-With': 'XMLHttpRequest'
                    }
                });

                const result = await response.json();

                if (result.success) {
                    showToast('Profile updated successfully!', 'success');
                } else {
                    const errors = result.errors || [result.message];
                    showToast(errors.join(', '), 'error');
                }
            } catch (error) {
                showToast('An error occurred. Please try again.', 'error');
            }
        });

        // Store Form
        document.getElementById('storeForm').addEventListener('submit', async function(e) {
            e.preventDefault();
            const formData = new FormData(this);
            
            // Add cropped logo file if exists
            if (croppedLogoFile) {
                formData.set('store_logo', croppedLogoFile);
            } else if (document.getElementById('removeLogo').value === '1') {
                formData.set('remove_logo', '1');
            }
            
            try {
                const response = await fetch('/seller/profile/update-store', {
                    method: 'POST',
                    body: formData,
                    headers: {
                        'X-Requested-With': 'XMLHttpRequest'
                    }
                });

                const result = await response.json();

                if (result.success) {
                    showToast('Store updated successfully!', 'success');
                    croppedLogoFile = null;
                    document.getElementById('croppedLogoData').value = '';
                    document.getElementById('removeLogo').value = '0';
                    setTimeout(() => window.location.reload(), 1000);
                } else {
                    const errors = result.errors || [result.message];
                    showToast(errors.join(', '), 'error');
                }
            } catch (error) {
                showToast('An error occurred. Please try again.', 'error');
            }
        });

        // Password Form
        document.getElementById('passwordForm').addEventListener('submit', async function(e) {
            e.preventDefault();
            const formData = new FormData(this);
            
            try {
                const response = await fetch('/seller/profile/update', {
                    method: 'POST',
                    body: formData,
                    headers: {
                        'X-Requested-With': 'XMLHttpRequest'
                    }
                });

                const result = await response.json();

                if (result.success) {
                    showToast('Password changed successfully!', 'success');
                    this.reset();
                } else {
                    const errors = result.errors || [result.message];
                    showToast(errors.join(', '), 'error');
                }
            } catch (error) {
                showToast('An error occurred. Please try again.', 'error');
            }
        });
    </script>
</body>
</html>
