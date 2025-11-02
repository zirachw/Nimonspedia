let checkoutData = {};

document.addEventListener("DOMContentLoaded", function () {
  const mainContent = document.querySelector(".main-content");
  if (mainContent) {
    checkoutData = {
      userId: parseInt(mainContent.dataset.userId),
      currentBalance: parseFloat(mainContent.dataset.currentBalance),
      grandTotal: parseFloat(mainContent.dataset.grandTotal),
      userFullName: mainContent.dataset.userFullname,
      userAddress: mainContent.dataset.userAddress,
    };
  }
  initializeCheckout();
});

function initializeCheckout() {
  setupAddressEdit();
  setupCheckoutButton();
  setupModal();
}

function setupAddressEdit() {
  const editBtn = document.getElementById("edit-address-btn");
  const cancelBtn = document.getElementById("cancel-edit-btn");
  const saveBtn = document.getElementById("save-address-btn");
  const addressDisplay = document.getElementById("address-display");
  const addressForm = document.getElementById("address-edit-form");

  if (editBtn) {
    editBtn.addEventListener("click", function () {
      addressDisplay.style.display = "none";
      addressForm.style.display = "block";
    });
  }

  if (cancelBtn) {
    cancelBtn.addEventListener("click", function () {
      addressDisplay.style.display = "block";
      addressForm.style.display = "none";

      document.getElementById("edit-full-name").value = checkoutData.userFullName;
      document.getElementById("edit-address").value = checkoutData.userAddress;
    });
  }

  if (saveBtn) {
    saveBtn.addEventListener("click", function () {
      const fullName = document.getElementById("edit-full-name").value.trim();
      const address = document.getElementById("edit-address").value.trim();

      if (!fullName || !address) {
        showToast("Nama dan alamat tidak boleh kosong", "error");
        return;
      }

      const addressNameEl = addressDisplay.querySelector(".address-name strong");
      const addressTextEl = addressDisplay.querySelector(".address-text");
      if (addressNameEl) addressNameEl.textContent = fullName;
      if (addressTextEl) addressTextEl.textContent = address;

      checkoutData.userFullName = fullName;
      checkoutData.userAddress = address;

      addressDisplay.style.display = "block";
      addressForm.style.display = "none";

      showToast("Alamat berhasil diperbarui", "success");
    });
  }
}

function setupCheckoutButton() {
  const checkoutBtn = document.getElementById("checkout-btn");
  const modal = document.getElementById("checkout-modal");

  if (checkoutBtn) {
    checkoutBtn.addEventListener("click", function () {
      if (this.disabled) {
        showToast("Saldo tidak mencukupi. Silakan top-up terlebih dahulu.", "warning");
        return;
      }
      // Show modal directly - validation happens on process
      modal.classList.add("show");
    });
  }
}

function setupModal() {
  const modal = document.getElementById("checkout-modal");
  const cancelBtn = document.getElementById("cancel-checkout");
  const confirmBtn = document.getElementById("confirm-checkout");

  if (cancelBtn) {
    cancelBtn.addEventListener("click", function () {
      modal.classList.remove("show");
    });
  }

  modal.addEventListener("click", function (e) {
    if (e.target === modal) {
      modal.classList.remove("show");
    }
  });

  if (confirmBtn) {
    confirmBtn.addEventListener("click", function () {
      processCheckout();
    });
  }
}

function processCheckout() {
  const confirmBtn = document.getElementById("confirm-checkout");
  const modal = document.getElementById("checkout-modal");
  confirmBtn.disabled = true;
  confirmBtn.textContent = "Memproses...";

  ajax("/api/checkout/process", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      full_name: checkoutData.userFullName,
      address: checkoutData.userAddress,
    }),
    onSuccess: function (data) {
      modal.classList.remove("show");
      showToast("Checkout berhasil! Mengarahkan ke halaman pesanan...", "success");
      const cartCountElement = document.getElementById("cart-count");
      if (cartCountElement) {
        cartCountElement.textContent = "0";
      }
      setTimeout(function () {
        window.location.href = "/orders?success=1";
      }, 1500);
    },
    onError: function (error, response) {
      confirmBtn.disabled = false;
      confirmBtn.textContent = "Ya, Lanjutkan";
      modal.classList.remove("show");

      if (response && response.invalidProducts && response.invalidProducts.length > 0) {
        showInvalidProductsModal(response.invalidProducts);
        return;
      }

      if (response && response.insufficientBalance) {
        setTimeout(function () {
          location.reload();
        }, 1500);
        return;
      }
    },
  });
}

