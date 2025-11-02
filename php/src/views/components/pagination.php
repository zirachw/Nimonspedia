<?php
$currentPage = $pagination['page'] ?? 1;
$totalPages = $pagination['totalPages'] ?? 1;

$buildUrl = function($page) {
    $params = $_GET;
    $params['page'] = $page;
    unset($params['ajax']);
    return '?' . http_build_query($params);
};
?>

<div class="pagination" id="pagination">
    <button
        class="pagination-btn<?= $currentPage <= 1 ? ' disabled' : '' ?>"
        data-page="<?= $currentPage - 1 ?>"
        <?= $currentPage <= 1 ? 'disabled aria-disabled="true"' : '' ?>
    >
        Previous
    </button>

    <?php
    $maxButtons = 5;
    $startPage = max(1, $currentPage - floor($maxButtons / 2));
    $endPage = min($totalPages, $startPage + $maxButtons - 1);

    if ($endPage - $startPage < $maxButtons - 1) {
        $startPage = max(1, $endPage - $maxButtons + 1);
    }

    if ($startPage > 1):
    ?>
        <button class="pagination-btn" data-page="1">1</button>
        <?php if ($startPage > 2): ?>
            <span class="pagination-ellipsis">...</span>
        <?php endif; ?>
    <?php endif; ?>

    <?php for ($i = $startPage; $i <= $endPage; $i++): ?>
        <button
            class="pagination-btn<?= $i === $currentPage ? ' active' : '' ?>"
            data-page="<?= $i ?>"
            <?= $i === $currentPage ? 'aria-current="page"' : '' ?>
        >
            <?= $i ?>
        </button>
    <?php endfor; ?>

    <?php if ($endPage < $totalPages): ?>
        <?php if ($endPage < $totalPages - 1): ?>
            <span class="pagination-ellipsis">...</span>
        <?php endif; ?>
        <button class="pagination-btn" data-page="<?= $totalPages ?>"><?= $totalPages ?></button>
    <?php endif; ?>

    <button
        class="pagination-btn<?= $currentPage >= $totalPages ? ' disabled' : '' ?>"
        data-page="<?= $currentPage + 1 ?>"
        <?= $currentPage >= $totalPages ? 'disabled aria-disabled="true"' : '' ?>
    >
        Next
    </button>
</div>
