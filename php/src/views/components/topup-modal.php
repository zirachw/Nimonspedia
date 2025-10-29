
<div class="modal" id="topup-modal">
    <div class="modal-content">
        <div class="modal-header">
            <h3>Top-up Saldo</h3>
            <button class="modal-close" id="close-topup-modal">&times;</button>
        </div>
        <div class="modal-body">
            <form id="topup-form">
                <div class="form-group">
                    <label for="topup-amount" class="form-label">Jumlah Top-up</label>
                    <div class="amount-input-wrapper">
                        <span class="currency-prefix">Rp</span>
                        <input
                            type="number"
                            id="topup-amount"
                            name="amount"
                            class="form-input amount-input"
                            placeholder="0"
                            min="10000"
                            max="10000000"
                            step="10000"
                            required
                        >
                    </div>
                    <p class="form-help">Minimal Rp10.000, Maksimal Rp10.000.000</p>
                </div>

                <div class="quick-amount-buttons">
                    <p class="quick-amount-label">Jumlah cepat:</p>
                    <div class="quick-amount-grid">
                        <button type="button" class="quick-amount-btn" data-amount="50000">Rp50.000</button>
                        <button type="button" class="quick-amount-btn" data-amount="100000">Rp100.000</button>
                        <button type="button" class="quick-amount-btn" data-amount="200000">Rp200.000</button>
                        <button type="button" class="quick-amount-btn" data-amount="500000">Rp500.000</button>
                        <button type="button" class="quick-amount-btn" data-amount="1000000">Rp1.000.000</button>
                        <button type="button" class="quick-amount-btn" data-amount="5000000">Rp5.000.000</button>
                    </div>
                </div>

                <div class="topup-summary">
                    <div class="summary-row">
                        <span>Saldo Saat Ini:</span>
                        <span id="current-balance-display">Rp0</span>
                    </div>
                    <div class="summary-row">
                        <span>Jumlah Top-up:</span>
                        <span id="topup-amount-display">Rp0</span>
                    </div>
                    <hr class="summary-divider">
                    <div class="summary-row summary-total">
                        <strong>Saldo Setelah Top-up:</strong>
                        <strong id="new-balance-display">Rp0</strong>
                    </div>
                </div>
            </form>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" id="cancel-topup">Batal</button>
            <button class="btn btn-primary" id="confirm-topup">
                <span class="btn-text">Konfirmasi Top-up</span>
                <span class="btn-loading" style="display: none;">
                    <span class="spinner"></span> Memproses...
                </span>
            </button>
        </div>
    </div>
</div>

<script src="/js/topup.js"></script>
