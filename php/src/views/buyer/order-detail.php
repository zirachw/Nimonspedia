<?php
$title = 'Detail Transaksi - Nimonspedia';
$styles = ['pages/orders', 'pages/checkout', 'components/modal', 'components/breadcrumb'];
$additionalJS = ['/js/toast.js', '/js/orders.js'];
require_once __DIR__ . '/../components/head.php';
require_once __DIR__ . '/../components/navbar.php';
?>

<main class="main-content">
    <?php
    $breadcrumbs = [
        ['label' => 'Daftar Transaksi', 'url' => '/orders'],
        ['label' => 'Detail Transaksi']
    ];
    require_once __DIR__ . '/../components/breadcrumb.php';
    ?>

        <div class="order-detail-layout">
            
            <div class="order-detail-main">
                <div class="detail-section">
                    <div class="section-header-row">
                        <h2 class="section-title">Detail Transaksi</h2>
                        <span class="status-badge status-<?= strtolower(str_replace('_', '-', $order['status'])) ?>">
                            <?= ucwords(str_replace('_', ' ', $order['status'])) ?>
                        </span>
                    </div>
                    <div class="order-detail-info">
                        <div class="info-row">
                            <span class="info-label">No. Invoice:</span>
                            <span class="info-value">INV/<?= date('Ymd', strtotime($order['created_at'])) ?>/<?= str_pad($order['id'], 10, '0', STR_PAD_LEFT) ?></span>
                        </div>
                        <div class="info-row">
                            <span class="info-label">Tanggal Pembelian:</span>
                            <span class="info-value"><?= date('d M Y H:i', strtotime($order['created_at'])) ?></span>
                        </div>
                        <div class="info-row">
                            <span class="info-label">Toko:</span>
                            <span class="info-value"><?= htmlspecialchars($order['store_name']) ?></span>
                        </div>
                        <?php if ($order['confirmed_at']): ?>
                            <div class="info-row">
                                <span class="info-label">Waktu Konfirmasi:</span>
                                <span class="info-value"><?= date('d M Y H:i', strtotime($order['confirmed_at'])) ?></span>
                            </div>
                        <?php endif; ?>
                        <?php if ($order['received_at']): ?>
                            <div class="info-row">
                                <span class="info-label">Waktu Diterima:</span>
                                <span class="info-value"><?= date('d M Y H:i', strtotime($order['received_at'])) ?></span>
                            </div>
                        <?php endif; ?>
                    </div>
                </div>

                <div class="detail-section">
                    <h3 class="section-subtitle">Alamat Pengiriman</h3>
                    <div class="address-box">
                        <strong><?= htmlspecialchars($order['buyer_name']) ?></strong>
                        <p><?= htmlspecialchars($order['buyer_address']) ?></p>
                    </div>
                </div>

                <div class="detail-section store-section">
                    <div class="store-header">
                        <h3 class="store-name"><?= htmlspecialchars($order['store_name']) ?></h3>
                    </div>
                    <?php foreach ($orderItems as $item): ?>
                        <div class="checkout-item">
                            <div class="item-image">
                                <img src="<?= htmlspecialchars($item['product_image'] ?? '/images/placeholder.png') ?>"
                                     alt="<?= htmlspecialchars($item['product_name']) ?>">
                            </div>
                            <div class="item-details">
                                <h4 class="item-name"><?= htmlspecialchars($item['product_name']) ?></h4>
                                <p class="item-quantity">Jumlah: <?= $item['quantity'] ?></p>
                            </div>
                            <div class="item-pricing">
                                <p class="item-price">Rp<?= number_format($item['price'], 0, ',', '.') ?></p>
                                <p class="item-subtotal">Rp<?= number_format($item['subtotal'], 0, ',', '.') ?></p>
                            </div>
                        </div>
                    <?php endforeach; ?>
                </div>

            </div>

            <div class="order-detail-sidebar">
                <?php if ($order['status'] === 'waiting_approval'): ?>
                    <div class="status-info-box status-info-waiting">
                        <div class="status-info-icon">⏳</div>
                        <div class="status-info-content">
                            <h3>Menunggu Persetujuan</h3>
                            <p>Pesanan Anda sedang menunggu persetujuan dari penjual</p>
                        </div>
                    </div>
                <?php elseif ($order['status'] === 'approved'): ?>
                    <div class="status-info-box status-info-approved">
                        <div class="status-info-icon">✓</div>
                        <div class="status-info-content">
                            <h3>Pesanan Disetujui</h3>
                            <p>Penjual telah menyetujui pesanan Anda dan akan segera mengirim</p>
                        </div>
                    </div>
                <?php elseif ($order['status'] === 'on_delivery'): ?>
                    <div class="status-info-box status-info-delivery">
                        <div class="status-info-icon">🚚</div>
                        <div class="status-info-content">
                            <h3>Pesanan Sedang Dikirim</h3>
                            <?php if ($order['delivery_time']): ?>
                                <?php
                                $deliveryDate = new DateTime($order['delivery_time']);
                                $estimatedArrival = clone $deliveryDate;
                                $estimatedArrival->modify('+3 days');
                                ?>
                                <p>Estimasi waktu sampai: <strong><?= $estimatedArrival->format('d M Y') ?></strong></p>
                            <?php else: ?>
                                <p>Estimasi pengiriman: 2-3 hari kerja</p>
                            <?php endif; ?>
                        </div>
                    </div>
                <?php elseif ($order['status'] === 'received'): ?>
                    <div class="status-info-box status-info-received">
                        <div class="status-info-icon">📦</div>
                        <div class="status-info-content">
                            <h3>Pesanan Diterima</h3>
                            <p>Terima kasih telah berbelanja di Nimonspedia!</p>
                        </div>
                    </div>
                <?php elseif ($order['status'] === 'rejected'): ?>
                    <div class="status-info-box status-info-rejected">
                        <div class="status-info-icon">❌</div>
                        <div class="status-info-content">
                            <h3>Wah pesanan mu ditolak</h3>
                            <a href="#" class="view-rejection-reason" id="view-rejection-reason">Lihat alasan</a>
                        </div>
                    </div>
                <?php endif; ?>

                <div class="detail-section">
                    <h3 class="section-subtitle">Ringkasan Pembayaran</h3>
                    <div class="payment-summary-detail">
                        <div class="summary-row">
                            <span>Total Harga Produk:</span>
                            <span>Rp<?= number_format($order['total_amount'], 0, ',', '.') ?></span>
                        </div>
                        <div class="summary-row">
                            <span>Total Ongkos Kirim:</span>
                            <span>Rp0</span>
                        </div>
                        <hr class="summary-divider">
                        <div class="summary-row summary-total">
                            <strong>Total Pembayaran:</strong>
                            <strong class="total-amount">Rp<?= number_format($order['total_amount'], 0, ',', '.') ?></strong>
                        </div>
                    </div>
                </div>
                
                <div class="detail-actions">
                    <?php if ($order['status'] === 'on_delivery'): ?>
                        <?php
                        $canConfirm = false;
                        if ($order['delivery_time']) {
                            $deliveryDate = new DateTime($order['delivery_time']);
                            $currentDate = new DateTime();
                            $canConfirm = $currentDate >= $deliveryDate;
                        }
                        ?>
                        <button
                            class="btn btn-primary btn-large confirm-btn"
                            data-order-id="<?= $order['id'] ?>"
                            data-delivery-time="<?= $order['delivery_time'] ? date('Y-m-d H:i:s', strtotime($order['delivery_time'])) : '' ?>"
                            <?= !$canConfirm ? 'disabled title="Konfirmasi tersedia setelah tanggal pengiriman"' : '' ?>
                        >
                            Konfirmasi Diterima
                        </button>
                        <?php if (!$canConfirm && $order['delivery_time']): ?>
                            <p class="confirm-note">
                                Tombol konfirmasi akan aktif pada <?= date('d M Y H:i', strtotime($order['delivery_time'])) ?>
                            </p>
                        <?php endif; ?>
                    <?php endif; ?>
                </div>
            </div>

        </div>
