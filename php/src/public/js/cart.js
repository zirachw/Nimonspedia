let cartItemToDelete = null;

document.addEventListener("DOMContentLoaded", function () {
  initializeCart();
  setupDeleteModal();
});

function initializeCart() {
  setupQuantityControls();
  setupRemoveButtons();
  setupCheckoutButton();
  setupCheckboxes();
  updateCartTotals();
}

function setupDeleteModal() {
  const confirmBtn = document.getElementById("confirmDeleteCartItem");
  if (confirmBtn) {
    confirmBtn.addEventListener("click", function () {
      if (cartItemToDelete) {
        removeItem(cartItemToDelete);
        closeDeleteCartItemModal();
      }
    });
  }

  const modal = document.getElementById("deleteCartItemModal");
  if (modal) {
    modal.addEventListener("click", function (e) {
      if (e.target === modal) {
        closeDeleteCartItemModal();
      }
    });
  }
}

function setupQuantityControls() {
  document.querySelectorAll(".quantity-decrease").forEach((btn) => {
    btn.addEventListener("click", function () {
      const cartId = this.getAttribute("data-cart-id");
      const input = document.querySelector(`.quantity-input[data-cart-id="${cartId}"]`);
      const currentValue = parseInt(input.value);

      if (currentValue > 1) {
        updateQuantity(cartId, currentValue - 1, input);
      } else if (currentValue === 1) {
        openDeleteCartItemModal(cartId);
      }
    });
  });

  document.querySelectorAll(".quantity-increase").forEach((btn) => {
    btn.addEventListener("click", function () {
      const cartId = this.getAttribute("data-cart-id");
      const maxStock = parseInt(this.getAttribute("data-max"));
      const input = document.querySelector(`.quantity-input[data-cart-id="${cartId}"]`);
      const currentValue = parseInt(input.value);

      if (currentValue < maxStock) {
        updateQuantity(cartId, currentValue + 1, input);
      } else {
        showToast("Stok tidak mencukupi", "warning");
      }
    });
  });

  document.querySelectorAll(".quantity-input").forEach((input) => {
    input.addEventListener("change", function () {
      const cartId = this.getAttribute("data-cart-id");
      const newValue = parseInt(this.value);
      const max = parseInt(this.getAttribute("max"));

      if (newValue <= 0 || isNaN(newValue)) {
        if (confirm("Hapus produk ini dari keranjang?")) {
          removeItem(cartId);
        } else {
          this.value = 1;
        }
      } else if (newValue > max) {
        this.value = max;
        showToast("Stok tidak mencukupi", "warning");
        updateQuantity(cartId, max, this);
      } else {
        updateQuantity(cartId, newValue, this);
      }
    });
  });
}

function updateQuantity(cartId, quantity, inputElement) {
  const formData = new FormData();
  formData.append("quantity", quantity);

  ajax(`/api/cart/update/${cartId}`, {
    method: "POST",
    body: formData,
    onSuccess: function (data) {
      inputElement.value = quantity;
      updateItemSubtotal(cartId);
      updateCartTotals();
      if (data.productCount !== undefined) {
        updateCartCount(data.productCount);
      }
      showToast(data.message || "Jumlah berhasil diperbarui", "success");
    },
    onError: function (error) {
      showToast(error || "Gagal memperbarui jumlah", "error");
      location.reload();
    },
  });
}

function updateItemSubtotal(cartId) {
  const cartItem = document.querySelector(`.cart-item[data-cart-id="${cartId}"]`);
  if (!cartItem) return;

  const quantity = parseInt(cartItem.querySelector(".quantity-input").value);
  const priceText = cartItem.querySelector(".cart-item-price").textContent;
  const price = parseInt(priceText.replace(/[^\d]/g, ""));

  const subtotal = quantity * price;
  const subtotalElement = cartItem.querySelector(".item-subtotal-value");
  if (subtotalElement) {
    subtotalElement.textContent = formatNumber(subtotal);
  }
}

