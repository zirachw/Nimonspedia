<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>500 - Server Error</title>
    <link rel="stylesheet" href="/css/base/variables.css">
    <link rel="stylesheet" href="/css/base/reset.css">
    <link rel="stylesheet" href="/css/components/buttons.css">
    <link rel="stylesheet" href="/css/pages/error.css">
</head>
<body>
    <div class="error-container">
        <div class="error-content">
            <h1 class="error-code error-500">500</h1>
            <h2 class="error-message">Internal Server Error</h2>
            <p class="error-description">
                <?= htmlspecialchars($message ?? 'Something went wrong. Please try again later.') ?>
            </p>
            <div class="error-actions">
                <a href="/" class="btn btn-primary">Go to Homepage</a>
                <a href="javascript:window.location.reload()" class="btn btn-secondary">Go Back</a>
            </div>
        </div>
    </div>
</body>
</html>
