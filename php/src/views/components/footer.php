    <footer class="footer">
        <div class="footer-container">
            <p>&copy; <?= date('Y') ?>, Nimonspedia. All rights reserved.</p>
        </div>
    </footer>

    <?php if (isset($additionalJS)): ?>
        <?php foreach ($additionalJS as $js): ?>
            <script src="<?= $js ?>"></script>
        <?php endforeach; ?>
    <?php endif; ?>
</body>
</html>
