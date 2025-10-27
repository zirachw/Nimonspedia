<?php if (!empty($breadcrumbs)): ?>
<nav class="breadcrumb">
    <?php foreach ($breadcrumbs as $index => $crumb): ?>
        <?php if ($index > 0): ?><span>›</span><?php endif; ?>
        <?php if (isset($crumb['url'])): ?>
            <a href="<?= $crumb['url'] ?>"><?= htmlspecialchars($crumb['label']) ?></a>
        <?php else: ?>
            <span><?= htmlspecialchars($crumb['label']) ?></span>
        <?php endif; ?>
    <?php endforeach; ?>
</nav>
<?php endif; ?>
