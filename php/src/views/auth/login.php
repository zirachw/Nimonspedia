<?php
$title = 'Login - Nimonspedia';
$styles = ['utilities/common', 'components/buttons', 'pages/login'];
$additionalJS = ['/js/validation.js', '/js/ajax.js', '/js/toast.js', '/js/auth-shared.js', '/js/login.js'];
require_once __DIR__ . '/../components/head.php';
?>
<body>
    <div class="auth-container">
        <div class="auth-card">
            <div class="auth-header">
                <h3>Welcome Back</h3>
                <p>Login to Nimonspedia</p>
            </div>

            <?php if (isset($error)): ?>
                <div class="alert alert-error">
                    <?= $error ?>
                </div>
            <?php endif; ?>

            <?php if (isset($success)): ?>
                <div class="alert alert-success">
                    <?= $success ?>
                </div>
            <?php endif; ?>

            <form id="login-form" action="/api/login" method="POST" novalidate>
                <div class="form-group">
                    <label for="email">Email</label>
                    <input
                        type="email"
                        id="email"
                        name="email"
                        autocomplete="email"
                        placeholder="Enter your email"
                        required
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
                            autocomplete="current-password"
                            placeholder="Enter your password"
                            required
                        >
                        <button type="button" class="toggle-password">👁️‍🗨️</button>
                    </div>
                    <span class="error-message" id="password-error"></span>
                </div>

                <button type="submit" class="btn btn-primary btn-block">
                    Login
                </button>
            </form>

            <div class="auth-footer">
                <p>Don't have an account? <a href="/register">Register here</a></p>
            </div>
        </div>
    </div>

</body>
</html>
