<?php
$isSeller = isset($_SESSION['user_role']) && $_SESSION['user_role'] === 'SELLER';
$title = 'Profile Settings - Nimonspedia';
$styles = ['pages/profile'];

if ($isSeller) {
    $styles[] = 'utilities/image-crop';
    $externalStyles = ['https://cdn.quilljs.com/1.3.6/quill.snow.css'];
    $externalScripts = ['https://cdn.quilljs.com/1.3.6/quill.min.js'];
    $additionalJS = ['/js/ajax.js', '/js/toast.js', '/js/validation.js', '/js/rich-text.js', '/js/image-crop.js', '/js/profile.js'];
} else {
    $additionalJS = ['/js/toast.js', '/js/validation.js', '/js/profile.js'];
}

require_once __DIR__ . '/components/head.php';
require_once __DIR__ . '/components/navbar.php';
?>

<main class="main-content" 
    <?php if (isset($_SESSION['success'])): ?>
        data-success-message="<?= htmlspecialchars($_SESSION['success']) ?>"
        <?php unset($_SESSION['success']); ?>
    <?php endif; ?>
    <?php if (isset($_SESSION['error'])): ?>
        data-error-message="<?= htmlspecialchars($_SESSION['error']) ?>"
        <?php unset($_SESSION['error']); ?>
    <?php endif; ?>
