<?php

class ProductManagementController extends Controller
{
    private Product $productModel;
    private Store $storeModel;

    public function __construct()
    {
        $this->productModel = new Product();
        $this->storeModel = new Store();
    }

    private function getSellerStore(): ?array
    {
        $userId = $_SESSION['user_id'] ?? null;
        if (!$userId) {
            return null;
        }
        return $this->storeModel->findByUserId($userId);
    }

    public function index(): void
    {
        $store = $this->getSellerStore();

        if (!$store) {
            $this->redirect('/seller/dashboard');
            return;
        }

        $products = $this->productModel->findByStore($store['id']);

        $this->view('seller/products/index', [
            'products' => $products,
            'store' => $store,
            'user' => $_SESSION
        ]);
    }

    public function create(): void
    {
        $store = $this->getSellerStore();

        if (!$store) {
            $this->redirect('/seller/dashboard');
            return;
        }

        $this->view('seller/products/create', [
            'store' => $store,
            'user' => $_SESSION
        ]);
    }

    public function store(): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            $this->redirect('/seller/products');
            return;
        }

        $store = $this->getSellerStore();

        if (!$store) {
            $this->json(['success' => false, 'message' => 'Store not found'], 404);
            return;
        }

        $name = trim($_POST['name'] ?? '');
        $description = trim($_POST['description'] ?? '');
        $price = floatval($_POST['price'] ?? 0);
        $stock = intval($_POST['stock'] ?? 0);

        // Validate input
        $errors = [];
        if (empty($name)) {
            $errors[] = 'Product name is required';
        }
        if ($price <= 0) {
            $errors[] = 'Price must be greater than 0';
        }
        if ($stock < 0) {
            $errors[] = 'Stock cannot be negative';
        }

        if (!empty($errors)) {
            if ($this->isAjax()) {
                $this->json(['success' => false, 'errors' => $errors], 400);
                return;
            }
            $_SESSION['errors'] = $errors;
            $this->redirect('/seller/products/create');
            return;
        }

        // Handle image upload
        $imagePath = null;
        if (isset($_FILES['image']) && $_FILES['image']['error'] === UPLOAD_ERR_OK) {
            $uploadDir = __DIR__ . '/../../../public/uploads/products/';
            if (!file_exists($uploadDir)) {
                mkdir($uploadDir, 0777, true);
            }

            $extension = pathinfo($_FILES['image']['name'], PATHINFO_EXTENSION);
            $filename = uniqid('product_') . '.' . $extension;
            $targetPath = $uploadDir . $filename;

            if (move_uploaded_file($_FILES['image']['tmp_name'], $targetPath)) {
                $imagePath = '/uploads/products/' . $filename;
            }
        }

        $productData = [
            'store_id' => $store['id'],
            'name' => $name,
            'description' => $description,
            'price' => $price,
            'stock' => $stock,
            'image_path' => $imagePath
        ];

        $productId = $this->productModel->create($productData);

        if ($this->isAjax()) {
            $this->json([
                'success' => true,
                'message' => 'Product created successfully',
                'product_id' => $productId
            ]);
            return;
        }

        $_SESSION['success'] = 'Product created successfully';
        $this->redirect('/seller/products');
    }

    public function edit(string $id = null): void
    {
        $productId = $id ?? $_GET['id'] ?? null;

        if (!$productId) {
            $this->redirect('/seller/products');
            return;
        }

        $store = $this->getSellerStore();
        if (!$store) {
            $this->redirect('/seller/dashboard');
            return;
        }

        $product = $this->productModel->find((int)$productId);

        if (!$product || $product['store_id'] != $store['id']) {
            $_SESSION['error'] = 'Product not found';
            $this->redirect('/seller/products');
            return;
        }

        $this->view('seller/products/edit', [
            'product' => $product,
            'store' => $store,
            'user' => $_SESSION
        ]);
    }

    public function update(string $id = null): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            $this->redirect('/seller/products');
            return;
        }

        $productId = $id ?? $_POST['id'] ?? null;

        if (!$productId) {
            $this->json(['success' => false, 'message' => 'Product ID required'], 400);
            return;
        }

        $store = $this->getSellerStore();
        if (!$store) {
            $this->json(['success' => false, 'message' => 'Store not found'], 404);
            return;
        }

        $product = $this->productModel->find((int)$productId);

        if (!$product || $product['store_id'] != $store['id']) {
            $this->json(['success' => false, 'message' => 'Product not found'], 404);
            return;
        }

        $name = trim($_POST['name'] ?? '');
        $description = trim($_POST['description'] ?? '');
        $price = floatval($_POST['price'] ?? 0);
        $stock = intval($_POST['stock'] ?? 0);

        // Validate input
        $errors = [];
        if (empty($name)) {
            $errors[] = 'Product name is required';
        }
        if ($price <= 0) {
            $errors[] = 'Price must be greater than 0';
        }
        if ($stock < 0) {
            $errors[] = 'Stock cannot be negative';
        }

        if (!empty($errors)) {
            $this->json(['success' => false, 'errors' => $errors], 400);
            return;
        }

        $updateData = [
            'name' => $name,
            'description' => $description,
            'price' => $price,
            'stock' => $stock
        ];

        // Handle image upload
        if (isset($_FILES['image']) && $_FILES['image']['error'] === UPLOAD_ERR_OK) {
            $uploadDir = __DIR__ . '/../../../public/uploads/products/';
            if (!file_exists($uploadDir)) {
                mkdir($uploadDir, 0777, true);
            }

            $extension = pathinfo($_FILES['image']['name'], PATHINFO_EXTENSION);
            $filename = uniqid('product_') . '.' . $extension;
            $targetPath = $uploadDir . $filename;

            if (move_uploaded_file($_FILES['image']['tmp_name'], $targetPath)) {
                // Delete old image if exists
                if (!empty($product['image_path'])) {
                    $oldImagePath = __DIR__ . '/../../../public' . $product['image_path'];
                    if (file_exists($oldImagePath)) {
                        unlink($oldImagePath);
                    }
                }
                $updateData['image_path'] = '/uploads/products/' . $filename;
            }
        }

        $success = $this->productModel->updateProduct((int)$productId, $updateData);

        if ($this->isAjax()) {
            $this->json([
                'success' => $success,
                'message' => $success ? 'Product updated successfully' : 'Failed to update product'
            ]);
            return;
        }

        $_SESSION['success'] = 'Product updated successfully';
        $this->redirect('/seller/products');
    }

    public function destroy(string $id = null): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            $this->redirect('/seller/products');
            return;
        }

        $productId = $id ?? $_POST['id'] ?? null;

        if (!$productId) {
            $this->json(['success' => false, 'message' => 'Product ID required'], 400);
            return;
        }

        $store = $this->getSellerStore();
        if (!$store) {
            $this->json(['success' => false, 'message' => 'Store not found'], 404);
            return;
        }

        $product = $this->productModel->find((int)$productId);

        if (!$product || $product['store_id'] != $store['id']) {
            $this->json(['success' => false, 'message' => 'Product not found'], 404);
            return;
        }

        // Delete image if exists
        if (!empty($product['image_path'])) {
            $imagePath = __DIR__ . '/../../../public' . $product['image_path'];
            if (file_exists($imagePath)) {
                unlink($imagePath);
            }
        }

        $success = $this->productModel->delete((int)$productId);

        $this->json([
            'success' => $success,
            'message' => $success ? 'Product deleted successfully' : 'Failed to delete product'
        ]);
    }
}