function setupRemoveButtons() {
  document.querySelectorAll(".btn-remove").forEach((btn) => {
    btn.addEventListener("click", function () {
      const cartId = this.getAttribute("data-cart-id");
      openDeleteCartItemModal(cartId);
    });
  });
}

function openDeleteCartItemModal(cartId) {
  cartItemToDelete = cartId;
  const modal = document.getElementById("deleteCartItemModal");
  if (modal) {
    modal.classList.add("show");
  }
}

function closeDeleteCartItemModal() {
  cartItemToDelete = null;
  const modal = document.getElementById("deleteCartItemModal");
  if (modal) {
    modal.classList.remove("show");
  }
}

function removeItem(cartId) {
  ajax(`/api/cart/remove/${cartId}`, {
    method: "POST",
    onSuccess: function (data) {
      const cartItem = document.querySelector(`.cart-item[data-cart-id="${cartId}"]`);
      if (cartItem) {
        cartItem.style.transition = "opacity 0.3s";
        cartItem.style.opacity = "0";
        setTimeout(() => {
          cartItem.remove();
          const remainingItems = document.querySelectorAll(".cart-item");
          if (remainingItems.length === 0) {
            showEmptyCart();
          } else {
            updateCartTotals();
          }
        }, 300);
      }
      if (data.productCount !== undefined) {
        updateCartCount(data.productCount);
      }
      showToast(data.message || "Produk dihapus dari keranjang", "success");
    },
    onError: function (error) {
      showToast(error || "Gagal menghapus produk", "error");
    },
  });
}

function showEmptyCart() {
  const cartItemsSection = document.querySelector(".cart-items-section");
  if (cartItemsSection) {
    cartItemsSection.innerHTML = `
            <div class="empty-cart">
                <div class="empty-cart-icon"></div>
                <h2>Wah, keranjang belanjamu kosong</h2>
                <p>Yuk, isi dengan barang-barang impianmu!</p>
                <a href="/" class="btn btn-primary">Mulai Belanja</a>
            </div>
        `;
  }

  const totalElement = document.getElementById("cart-total");
  if (totalElement) {
    totalElement.textContent = "-";
  }

  const checkoutBtn = document.getElementById("checkout-btn");
  if (checkoutBtn) {
    checkoutBtn.textContent = "Beli (0)";
    checkoutBtn.disabled = true;
  }
}

function setupCheckboxes() {
  document.querySelectorAll(".item-checkbox").forEach((checkbox) => {
    checkbox.addEventListener("change", function () {
      updateCartTotals();
    });
  });
}

function updateCartTotals() {
  let total = 0;

  document.querySelectorAll(".cart-item").forEach((item) => {
    const checkbox = item.querySelector(".item-checkbox");
    if (checkbox && checkbox.checked) {
      const quantity = parseInt(item.querySelector(".quantity-input").value);
      const priceText = item.querySelector(".cart-item-price").textContent;
      const price = parseInt(priceText.replace(/[^\d]/g, ""));
      total += quantity * price;
    }
  });

  const totalElement = document.getElementById("cart-total");
  if (totalElement) {
    totalElement.textContent = "Rp" + formatNumber(total);
  }

  const checkedItems = document.querySelectorAll(".item-checkbox:checked").length;
  const checkoutBtn = document.getElementById("checkout-btn");
  if (checkoutBtn) {
    checkoutBtn.textContent = `Beli (${checkedItems})`;
    checkoutBtn.disabled = checkedItems === 0;
  }
}

function setupCheckoutButton() {
  const checkoutBtn = document.getElementById("checkout-btn");
  if (checkoutBtn) {
    checkoutBtn.addEventListener("click", function () {
      const selectedItems = [];

      document.querySelectorAll(".item-checkbox:checked").forEach((checkbox) => {
        const cartItem = checkbox.closest(".cart-item");
        const cartId = cartItem.getAttribute("data-cart-id");
        selectedItems.push(cartId);
      });

      if (selectedItems.length === 0) {
        showToast("Pilih minimal 1 produk untuk checkout", "warning");
        return;
      }

      processCart(selectedItems);
    });
  }
}