>
    <h1 class="page-title">Profile Settings</h1>

    <div class="profile-layout">

        <div class="profile-tab-container">

            <nav class="profile-tabs-nav">
                <button class="tab-link active" data-tab="personal-panel">
                    Personal Information
                </button>
                <button class="tab-link" data-tab="security-panel">
                    Security
                </button>
                <?php if ($isSeller): ?>
                <button class="tab-link" data-tab="store-panel">Store Settings</button>
                <?php endif; ?>
            </nav>

            <div class="profile-section profile-tab-content">

                <!-- Personal Information Tab -->
                <div class="tab-content-panel active" id="personal-panel">
                    <form id="profile-form" action="<?= $isSeller ? '/seller/profile/update' : '/profile/update' ?>" method="POST" class="profile-form">
                        <div class="form-group">
                            <label for="full-name" class="form-label">Full Name</label>
                            <div class="form-input-group">
                                <input
                                    type="text"
                                    id="full-name"
                                    name="full_name"
                                    class="form-input"
                                    value="<?= htmlspecialchars($user['full_name']) ?>"
                                    required
                                >
                            </div>
                        </div>
                        <div class="form-group">
                            <label for="email" class="form-label">Email</label>
                            <div class="form-input-group">
                                <input
                                    type="email"
                                    id="email"
                                    name="email"
                                    class="form-input email-readonly"
                                    value="<?= htmlspecialchars($user['email']) ?>"
                                    readonly
                                    disabled
                                >
                            </div>
                            <p class="form-help">Email cannot be changed</p>
                        </div>
                        <div class="form-group">
                            <label for="address" class="form-label">Address</label>
                            <div class="form-input-group">
                                <textarea
                                    id="address"
                                    name="address"
                                    class="form-input form-textarea"
                                    rows="3"
                                    required
                                ><?= htmlspecialchars($user['address']) ?></textarea>
                            </div>
                        </div>
                        <div class="form-actions">
                            <button type="submit" class="btn btn-primary btn-save" id="save-profile-btn">
                                <span class="btn-text">Save Changes</span>
                                <span class="btn-loading" style="display: none;">
                                    <span class="spinner"></span> Saving...
                                </span>
                            </button>
                        </div>
                    </form>
                </div>

                <!-- Security Tab -->
                <div class="tab-content-panel" id="security-panel">
                    <form id="password-form" action="<?= $isSeller ? '/seller/profile/update-password' : '/profile/update-password' ?>" method="POST" class="profile-form">
                        <div class="form-group">
                            <label for="old-password" class="form-label">Current Password</label>
                            <div class="password-input-wrapper">
                                <input
                                    type="password"
                                    id="old-password"
                                    name="old_password"
                                    class="form-input"
                                    required
                                >
                                <button type="button" class="password-toggle" data-target="old-password">
                                    <span class="toggle-icon">👁️‍🗨️</span>
                                </button>
                            </div>
                        </div>
                        <div class="form-group">
                            <label for="new-password" class="form-label">New Password</label>
                            <div class="password-input-wrapper">
                                <input
                                    type="password"
                                    id="new-password"
                                    name="new_password"
                                    class="form-input"
                                    required
                                >
                                <button type="button" class="password-toggle" data-target="new-password">
                                    <span class="toggle-icon">👁️‍🗨️</span>
                                </button>
                            </div>
                            <div class="password-requirements">
                                <p class="requirement-title">Password must meet:</p>
                                <ul class="requirement-list">
                                    <li class="requirement-item" data-requirement="length">
                                        <span class="requirement-icon"></span>
                                        At least 8 characters
                                    </li>
                                    <li class="requirement-item" data-requirement="uppercase">
                                        <span class="requirement-icon"></span>
                                        Uppercase letter (A-Z)
                                    </li>
                                    <li class="requirement-item" data-requirement="lowercase">
                                        <span class="requirement-icon"></span>
                                        Lowercase letter (a-z)
                                    </li>
                                    <li class="requirement-item" data-requirement="number">
                                        <span class="requirement-icon"></span>
                                        Number (0-9)
                                    </li>
                                    <li class="requirement-item" data-requirement="symbol">
                                        <span class="requirement-icon"></span>
                                        Symbol (!@#$%^&*)
                                    </li>
                                </ul>
                            </div>
                        </div>
                        <div class="form-group">
                            <label for="confirm-password" class="form-label">Confirm New Password</label>
                            <div class="password-input-wrapper">
                                <input
                                    type="password"
                                    id="confirm-password"
                                    name="confirm_password"
                                    class="form-input"
                                    required
                                >
                                <button type="button" class="password-toggle" data-target="confirm-password">
                                    <span class="toggle-icon">👁️‍🗨️</span>
                                </button>
                            </div>
                            <p class="form-help" id="password-match-message"></p>
                        </div>
                        <div class="form-actions">
                            <button type="submit" class="btn btn-primary btn-save" id="save-password-btn">
                                <span class="btn-text">Change Password</span>
                                <span class="btn-loading" style="display: none;">
                                    <span class="spinner"></span> Saving...
                                </span>
                            </button>
                        </div>
                    </form>
                </div>

                <?php if ($isSeller): ?>
                <!-- Store Settings Tab -->
                <div class="tab-content-panel" id="store-panel">
                    <form id="store-form" action="/seller/profile/update-store" method="POST" class="profile-form" enctype="multipart/form-data">
                        <div class="form-group">
                            <label for="store-name" class="form-label">Store Name</label>
                            <div class="form-input-group">
                                <input
                                    type="text"
                                    id="store-name"
                                    name="store_name"
                                    class="form-input"
                                    value="<?= htmlspecialchars($store['name'] ?? '') ?>"
                                    required
                                >
                            </div>
                        </div>

                        <div class="form-group form-group-quill">
                            <label for="store-description-textarea" class="form-label">Store Description</label>
                            <div id="store-description-editor" class="rich-text-editor"></div>
                            <textarea id="store-description-textarea" name="store_description" style="display: none;"><?= htmlspecialchars($store['description'] ?? '') ?></textarea>
                        </div>

                        <div class="form-group">
                            <label for="store-logo" class="form-label">Store Logo</label>
                            <div class="logo-upload-container">
                                <div class="logo-preview">
                                    <?php if (!empty($store['logo'])): ?>
                                        <img src="<?= htmlspecialchars($store['logo']) ?>" alt="Store logo preview" id="logoPreviewImg">
                                    <?php else: ?>
                                        <img src="/assets/logo-placeholder.png" alt="Store logo preview" id="logoPreviewImg">
                                    <?php endif; ?>
                                </div>
                                <div class="logo-actions">
                                    <button type="button" class="btn btn-secondary" id="btnEditLogo">
                                        <?php if (!empty($store['logo'])): ?>
                                            Change Logo
                                        <?php else: ?>
                                            Upload Logo
                                        <?php endif; ?>
                                    </button>
                                </div>
                            </div>
                            <input type="file" id="store-logo" name="store_logo" accept="image/jpeg,image/png,image/jpg,image/gif" style="display: none;">
                            <input type="hidden" id="croppedLogoData" name="cropped_logo">
                            <input type="hidden" id="removeLogo" name="remove_logo" value="0">
                        </div>

                        <div class="form-actions">
                            <button type="submit" class="btn btn-primary btn-save" id="save-store-btn">
                                <span class="btn-text">Save Changes</span>
                                <span class="btn-loading" style="display: none;">
                                    <span class="spinner"></span> Saving...
                                </span>
                            </button>
                        </div>
                    </form>
                </div>
                <?php endif; ?>

            </div>
        </div>

        <?php if (!$isSeller): ?>
        <!-- Balance Section (Buyer Only) -->
        <div class="profile-section balance-section">
            <div class="balance-display">
                <span class="balance-label">Your Balance:</span>
                <span class="balance-amount" id="user-balance-display">Rp<?= number_format($user['balance'], 0, ',', '.') ?></span>
            </div>
            <button class="btn btn-primary" onclick="openTopupModal()">Top-up Balance</button>
        </div>
        <?php endif; ?>

    </div>
</main>

<!-- Confirmation Modals -->
<div class="modal" id="profile-confirm-modal">
    <div class="modal-content">
        <div class="modal-header">
            <h3>Confirm Changes</h3>
            <button class="modal-close" id="close-profile-modal">&times;</button>
        </div>
        <div class="modal-body">
            <p>Are you sure you want to save profile changes?</p>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" id="cancel-profile-update">Cancel</button>
            <button class="btn btn-primary" id="confirm-profile-update">Yes, Save</button>
        </div>
    </div>
</div>

<div class="modal" id="password-confirm-modal">
    <div class="modal-content">
        <div class="modal-header">
            <h3>Confirm Password Change</h3>
            <button class="modal-close" id="close-password-modal">&times;</button>
        </div>
        <div class="modal-body">
            <p>Are you sure you want to change your password?</p>
            <p class="modal-note">You will remain logged in after the password is changed.</p>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" id="cancel-password-update">Cancel</button>
            <button class="btn btn-primary" id="confirm-password-update">Yes, Change</button>
        </div>
    </div>
</div>

<div class="modal" id="store-confirm-modal">
    <div class="modal-content">
        <div class="modal-header">
            <h3>Confirm Store Changes</h3>
            <button class="modal-close" id="close-store-modal">&times;</button>
        </div>
        <div class="modal-body">
            <p>Are you sure you want to save store settings changes?</p>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" id="cancel-store-update">Cancel</button>
            <button class="btn btn-primary" id="confirm-store-update">Yes, Save</button>
        </div>
    </div>
</div>

<?php require_once __DIR__ . '/components/footer.php'; ?>

</body>
</html>