</main>

<div class="modal" id="confirm-modal">
    <div class="modal-content">
        <div class="modal-header">
            <h3>Konfirmasi Penerimaan</h3>
            <button class="modal-close" id="close-confirm-modal">&times;</button>
        </div>
        <div class="modal-body">
            <p>Apakah Anda yakin telah menerima pesanan ini?</p>
            <p class="modal-note">Dana akan diteruskan ke penjual setelah konfirmasi.</p>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" id="cancel-confirm">Batal</button>
            <button class="btn btn-primary" id="confirm-received">Ya, Sudah Diterima</button>
        </div>
    </div>
</div>

<div class="modal" id="rejection-modal">
    <div class="modal-content">
        <div class="modal-body">
            <div class="rejection-modal-content">
                <div class="rejection-icon-large">❌</div>
                <?php if (!empty($order['reject_reason'])): ?>
                    <div class="rejection-reason-box">
                        <strong>Alasan dari Penjual:</strong>
                        <p class="rejection-reason-text"><?= nl2br(htmlspecialchars($order['reject_reason'])) ?></p>
                    </div>
                <?php endif; ?>
                <p class="rejection-message">Dana sebesar <strong>Rp<?= number_format($order['total_amount'], 0, ',', '.') ?></strong> telah dikembalikan ke saldo Anda.</p>
                <p class="rejection-note">Jika Anda memiliki pertanyaan, silakan hubungi penjual.</p>
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn btn-primary" id="close-rejection-btn">Mengerti</button>
        </div>
    </div>
</div>

<?php require_once __DIR__ . '/../components/footer.php'; ?>
