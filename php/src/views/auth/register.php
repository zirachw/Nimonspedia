<?php
$title = 'Register - Nimonspedia';
$styles = ['utilities/common', 'utilities/image-crop', 'components/buttons', 'pages/register'];
$externalStyles = ['https://cdn.quilljs.com/1.3.6/quill.snow.css'];
$externalScripts = ['https://cdn.quilljs.com/1.3.6/quill.min.js'];
$additionalJS = ['/js/validation.js', '/js/ajax.js', '/js/toast.js', '/js/auth-shared.js', '/js/rich-text.js', '/js/image-crop.js', '/js/register.js'];
require_once __DIR__ . '/../components/head.php';
?>
<main class="main-content">
    <div class="register-container">
        <div class="register-card">
            <form id="register-form" method="POST" action="/api/register" enctype="multipart/form-data" novalidate>
                

                <div class="step-content active" data-step="1">
                    <div class="role-header">
                        <h3>Join Nimonspedia Today</h3>
                        <p>Choose your account type</p>
                    </div>
                    
                    <div class="role-cards">
                        <div class="role-card" data-role="BUYER">
                            <h1>👤</h1>
                            <h5>Are you a Buyer?</h5>
                            <p>Browse and purchase products from sellers</p>
                            <button type="button" class="btn btn-primary">Click here</button>
                        </div>
                        
                        <div class="role-card" data-role="SELLER">
                            <h1>🏪</h1>
                            <h5>Are you a Seller?</h5>
                            <p>Sell your products and grow your business</p>
                            <button type="button" class="btn btn-primary">Click here</button>
                        </div>
                    </div>                    <input type="hidden" name="role" id="role">
                    
                    <div class="auth-footer">
                        <p>Already have an account? <a href="/login">Login here</a></p>
                    </div>
                </div>


                <div class="step-content" data-step="2">
                    <div class="progress-indicator"></div>
                    
                    <h2 style="text-align: center; margin-bottom: 30px;">Personal Information</h2>

                    <div class="form-group">
                        <label for="full_name">Full Name</label>
                        <input
                            type="text"
                            id="full_name"
                            name="full_name"
                            required
                            placeholder="Enter your full name"
                        >
                        <span class="error-message" id="full_name-error"></span>
                    </div>

                    <div class="form-group">
                        <label for="email">Email</label>
                        <input
                            type="email"
                            id="email"
                            name="email"
                            required
                            placeholder="Enter your email"
                        >
                        <span class="error-message" id="email-error"></span>
                    </div>

                    <div class="form-group">
                        <label for="password">Password</label>
                        <div class="password-wrapper">
                            <input
                                type="password"
                                id="password"
                                name="password"
                                required
                                placeholder="Enter your password"
                            >
                            <button type="button" class="toggle-password">👁️‍🗨️</button>
                        </div>
                        <div class="password-requirements">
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
                        <span class="error-message" id="password-error"></span>
                    </div>

                    <div class="form-group">
                        <label for="password_confirmation">Confirm Password</label>
                        <div class="password-wrapper">
                            <input
                                type="password"
                                id="password_confirmation"
                                name="password_confirmation"
                                required
                                placeholder="Re-enter your password"
                            >
                            <button type="button" class="toggle-password">👁️‍🗨️</button>
                        </div>
                        <span class="error-message" id="password_confirmation-error"></span>
                    </div>

                    <div class="form-group">
                        <label for="address">Address</label>
                        <textarea
                            id="address"
                            name="address"
                            rows="3"
                            required
                            placeholder="Enter your address"
                        ></textarea>
                        <span class="error-message" id="address-error"></span>
                    </div>
                </div>


                <div class="step-content" data-step="3">
                    <div class="progress-indicator"></div>
                    
                    <h2 style="text-align: center; margin-bottom: 30px;">Store Information</h2>

                    <div class="form-group">
                        <label for="store_name">Store Name</label>
                        <input
                            type="text"
                            id="store_name"
                            name="store_name"
                            maxlength="100"
                            placeholder="Enter your store name (max 100 characters)"
                        >
                        <span class="char-counter">0/100</span>
                        <span class="error-message" id="store_name-error"></span>
                    </div>

                    <div class="form-group">
                        <label for="store-description-editor">Store Description</label>
                        <div id="store-description-editor"></div>
                        <textarea name="store_description" style="display: none;"></textarea>
                        <span class="error-message" id="store_description-error"></span>
                    </div>

                    <div class="form-group">
                        <label for="store_logo">Store Logo</label>
                        <div class="logo-upload-container">
                            <div class="logo-preview">
                                <img src="/assets/logo-placeholder.png" alt="Store logo preview" id="logoPreviewImg">
                            </div>
                            <div class="logo-actions">
                                <button type="button" class="btn btn-primary" id="btnEditLogo">
                                    Edit Logo
                                </button>
                            </div>
                        </div>
                        <input
                            type="file"
                            id="store_logo"
                            name="store_logo"
                            accept="image/jpeg,image/png,image/jpg,image/gif"
                            style="display: none;"
                        >
                        <span class="error-message" id="store_logo-error"></span>
                    </div>
                </div>


                <div class="form-navigation" style="display: none;">
                    <button type="button" class="btn btn-secondary btn-prev">
                        Previous
                    </button>
                    <button type="button" class="btn btn-primary btn-next">
                        Next
                    </button>
                    <button type="submit" class="btn btn-primary btn-submit">
                        Register
                    </button>
                </div>
            </form>
        </div>
    </div>

</main>
</html>