function processCart(selectedItems) {
  ajax("/api/cart/process", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ selectedItems: selectedItems }),
    onSuccess: function (data) {
      window.location.href = "/checkout";
    },
    onError: function (error, response) {
      if (response && response.invalidProducts && response.invalidProducts.length > 0) {
        showInvalidProductsModal(response.invalidProducts, selectedItems);
      }
    },
  });
}

function showInvalidProductsModal(invalidProducts, selectedItems) {
  const modal = document.getElementById("invalidProductsModal") || createInvalidProductsModal();
  const productsList = modal.querySelector(".invalid-products-list");

  modal.dataset.selectedItems = JSON.stringify(selectedItems);

  productsList.innerHTML = invalidProducts
    .map(
      (item) => `
        <div class="invalid-product-item" data-cart-id="${item.cart_item_id}">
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
            <button class="btn btn-danger btn-sm delete-invalid-btn" data-cart-id="${
              item.cart_item_id
            }">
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
                <p class="modal-description">Some products in your cart cannot be processed. Please delete the following products to continue:</p>
                <div class="invalid-products-list"></div>
            </div>
            <div class="modal-footer" style="border-top: none; padding-top: 0;">
                <button class="btn btn-secondary" id="cancel-invalid-modal">Close</button>
            </div>
        </div>
    `;
  document.body.appendChild(modal);

  // Event delegation for delete buttons
  modal.querySelector(".invalid-products-list").addEventListener("click", function (e) {
    if (e.target.classList.contains("delete-invalid-btn")) {
      const cartId = e.target.dataset.cartId;
      deleteInvalidProduct(cartId, modal);
    }
  });

  // Close handlers
  modal
    .querySelector("#cancel-invalid-modal")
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

function deleteInvalidProduct(cartId, modal) {
  ajax(`/api/cart/remove/${cartId}`, {
    method: "POST",
    onSuccess: function (data) {
      // Remove from modal
      const modalItem = modal.querySelector(`.invalid-product-item[data-cart-id="${cartId}"]`);
      if (modalItem) {
        modalItem.remove();
      }

      // Remove from cart display
      const cartItem = document.querySelector(`.cart-item[data-cart-id="${cartId}"]`);
      if (cartItem) {
        cartItem.remove();
      }

      // Update cart count
      if (data.productCount !== undefined) {
        updateCartCount(data.productCount);
      }

      // Update selected items list
      const selectedItems = JSON.parse(modal.dataset.selectedItems || "[]");
      const updatedItems = selectedItems.filter((id) => id !== parseInt(cartId));
      modal.dataset.selectedItems = JSON.stringify(updatedItems);

      // Check if any invalid products remain in modal
      const remainingInvalid = modal.querySelectorAll(".invalid-product-item").length;
      if (remainingInvalid === 0) {
        closeInvalidProductsModal();

        // Check if any cart items remain
        const remainingCartItems = document.querySelectorAll(".cart-item").length;
        if (remainingCartItems === 0) {
          showEmptyCart();
        } else {
          // Reload page to refresh cart state
          location.reload();
        }
      }
    },
    onError: function (error) {
      // Error already shown by ajax wrapper
    },
  });
}

function updateCartCount(count) {
  const cartCountElement = document.getElementById("cart-count");
  if (cartCountElement) {
    cartCountElement.textContent = count;
    cartCountElement.style.display = count > 0 ? "block" : "none";
  }
}

document.addEventListener("topUpSuccess", function (event) {
  const { newBalance } = event.detail;
  const userBalance = document.getElementsByClassName("balance-value");
  if (userBalance && userBalance[0]) {
    userBalance[0].textContent = `Rp${newBalance.toLocaleString("id-ID")}`;
  }
});
