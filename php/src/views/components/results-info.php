<?php

$currentLimit = $currentLimit ?? 5;
$productCount = count($products ?? []);
$totalProducts = $pagination['total'] ?? $productCount;
?>

<div class="results-info">
    <p>Showing <span id="results-count"><?= $productCount ?></span> of <span id="total-count"><?= $totalProducts ?></span> products</p>
    <select id="items-per-page">
        <option value="5" <?= $currentLimit == 5 ? 'selected' : '' ?>>5 per page</option>
        <option value="10" <?= $currentLimit == 10 ? 'selected' : '' ?>>10 per page</option>
        <option value="15" <?= $currentLimit == 15 ? 'selected' : '' ?>>15 per page</option>
        <option value="20" <?= $currentLimit == 20 ? 'selected' : '' ?>>20 per page</option>
    </select>
</div>
