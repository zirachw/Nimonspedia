<?php

class CartController extends Controller
{
    private Cart $cartModel;
    private Product $productModel;
    private User $userModel;

    public function __construct()
    {
        $this->cartModel = new Cart();
        $this->productModel = new Product();
        $this->userModel = new User();
    }

    public function index(): void
    {
        $userId = $_SESSION['user_id'];
        $cartItems = $this->cartModel->getByUserId($userId);
        $total = $this->cartModel->getTotal($userId);
        $itemCount = $this->cartModel->getItemCount($userId);
        $user = $this->userModel->find($userId);

        if ($this->isAjax()) {
            $this->json([
                'success' => true,
                'items' => $cartItems,
                'total' => $total,
                'itemCount' => $itemCount
            ]);
            return;
        }

        $this->view('buyer/cart', [
            'cartItems' => $cartItems,
            'total' => $total,
            'itemCount' => $itemCount,
            'user' => $user
        ]);
    }

    public function add(): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            $this->json(['success' => false, 'error' => 'Method not allowed'], 405);
            return;
        }

        $userId = $_SESSION['user_id'];
        $productId = (int)($_POST['product_id'] ?? 0);
        $quantity = (int)($_POST['quantity'] ?? 1);

        if ($productId <= 0) {
            $this->json(['success' => false, 'error' => 'Invalid product ID'], 400);
            return;
        }

        if ($quantity <= 0) {
            $this->json(['success' => false, 'error' => 'Quantity must be greater than 0'], 400);
            return;
        }

        $product = $this->productModel->getById($productId);
        if (!$product) {
            $this->json(['success' => false, 'error' => 'Product not found'], 404);
            return;
        }

        $existingCartItem = $this->cartModel->getByUserAndProduct($userId, $productId);
        $totalQuantity = $existingCartItem ? $existingCartItem['quantity'] + $quantity : $quantity;

        if ($product['stock'] < $totalQuantity) {
            $this->json([
                'success' => false,
                'error' => 'Insufficient stock. Available: ' . $product['stock']
            ], 400);
            return;
        }

        $success = $this->cartModel->addItem($userId, $productId, $quantity);
        $productCount = $this->cartModel->getDistinctProductCount($userId);
        if ($success) {
            $total = $this->cartModel->getTotal($userId);
            $itemCount = $this->cartModel->getItemCount($userId);
            $this->json([
                'success' => true,
                'message' => 'Item added to cart',
                'total' => $total,
                'itemCount' => $itemCount,
                'productCount' => $productCount
            ]);
        } else {
            $this->json(['success' => false, 'error' => 'Failed to add item to cart'], 500);
        }
    }

    public function update($id): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            $this->json(['success' => false, 'error' => 'Method not allowed'], 405);
            return;
        }

        $userId = $_SESSION['user_id'];
        $cartId = (int)$id;
        $quantity = (int)($_POST['quantity'] ?? 0);

        if ($cartId <= 0) {
            $this->json(['success' => false, 'error' => 'Invalid cart item ID'], 400);
            return;
        }

        if ($quantity < 0) {
            $this->json(['success' => false, 'error' => 'Invalid quantity'], 400);
            return;
        }

        if (!$this->cartModel->belongsToUser($cartId, $userId)) {
            http_response_code(403);
            $this->json(['success' => false, 'error' => 'Unauthorized'], 403);
            return;
        }

        $cartItem = $this->cartModel->find($cartId);
        if (!$cartItem) {
            $this->json(['success' => false, 'error' => 'Cart item not found'], 404);
            return;
        }

        if ($quantity > 0) {
            $product = $this->productModel->getById($cartItem['product_id']);
            if (!$product) {
                $this->json(['success' => false, 'error' => 'Product not found'], 404);
                return;
            }

            if ($product['stock'] < $quantity) {
                $this->json([
                    'success' => false,
                    'error' => 'Insufficient stock. Available: ' . $product['stock']
                ], 400);
                return;
            }
        }

        $success = $this->cartModel->updateQuantity($cartId, $quantity);
        $productCount = $this->cartModel->getDistinctProductCount($userId);
        if ($success) {
            $total = $this->cartModel->getTotal($userId);
            $itemCount = $this->cartModel->getItemCount($userId);
            $message = $quantity > 0 ? 'Quantity updated' : 'Item removed from cart';
            $this->json([
                'success' => true,
                'message' => $message,
                'total' => $total,
                'itemCount' => $itemCount,
                'productCount' => $productCount
            ]);
        } else {
            $this->json(['success' => false, 'error' => 'Failed to update quantity'], 500);
        }
    }

    public function remove($id): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            $this->json(['success' => false, 'error' => 'Method not allowed'], 405);
            return;
        }

        $userId = $_SESSION['user_id'];
        $cartId = (int)$id;

        if ($cartId <= 0) {
            $this->json(['success' => false, 'error' => 'Invalid cart item ID'], 400);
            return;
        }

        if (!$this->cartModel->belongsToUser($cartId, $userId)) {
            http_response_code(403);
            $this->json(['success' => false, 'error' => 'Unauthorized'], 403);
            return;
        }

        $success = $this->cartModel->delete($cartId);
        $productCount = $this->cartModel->getDistinctProductCount($userId);
        if ($success) {
            $total = $this->cartModel->getTotal($userId);
            $itemCount = $this->cartModel->getItemCount($userId);
            $this->json([
                'success' => true,
                'message' => 'Item removed from cart',
                'total' => $total,
                'itemCount' => $itemCount,
                'productCount' => $productCount
            ]);
        } else {
            $this->json(['success' => false, 'error' => 'Failed to remove item'], 500);
        }
    }

    /**
     * Validate selected cart items for availability and stock, then save to session - API endpoint
     */
    public function process(): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            $this->json(['success' => false, 'error' => 'Method not allowed'], 405);
            return;
        }

        $userId = $_SESSION['user_id'];
        $input = json_decode(file_get_contents('php://input'), true);
        $selectedItems = $input['selectedItems'] ?? [];

        if (empty($selectedItems)) {
            $this->json(['success' => false, 'error' => 'No items selected'], 400);
            return;
        }

        // Get all cart items with product info (including soft-deleted products for validation)
        $allCartItems = $this->cartModel->getByUserIdWithDeleted($userId);
        $cartItemsMap = [];
        foreach ($allCartItems as $item) {
            $cartItemsMap[$item['id']] = $item;
        }

        // Validate ownership and stock
        $invalidProducts = [];
        foreach ($selectedItems as $cartId) {
            if (!isset($cartItemsMap[$cartId])) {
                // Cart item was deleted - treat as invalid product
                $invalidProducts[] = [
                    'cart_item_id' => $cartId,
                    'product_id' => null,
                    'product_name' => 'Unknown Product',
                    'error' => 'Product has been removed from cart',
                    'error_type' => 'not_found'
                ];
                continue;
            }

            $cartItem = $cartItemsMap[$cartId];
            
            // Check if product is soft-deleted
            if ($cartItem['deleted_at'] !== null) {
                $invalidProducts[] = [
                    'cart_item_id' => $cartItem['id'],
                    'product_id' => $cartItem['product_id'],
                    'product_name' => $cartItem['name'],
                    'error' => 'Product has been deleted by seller',
                    'error_type' => 'not_found'
                ];
                continue;
            }

            $product = $this->productModel->getById($cartItem['product_id']);

            if (!$product) {
                $invalidProducts[] = [
                    'cart_item_id' => $cartItem['id'],
                    'product_id' => $cartItem['product_id'],
                    'product_name' => $cartItem['name'],
                    'error' => 'Product not found or has been deleted',
                    'error_type' => 'not_found'
                ];
            } elseif ($product['stock'] < $cartItem['quantity']) {
                $invalidProducts[] = [
                    'cart_item_id' => $cartItem['id'],
                    'product_id' => $cartItem['product_id'],
                    'product_name' => $product['name'],
                    'requested' => $cartItem['quantity'],
                    'available' => $product['stock'],
                    'error' => "Insufficient stock. Available: {$product['stock']}",
                    'error_type' => 'insufficient_stock'
                ];
            }
        }

        // If invalid products found, return them
        if (!empty($invalidProducts)) {
            $this->json([
                'success' => false,
                'error' => 'Some products are no longer available',
                'invalidProducts' => $invalidProducts
            ], 400);
            return;
        }

        // All valid - save selected items to session
        $_SESSION['selected_cart_items'] = array_map('intval', $selectedItems);

        $this->json([
            'success' => true,
            'message' => 'Cart validated and items selected'
        ]);
    }
}
