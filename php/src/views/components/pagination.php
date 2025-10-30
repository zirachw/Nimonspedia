<?php
$currentPage = $pagination['page'] ?? 1;
$totalPages = $pagination['totalPages'] ?? 1;

if ($totalPages <= 1) {
    echo '<div class="pagination" id="pagination"></div>';
    return;
}
$buildUrl = function($page) {
    $params = $_GET;
    $params['page'] = $page;
    unset($params['ajax']);
    return '?' . http_build_query($params);
};
?>

<div class="pagination" id="pagination">
    <div>
        <a 
            href="<?= $currentPage > 1 ? $buildUrl($currentPage - 1) : '#' ?>" 
            class="pagination-link<?= $currentPage <= 1 ? ' disabled' : '' ?>"
            <?= $currentPage <= 1 ? 'aria-disabled="true"' : '' ?>
        >
            Previous
        </a>
    </div>

    <?php
    $maxButtons = 5;
    $startPage = max(1, $currentPage - floor($maxButtons / 2));
    $endPage = min($totalPages, $startPage + $maxButtons - 1);

    if ($endPage - $startPage < $maxButtons - 1) {
        $startPage = max(1, $endPage - $maxButtons + 1);
    }

    if ($startPage > 1):
    ?>
        <div>
            <a href="<?= $buildUrl(1) ?>" class="pagination-link">1</a>
        </div>
        <?php if ($startPage > 2): ?>
            <span class="pagination-ellipsis">...</span>
        <?php endif; ?>
    <?php endif; ?>

    <?php for ($i = $startPage; $i <= $endPage; $i++): ?>
        <div>
            <a 
                href="<?= $buildUrl($i) ?>" 
                class="pagination-link<?= $i === $currentPage ? ' active' : '' ?>"
                <?= $i === $currentPage ? 'aria-current="page"' : '' ?>
            >
                <?= $i ?>
            </a>
        </div>
    <?php endfor; ?>

    <?php if ($endPage < $totalPages): ?>
        <?php if ($endPage < $totalPages - 1): ?>
            <span class="pagination-ellipsis">...</span>
        <?php endif; ?>
        <div>
            <a href="<?= $buildUrl($totalPages) ?>" class="pagination-link"><?= $totalPages ?></a>
        </div>
    <?php endif; ?>

    <div>
        <a 
            href="<?= $currentPage < $totalPages ? $buildUrl($currentPage + 1) : '#' ?>" 
            class="pagination-link<?= $currentPage >= $totalPages ? ' disabled' : '' ?>"
            <?= $currentPage >= $totalPages ? 'aria-disabled="true"' : '' ?>
        >
            Next
        </a>
    </div>
</div>

