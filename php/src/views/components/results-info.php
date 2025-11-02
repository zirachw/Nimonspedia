<?php

$currentLimit = $currentLimit ?? 5;
$itemCount = count($products ?? $orders ?? []);
$totalItems = $pagination['total'] ?? $totalProducts ?? $totalOrders ?? $itemCount;
$itemType = isset($orders) ? 'orders' : 'products';
?>

<div class="results-info">
    <p>Showing <span id="results-count"><?= $itemCount ?></span> of <span id="total-count"><?= $totalItems ?></span> <?= $itemType ?></p>
    <label for="items-per-page" class="sr-only">Items per page</label>
    <select id="items-per-page" aria-label="Items per page">
        <option value="5" <?= $currentLimit == 5 ? 'selected' : '' ?>>5 per page</option>
        <option value="10" <?= $currentLimit == 10 ? 'selected' : '' ?>>10 per page</option>
        <option value="15" <?= $currentLimit == 15 ? 'selected' : '' ?>>15 per page</option>
        <option value="20" <?= $currentLimit == 20 ? 'selected' : '' ?>>20 per page</option>
    </select>
</div>