function showInvalidProductsModal(invalidProducts) {
  const modal = document.getElementById("invalidProductsModal") || createInvalidProductsModal();
  const productsList = modal.querySelector(".invalid-products-list");

  productsList.innerHTML = invalidProducts
    .map(
      (item) => `
    <div class="invalid-product-item" data-cart-id="${item.cart_item_id}" data-product-id="${
        item.product_id
      }">
      <div class="invalid-product-info">
        <h6 class="invalid-product-name">${item.product_name}</h6>
        <p class="invalid-product-error" style="color: #ef4444; margin: 0.25rem 0;">
          ${
            item.error_type === "insufficient_stock"
              ? `Insufficient stock. Requested: ${item.requested}, Available: ${item.available}`
              : item.error
          }
        </p>
      </div>
      <button class="btn btn-danger btn-sm delete-invalid-btn" data-cart-id="${item.cart_item_id}">
        Delete
      </button>
    </div>
  `
    )
    .join("");

  modal.classList.add("show");
}

function createInvalidProductsModal() {
  const modal = document.createElement("div");
  modal.id = "invalidProductsModal";
  modal.className = "modal";
  modal.innerHTML = `
    <div class="modal-content">
      <div class="modal-header">
        <h3>Products Unavailable</h3>
      </div>
      <div class="modal-body">
        <p class="modal-description">Some products cannot be processed. Please delete the following products to continue with checkout:</p>
        <div class="invalid-products-list"></div>
      </div>
      <div class="modal-footer" style="border-top: none; padding-top: 0;">
        <button class="btn btn-secondary" id="cancel-invalid-modal-checkout">Close</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  // Event delegation for delete buttons
  modal.querySelector(".invalid-products-list").addEventListener("click", function (e) {
    if (e.target.classList.contains("delete-invalid-btn")) {
      const cartId = e.target.dataset.cartId;
      deleteInvalidProductFromCheckout(cartId, modal);
    }
  });

  // Close handlers
  modal
    .querySelector("#cancel-invalid-modal-checkout")
    .addEventListener("click", () => closeInvalidProductsModal());
  modal.addEventListener("click", function (e) {
    if (e.target === modal) {
      closeInvalidProductsModal();
    }
  });

  return modal;
}

function closeInvalidProductsModal() {
  const modal = document.getElementById("invalidProductsModal");
  if (modal) {
    modal.classList.remove("show");
  }
}

function deleteInvalidProductFromCheckout(cartId, modal) {
  ajax(`/api/cart/remove/${cartId}`, {
    method: "POST",
    onSuccess: function (data) {
      // Remove from modal
      const modalItem = modal.querySelector(`.invalid-product-item[data-cart-id="${cartId}"]`);
      if (modalItem) {
        modalItem.remove();
      }

      // Remove from checkout page display
      const checkoutItem =
        document.querySelector(`.checkout-item[data-cart-id="${cartId}"]`) ||
        document.querySelector(`.checkout-item[data-product-id="${modalItem?.dataset.productId}"]`);
      if (checkoutItem) {
        const storeSection = checkoutItem.closest(".store-section");
        checkoutItem.remove();

        // Check if store section is now empty
        if (storeSection && storeSection.querySelectorAll(".checkout-item").length === 0) {
          storeSection.remove();
        }
      }

      // Update cart count
      const cartCountElement = document.getElementById("cart-count");
      if (cartCountElement && data.productCount !== undefined) {
        cartCountElement.textContent = data.productCount;
      }

      // Check if any invalid products remain in modal
      const remainingInvalid = modal.querySelectorAll(".invalid-product-item").length;
      if (remainingInvalid === 0) {
        closeInvalidProductsModal();

        // Redirect to cart page after deleting all invalid products
        window.location.href = "/cart";
      }
    },
    onError: function (error) {
      // Error already shown by ajax wrapper
    },
  });
}

// Reload page after successful top-up to refresh balance
document.addEventListener("topUpSuccess", function (event) {
  location.reload();
});
