<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="<?= $metaDescription ?? 'Nimonspedia - Your trusted marketplace for buying and selling quality products. Discover great deals from verified sellers.' ?>">
    <title><?= $title ?? 'Nimonspedia' ?></title>
    
    <link rel="icon" type="image/png" href="/assets/nimonspedia.png">

    <link rel="stylesheet" href="/css/base/variables.css">
    <link rel="stylesheet" href="/css/base/reset.css">
    <link rel="stylesheet" href="/css/base/typography.css">

    <link rel="stylesheet" href="/css/layouts/container.css">

    <link rel="stylesheet" href="/css/components/buttons.css">
    <link rel="stylesheet" href="/css/components/navbar.css">
    <link rel="stylesheet" href="/css/components/footer.css">
    <link rel="stylesheet" href="/css/components/toast.css">
    <link rel="stylesheet" href="/css/components/checkbox.css">
    <link rel="stylesheet" href="/css/components/modal.css">

    <link rel="stylesheet" href="/css/utilities/common.css">

    <?php if (isset($styles)): ?>
        <?php foreach ($styles as $style): ?>
            <link rel="stylesheet" href="/css/<?= $style ?>.css">
        <?php endforeach; ?>
    <?php endif; ?>

    <?php if (isset($externalStyles)): ?>
        <?php foreach ($externalStyles as $extStyle): ?>
            <link rel="stylesheet" href="<?= $extStyle ?>">
        <?php endforeach; ?>
    <?php endif; ?>

    <?php if (isset($externalScripts)): ?>
        <?php foreach ($externalScripts as $extScript): ?>
            <script src="<?= $extScript ?>"></script>
        <?php endforeach; ?>
    <?php endif; ?>

    <script src="/js/utils.js"></script>

    <?php if (isset($additionalJS)): ?>
        <?php foreach ($additionalJS as $js): ?>
            <script src="<?= $js ?>"></script>
        <?php endforeach; ?>
    <?php endif; ?>
</head>
<body>
