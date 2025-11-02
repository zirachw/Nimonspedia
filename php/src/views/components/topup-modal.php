<div class="modal" id="topup-modal">
    <div class="modal-content">
        <div class="modal-header">
            <h3>Top-up Balance</h3>
        </div>
        <div class="modal-body">
            <form id="topup-form">
                <div class="form-group">
                    <label for="topup-amount" class="form-label">Top-up Amount</label>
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
                    <p class="form-help">Minimum Rp10,000, Maximum Rp10,000,000</p>
                </div>
                <div class="quick-amount-buttons">
                    <p class="quick-amount-label">Quick amounts:</p>
                    <div class="quick-amount-grid">
                        <button type="button" class="quick-amount-btn" data-amount="50000">Rp50,000</button>
                        <button type="button" class="quick-amount-btn" data-amount="100000">Rp100,000</button>
                        <button type="button" class="quick-amount-btn" data-amount="200000">Rp200,000</button>
                        <button type="button" class="quick-amount-btn" data-amount="500000">Rp500,000</button>
                        <button type="button" class="quick-amount-btn" data-amount="1000000">Rp1,000,000</button>
                        <button type="button" class="quick-amount-btn" data-amount="5000000">Rp5,000,000</button>
                    </div>
                </div>
                <div class="topup-summary">
                    <div class="summary-row">
                        <span>Current Balance:</span>
                        <span id="current-balance-display">Rp0</span>
                    </div>
                    <div class="summary-row">
                        <span>Top-up Amount:</span>
                        <span id="topup-amount-display">Rp0</span>
                    </div>
                    <hr class="summary-divider">
                    <div class="summary-row summary-total">
                        <strong>Balance After Top-up:</strong>
                        <strong id="new-balance-display">Rp0</strong>
                    </div>
                </div>
            </form>
        </div>
        <div class="modal-footer" style="border-top: none; padding-top: 0;">
            <button class="btn btn-secondary" id="cancel-topup">Cancel</button>
            <button class="btn btn-primary" id="confirm-topup">
                <span class="btn-text">Confirm Top-up</span>
                <span class="btn-loading" style="display: none;">
                    <span class="spinner"></span> Processing...
                </span>
            </button>
        </div>
    </div>
</div>

<script src="/js/topup.js"></script>
