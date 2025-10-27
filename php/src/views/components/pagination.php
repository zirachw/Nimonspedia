<?php
/**
 * Pagination Component
 * 
 * Required variables:
 * - $pagination: array with 'page', 'totalPages' keys
 */

$currentPage = $pagination['page'] ?? 1;
$totalPages = $pagination['totalPages'] ?? 1;

if ($totalPages <= 1) {
    echo '<div class="pagination" id="pagination"></div>';
    return;
}

// Build URL function - preserves all current GET params
$buildUrl = function($page) {
    $params = $_GET;
    $params['page'] = $page;
    unset($params['ajax']); // Remove ajax param from visible URLs
    return '?' . http_build_query($params);
};
?>

<div class="pagination" id="pagination">
    <!-- Previous Button (always shown, disabled when on first page) -->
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
    // Page numbers with ellipsis
    $maxButtons = 5;
    $startPage = max(1, $currentPage - floor($maxButtons / 2));
    $endPage = min($totalPages, $startPage + $maxButtons - 1);

    if ($endPage - $startPage < $maxButtons - 1) {
        $startPage = max(1, $endPage - $maxButtons + 1);
    }

    // First page + ellipsis
    if ($startPage > 1):
    ?>
        <div>
            <a href="<?= $buildUrl(1) ?>" class="pagination-link">1</a>
        </div>
        <?php if ($startPage > 2): ?>
            <span class="pagination-ellipsis">...</span>
        <?php endif; ?>
    <?php endif; ?>

    <!-- Page numbers -->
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

    <!-- Ellipsis + last page -->
    <?php if ($endPage < $totalPages): ?>
        <?php if ($endPage < $totalPages - 1): ?>
            <span class="pagination-ellipsis">...</span>
        <?php endif; ?>
        <div>
            <a href="<?= $buildUrl($totalPages) ?>" class="pagination-link"><?= $totalPages ?></a>
        </div>
    <?php endif; ?>

    <!-- Next Button (always shown, disabled when on last page) -->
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

