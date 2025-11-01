<?php
$title = 'Profile - ' . htmlspecialchars($data['store']['name'] ?? 'Seller');
$styles = ['base/typography', 'utilities/common', 'pages/seller-common', 'pages/seller-profile', 'pages/register', 'utilities/image-crop', 'pages/profile'];
$externalStyles = ['https://cdn.quilljs.com/1.3.6/quill.snow.css'];
$externalScripts = ['https://cdn.quilljs.com/1.3.6/quill.min.js'];
$additionalJS = ['/js/ajax.js', '/js/toast.js', '/js/validation.js', '/js/rich-text.js', '/js/image-crop.js', '/js/profile.js'];
require_once __DIR__ . '/../components/head.php';
require_once __DIR__ . '/../components/navbar.php';
?>

<main class="main-content profile-container">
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
                    <strong>Note:</strong> Email address cannot be changed for security reasons.
                </div>
                <form id="personalForm">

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
                        <label for="store-description-editor">Store Description</label>
                        <div id="store-description-editor"></div>
                        <textarea name="store_description" style="display: none;"><?= htmlspecialchars($data['store']['description'] ?? '') ?></textarea>
                    </div>

                    <div class="form-group">
                        <label for="store_logo">Store Logo</label>
                        <div class="logo-upload-container">
                            <div class="logo-preview">
                                <?php if (!empty($data['store']['logo'])): ?>
                                    <img src="<?= htmlspecialchars($data['store']['logo']) ?>" alt="Store logo preview" id="logoPreviewImg">
                                <?php else: ?>
                                    <img src="/assets/placeholder.png" alt="Store logo preview" id="logoPreviewImg">
                                <?php endif; ?>
                            </div>
                            <div class="logo-actions">
                                <button type="button" class="btn-edit-logo" id="btnEditLogo">
                                    <?php if (!empty($data['store']['logo'])): ?>
                                        Change Logo
                                    <?php else: ?>
                                        Edit Logo
                                    <?php endif; ?>
                                </button>
                            </div>
                        </div>
                        <input type="file" id="store_logo" name="store_logo" accept="image/jpeg,image/png,image/jpg,image/gif" style="display: none;">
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
                <!-- <div class="info-note">
                    <strong>Security Tip:</strong> New password must contain 8 characters with uppercase, lowercase, number, and symbol.
                </div> -->
                <form id="passwordForm">
                    <div class="form-group">
                        <label for="current-password">Current Password *</label>
                        <div class="password-wrapper">
                            <input type="password" id="current-password" name="current_password" required>
                            <button type="button" class="password-toggle" data-target="current-password">👁️‍🗨️</button>
                        </div>
                        <span class="error-message" id="current_password-error"></span>
                    </div>

                    <div class="form-group">
                        <label for="new-password">New Password *</label>
                        <div class="password-wrapper">
                            <input type="password" id="new-password" name="new_password">
                            <button type="button" class="password-toggle" data-target="new-password">👁️‍🗨️</button>
                        </div>
                        <!-- <div class="password-strength">
                            <div class="strength-bar"></div>
                            <span class="strength-text"></span>
                        </div> -->
                        <span class="error-message" id="new_password-error"></span>
                    </div>

                    <div class="password-requirements">
                        <p class="requirement-title">Password harus memenuhi:</p>
                        <ul class="requirement-list">
                            <li class="requirement-item" data-requirement="length">
                                <span class="requirement-icon">○</span>
                                Minimal 8 karakter
                            </li>
                            <li class="requirement-item" data-requirement="uppercase">
                                <span class="requirement-icon">○</span>
                                Huruf besar (A-Z)
                            </li>
                            <li class="requirement-item" data-requirement="lowercase">
                                <span class="requirement-icon">○</span>
                                Huruf kecil (a-z)
                            </li>
                            <li class="requirement-item" data-requirement="number">
                                <span class="requirement-icon">○</span>
                                Angka (0-9)
                            </li>
                            <li class="requirement-item" data-requirement="symbol">
                                <span class="requirement-icon">○</span>
                                Simbol (!@#$%^&*)
                            </li>
                        </ul>
                    </div>

                    <div class="form-group">
                        <label for="confirm-password">Confirm New Password *</label>
                        <div class="password-wrapper">
                            <input type="password" id="confirm-password" name="confirm_password" required>
                            <button type="button" class="password-toggle" data-target="confirm-password">👁️‍🗨️</button>
                        </div>
                        <span class="error-message" id="confirm_password-error"></span>
                    </div>

                    <div class="btn-group">
                        <button type="submit" class="btn btn-primary">Change Password</button>
                    </div>
                </form>
            </div>
        </div>

    <script>
        // Initialize validator
        const validator = new Validator();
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
                    
                    // Update logo preview
                    const logoPreviewImg = document.getElementById('logoPreviewImg');
                    if (logoPreviewImg) {
                        logoPreviewImg.src = dataUrl;
                    }
                    
                    // Update button text
                    const editBtn = document.getElementById('btnEditLogo');
                    if (editBtn) {
                        editBtn.textContent = 'Change Logo';
                    }
                    
                    document.getElementById('removeLogo').value = '0';
                    showToast('Logo cropped successfully. Click "Update Store" to save.', 'success');
                },
                onCancel: () => {
                    // Remove logo - reset to placeholder
                    const logoPreviewImg = document.getElementById('logoPreviewImg');
                    if (logoPreviewImg) {
                        logoPreviewImg.src = '/assets/placeholder.png';
                    }
                    document.getElementById('croppedLogoData').value = '';
                    document.getElementById('removeLogo').value = '1';
                    croppedLogoFile = null;
                    
                    const editBtn = document.getElementById('btnEditLogo');
                    if (editBtn) {
                        editBtn.textContent = 'Edit Logo';
                    }
                    
                    showToast('Logo will be removed. Click "Update Store" to save changes.', 'info');
                },
                onClose: () => {
                    // Just close without doing anything
                }
            });
        });

        // Edit logo button
        document.getElementById('btnEditLogo')?.addEventListener('click', function() {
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

        // Tab functionality
        document.querySelectorAll('.tab-button').forEach(button => {
            button.addEventListener('click', function(e) {
                e.preventDefault(); // Prevent default button behavior
                const tabName = this.getAttribute('data-tab');
                
                // Remove active class from all tabs and contents
                document.querySelectorAll('.tab-button').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
                
                // Add active class to clicked tab and corresponding content
                this.classList.add('active');
                document.getElementById(tabName).classList.add('active');
                
                // Update URL hash without scrolling
                history.replaceState(null, null, '#' + tabName);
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
                    showToast('✓ Personal information updated successfully!', 'success');
                    
                    // Add temporary success border to form
                    const personalCard = this.closest('.profile-card');
                    if (personalCard) {
                        personalCard.style.border = '2px solid #28a745';
                        personalCard.style.transition = 'border 0.3s ease';
                        setTimeout(() => {
                            personalCard.style.border = '';
                        }, 3000);
                    }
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
                    showToast('✓ Store settings updated successfully! Page will reload...', 'success');
                    croppedLogoFile = null;
                    document.getElementById('croppedLogoData').value = '';
                    document.getElementById('removeLogo').value = '0';
                    
                    // Add temporary success border before reload
                    const storeCard = this.closest('.profile-card');
                    if (storeCard) {
                        storeCard.style.border = '2px solid #28a745';
                        storeCard.style.transition = 'border 0.3s ease';
                    }
                    
                    setTimeout(() => window.location.reload(), 1500);
                } else {
                    const errors = result.errors || [result.message];
                    showToast(errors.join(', '), 'error');
                }
            } catch (error) {
                showToast('An error occurred. Please try again.', 'error');
            }
        });

        // Password toggle functionality
        const passwordToggles = document.querySelectorAll('.toggle-password');
        passwordToggles.forEach(toggle => {
            toggle.addEventListener('click', function() {
                const input = this.previousElementSibling;
                if (input.type === 'password') {
                    input.type = 'text';
                    this.textContent = '👁️';
                } else {
                    input.type = 'password';
                    this.textContent = '👁️‍🗨️';
                }
            });
        });

        // Password strength indicator and requirement validation
        const newPasswordField = document.getElementById('new_password');
        if (newPasswordField) {
            newPasswordField.addEventListener('input', function() {
                validatePasswordRequirements(this.value);
                updatePasswordStrength(this.value);
            });
        }

        // Validate individual password requirements
        function validatePasswordRequirements(password) {
            const requirements = {
                length: password.length >= 8,
                uppercase: /[A-Z]/.test(password),
                lowercase: /[a-z]/.test(password),
                number: /[0-9]/.test(password),
                symbol: /[!@#$%^&*]/.test(password)
            };

            Object.keys(requirements).forEach(key => {
                const item = document.querySelector(`.requirement-item[data-requirement="${key}"]`);
                if (item) {
                    if (requirements[key]) {
                        item.classList.add('met');
                        const icon = item.querySelector('.requirement-icon');
                        if (icon) {
                            icon.textContent = '✓';
                        }
                    } else {
                        item.classList.remove('met');
                        const icon = item.querySelector('.requirement-icon');
                        if (icon) {
                            icon.textContent = '○';
                        }
                    }
                }
            });

            return Object.values(requirements).every(v => v);
        }

        // function updatePasswordStrength(password) {
        //     const strengthBar = document.querySelector('.strength-bar');
        //     const strengthText = document.querySelector('.strength-text');

        //     if (!strengthBar || !strengthText) return;

        //     if (!password) {
        //         strengthBar.className = 'strength-bar';
        //         strengthText.textContent = '';
        //         return;
        //     }

        //     let strength = 0;
        //     if (password.length >= 8) strength++;
        //     if (/[A-Z]/.test(password)) strength++;
        //     if (/[a-z]/.test(password)) strength++;
        //     if (/[0-9]/.test(password)) strength++;
        //     if (/[^A-Za-z0-9]/.test(password)) strength++;

        //     strengthBar.className = 'strength-bar';
        //     strengthText.className = 'strength-text';

        //     if (strength < 3) {
        //         strengthBar.classList.add('weak');
        //         strengthText.classList.add('weak');
        //         strengthText.textContent = 'Weak password';
        //     } else if (strength < 5) {
        //         strengthBar.classList.add('medium');
        //         strengthText.classList.add('medium');
        //         strengthText.textContent = 'Medium password';
        //     } else {
        //         strengthBar.classList.add('strong');
        //         strengthText.classList.add('strong');
        //         strengthText.textContent = 'Strong password';
        //     }
        // }

        // Password Form
        document.getElementById('passwordForm').addEventListener('submit', async function(e) {
            e.preventDefault();
            
            // Clear previous errors
            clearPasswordErrors();
            
            // Get form data
            const formData = new FormData(this);
            const data = {
                current_password: formData.get('current_password'),
                new_password: formData.get('new_password'),
                confirm_password: formData.get('confirm_password')
            };
            
            // Validation rules using validation.js
            const validationRules = {
                current_password: 'required',
                new_password: 'required|strongPassword',
            };
            
            // Validate the form
            const validation = validator.validate(data, validationRules);
            
            if (!validation.valid) {
                // Display validation errors
                displayPasswordErrors(validation.errors);
                return;
            }
            
            // Manual check for password confirmation match
            if (data.new_password !== data.confirm_password) {
                displayPasswordErrors({
                    confirm_password: ['New password confirmation does not match']
                });
                return;
            }
            
            // Add required fields from personal info tab (controller requires them)
            const personalForm = document.getElementById('personalForm');
            formData.append('full_name', personalForm.querySelector('[name="full_name"]').value);
            formData.append('address', personalForm.querySelector('[name="address"]').value);
            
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
                    // Show success toast
                    showToast('✓ Password changed successfully! Your new password is now active.', 'success');
                    
                    // Reset form
                    this.reset();
                    
                    // Clear strength indicator
                    const strengthBar = document.querySelector('.strength-bar');
                    const strengthText = document.querySelector('.strength-text');
                    if (strengthBar) strengthBar.className = 'strength-bar';
                    if (strengthText) strengthText.textContent = '';
                    
                    // Reset password requirements
                    document.querySelectorAll('.requirement-item').forEach(item => {
                        item.classList.remove('met');
                        const icon = item.querySelector('.requirement-icon');
                        if (icon) {
                            icon.textContent = '○';
                        }
                    });
                    
                    // Add temporary success border to form
                    const passwordCard = this.closest('.profile-card');
                    if (passwordCard) {
                        passwordCard.style.border = '2px solid #28a745';
                        passwordCard.style.transition = 'border 0.3s ease';
                        setTimeout(() => {
                            passwordCard.style.border = '';
                        }, 3000);
                    }
                } else {
                    // Display server-side errors inline
                    const errors = result.errors || [result.message];
                    
                    // Check if it's a current password error
                    if (errors.some(err => err.toLowerCase().includes('current password'))) {
                        displayPasswordErrors({
                            current_password: errors.filter(err => err.toLowerCase().includes('current password'))
                        });
                    } else if (errors.some(err => err.toLowerCase().includes('confirmation'))) {
                        displayPasswordErrors({
                            confirm_password: errors.filter(err => err.toLowerCase().includes('confirmation'))
                        });
                    } else {
                        // For other errors, display under new_password field
                        displayPasswordErrors({
                            new_password: errors
                        });
                    }
                }
            } catch (error) {
                displayPasswordErrors({
                    new_password: ['An error occurred. Please try again.']
                });
            }
        });

        // Helper function to display password validation errors
        function displayPasswordErrors(errors) {
            for (const field in errors) {
                const errorElement = document.getElementById(field + '-error');
                if (errorElement) {
                    const errorMessages = Array.isArray(errors[field]) ? errors[field] : [errors[field]];
                    errorElement.textContent = errorMessages.join('. ');
                    errorElement.style.display = 'block';
                }
            }
        }

        // Helper function to clear password errors
        function clearPasswordErrors() {
            const errorElements = document.querySelectorAll('#passwordForm .error-message');
            errorElements.forEach(element => {
                element.textContent = '';
                element.style.display = 'none';
            });
        }
    </script>

    <script>
        // Initialize rich text editor for store description
        document.addEventListener('DOMContentLoaded', function() {
            const storeDescriptionTextarea = document.querySelector('textarea[name="store_description"]');
            if (storeDescriptionTextarea) {
                const quill = initRichTextEditor('store-description-editor', {
                    placeholder: 'Enter your store description...'
                });

                // Set initial content from textarea
                const initialContent = storeDescriptionTextarea.value;
                if (initialContent) {
                    quill.root.innerHTML = initialContent;
                }

                // Sync Quill content to hidden textarea
                quill.on('text-change', function() {
                    storeDescriptionTextarea.value = quill.root.innerHTML;
                });
            }
        });
    </script>
</main>

</body>
</html>
