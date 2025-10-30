<?php
$title = 'Profil - Nimonspedia';
$styles = ['layouts/container', 'pages/profile', 'components/modal'];
$additionalJS = ['/js/toast.js', '/js/profile.js'];
require_once __DIR__ . '/../components/head.php';
require_once __DIR__ . '/../components/navbar.php';
?>

<main class="main-content">
    <div class="container">
        <h1 class="page-title"><?= htmlspecialchars($user['full_name']) ?></h1>
        
        <div class="profile-layout">
            
            <div class="profile-tab-container">
                
                <nav class="profile-tabs-nav">
                    <button class="tab-link active" data-tab="biodata-panel">Biodata Diri</button>
                    <button class="tab-link" data-tab="password-panel">Ubah Password</button>
                    </nav>

                <div class="profile-section profile-tab-content">
                    
                    <div class="tab-content-panel active" id="biodata-panel">
                        <h2 class="section-title">Biodata Diri</h2>
                        <form id="profile-form" class="profile-form">
                            <div class="form-group">
                                <label for="full-name" class="form-label">Nama</label>
                                <div class="form-input-group">
                                    <input
                                        type="text"
                                        id="full-name"
                                        name="full_name"
                                        class="form-input"
                                        value="<?= htmlspecialchars($user['full_name']) ?>"
                                        required
                                    >
                                    <span class="form-action">Ubah</span>
                                </div>
                            </div>
                            <div class="form-group">
                                <label for="email" class="form-label">Email</label>
                                <div class="form-input-group">
                                    <input
                                        type="email"
                                        id="email"
                                        name="email"
                                        class="form-input"
                                        value="<?= htmlspecialchars($user['email']) ?>"
                                        readonly
                                        disabled
                                    >
                                    <span class="form-badge">Terverifikasi</span>
                                </div>
                                <p class="form-help">Email tidak dapat diubah</p>
                            </div>
                            <div class="form-group">
                                <label for="address" class="form-label">Alamat</label>
                                <div class="form-input-group">
                                    <textarea
                                        id="address"
                                        name="address"
                                        class="form-input form-textarea"
                                        rows="3"
                                        required
                                    ><?= htmlspecialchars($user['address']) ?></textarea>
                                    <span class="form-action">Ubah</span>
                                </div>
                            </div>
                            <div class="form-actions">
                                <button type="submit" class="btn btn-primary btn-save" id="save-profile-btn">
                                    <span class="btn-text">Simpan Perubahan</span>
                                    <span class="btn-loading" style="display: none;">
                                        <span class="spinner"></span> Menyimpan...
                                    </span>
                                </button>
                            </div>
                        </form>
                    </div>
                    
                    <div class="tab-content-panel" id="password-panel">
                        <h2 class="section-title">Ubah Password</h2>
                        <form id="password-form" class="profile-form">
                            <div class="form-group">
                                <label for="old-password" class="form-label">Password Lama</label>
                                <div class="password-input-wrapper">
                                    <input
                                        type="password"
                                        id="old-password"
                                        name="old_password"
                                        class="form-input"
                                        required
                                    >
                                    <button type="button" class="password-toggle" data-target="old-password">
                                        <span class="toggle-icon">👁️</span>
                                    </button>
                                </div>
                            </div>
                            <div class="form-group">
                                <label for="new-password" class="form-label">Password Baru</label>
                                <div class="password-input-wrapper">
                                    <input
                                        type="password"
                                        id="new-password"
                                        name="new_password"
                                        class="form-input"
                                        required
                                    >
                                    <button type="button" class="password-toggle" data-target="new-password">
                                        <span class="toggle-icon">👁️</span>
                                    </button>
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
                            </div>
                            <div class="form-group">
                                <label for="confirm-password" class="form-label">Konfirmasi Password Baru</label>
                                <div class="password-input-wrapper">
                                    <input
                                        type="password"
                                        id="confirm-password"
                                        name="confirm_password"
                                        class="form-input"
                                        required
                                    >
                                    <button type="button" class="password-toggle" data-target="confirm-password">
                                        <span class="toggle-icon">👁️</span>
                                    </button>
                                </div>
                                <p class="form-help" id="password-match-message"></p>
                            </div>
                            <div class="form-actions">
                                <button type="submit" class="btn btn-primary btn-save" id="save-password-btn">
                                    <span class="btn-text">Ubah Password</span>
                                    <span class="btn-loading" style="display: none;">
                                        <span class="spinner"></span> Menyimpan...
                                    </span>
                                </button>
                            </div>
                        </form>
                    </div>

                </div> </div> 
            <div class="profile-section balance-section">
                <h2 class="section-title">Informasi Saldo</h2>
                <div class="balance-display">
                    <span class="balance-label">Saldo Anda:</span>
                    <span class="balance-amount" id="user-balance-display">Rp<?= number_format($user['balance'], 0, ',', '.') ?></span>
                </div>
                <button class="btn btn-primary" onclick="openTopupModal()">Top-up Saldo</button>
            </div>
            
        </div>
    </div>
</main>

<div class="modal" id="profile-confirm-modal">
    <div class="modal-content">
        <div class="modal-header">
            <h3>Konfirmasi Perubahan</h3>
            <button class="modal-close" id="close-profile-modal">&times;</button>
        </div>
        <div class="modal-body">
            <p>Apakah Anda yakin ingin menyimpan perubahan profil?</p>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" id="cancel-profile-update">Batal</button>
            <button class="btn btn-primary" id="confirm-profile-update">Ya, Simpan</button>
        </div>
    </div>
</div>

<div class="modal" id="password-confirm-modal">
    <div class="modal-content">
        <div class="modal-header">
            <h3>Konfirmasi Ubah Password</h3>
            <button class="modal-close" id="close-password-modal">&times;</button>
        </div>
        <div class="modal-body">
            <p>Apakah Anda yakin ingin mengubah password?</p>
            <p class="modal-note">Anda akan tetap login setelah password diubah.</p>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" id="cancel-password-update">Batal</button>
            <button class="btn btn-primary" id="confirm-password-update">Ya, Ubah</button>
        </div>
    </div>
</div>

<?php require_once __DIR__ . '/../components/footer.php'; ?>
