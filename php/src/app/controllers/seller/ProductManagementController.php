<?php

class ProductManagementController extends Controller
{
    private Product $productModel;
    private Store $storeModel;
    private Category $categoryModel;

    public function __construct()
    {
        $this->productModel = new Product();
        $this->storeModel = new Store();
        $this->categoryModel = new Category();
    }

    private function getSellerStore(): ?array
    {
        $userId = $_SESSION['user_id'] ?? null;
        if (!$userId) {
            return null;
        }
        return $this->storeModel->findByUserId($userId);
    }

    private function validateProductData(string $name, float $price, int $stock, string $description): array
    {
        $errors = [];

        if (empty($name)) {
            $errors[] = 'Product name is required';
        }

        if ($price < 1000) {
            $errors[] = 'Price must be at least Rp 1,000';
        }

        if ($stock < 0) {
            $errors[] = 'Stock cannot be negative';
        }

        if (!is_numeric($price)) {
            $errors[] = 'Price must be a valid number';
        }

        if (!is_numeric($stock)) {
            $errors[] = 'Stock must be a valid number';
        }

        if (!empty($description)) {
            $textDescription = strip_tags($description);
            if (strlen($textDescription) > 1000) {
                $errors[] = 'Description must not exceed 1000 characters';
            }
        }

        return $errors;
    }

    private function validateAndUploadImage(array $file, ?string $oldImagePath = null): array
    {
        $errors = [];

        if ($file['error'] !== UPLOAD_ERR_OK) {
            return ['errors' => [], 'imagePath' => null];
        }

        $maxSize = 2 * 1024 * 1024;
        if ($file['size'] > $maxSize) {
            $errors[] = 'Image size must not exceed 2 MB';
        }

        $allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
        $finfo = finfo_open(FILEINFO_MIME_TYPE);
        $mimeType = finfo_file($finfo, $file['tmp_name']);
        finfo_close($finfo);

        if (!in_array($mimeType, $allowedTypes)) {
            $errors[] = 'Only JPG, JPEG, PNG, and WEBP images are allowed';
        }

        $extension = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
        $allowedExtensions = ['jpg', 'jpeg', 'png', 'webp'];
        if (!in_array($extension, $allowedExtensions)) {
            $errors[] = 'Only JPG, JPEG, PNG, and WEBP file extensions are allowed';
        }

        if (!empty($errors)) {
            return ['errors' => $errors, 'imagePath' => null];
        }

        $uploadDir = __DIR__ . '/../../../public/uploads/products/';
        if (!file_exists($uploadDir)) {
            mkdir($uploadDir, 0777, true);
        }

        $filename = uniqid('product_') . '.' . $extension;
        $targetPath = $uploadDir . $filename;

        if (move_uploaded_file($file['tmp_name'], $targetPath)) {
            if ($oldImagePath) {
                $oldImageFullPath = __DIR__ . '/../../../public' . $oldImagePath;
                if (file_exists($oldImageFullPath)) {
                    unlink($oldImageFullPath);
                }
            }
            return ['errors' => [], 'imagePath' => '/uploads/products/' . $filename];
        } else {
            return ['errors' => ['Failed to upload image'], 'imagePath' => null];
        }
    }

    public function index(): void
    {
        $store = $this->getSellerStore();

        if (!$store) {
            $this->redirect('/seller/dashboard');
            return;
        }

        // Get filter parameters
        $search = $_GET['search'] ?? '';
        $categoryIds = $_GET['category'] ?? [];
        $sortBy = $_GET['sort'] ?? 'created_at';
        $sortOrder = $_GET['order'] ?? 'desc';
        $includeDeleted = isset($_GET['include_deleted']) ? filter_var($_GET['include_deleted'], FILTER_VALIDATE_BOOLEAN) : true;

        // Ensure categoryIds is an array
        if (!is_array($categoryIds)) {
            $categoryIds = $categoryIds ? [$categoryIds] : [];
        }

        // Convert to integers and filter out invalid values
        $categoryIds = array_filter(array_map('intval', $categoryIds));

        // Validate sort parameters
        $validSortFields = ['product_name', 'price', 'stock', 'created_at'];
        $validSortOrders = ['asc', 'desc'];
        
        if (!in_array($sortBy, $validSortFields)) {
            $sortBy = 'created_at';
        }
        if (!in_array($sortOrder, $validSortOrders)) {
            $sortOrder = 'desc';
        }

        // Build filters
        $filters = [
            'store_id' => $store['id'],
            'include_deleted' => $includeDeleted
        ];

        if (!empty($search)) {
            $filters['search'] = $search;
        }

        if (!empty($categoryIds)) {
            $filters['category_ids'] = $categoryIds;
        }

        $filters['sort_by'] = $sortBy;
        $filters['sort_order'] = $sortOrder;

        $products = $this->productModel->findByStoreWithFilters($filters);

        // Get all categories for dropdown
        $categories = $this->categoryModel->getAll();

        // Handle AJAX request (check both header and query param)
        if ($this->isAjax() || isset($_GET['ajax'])) {
            $this->json([
                'success' => true,
                'products' => $products
            ]);
            return;
        }

        $this->view('seller/products/index', [
            'products' => $products,
            'store' => $store,
            'categories' => $categories,
            'search' => $search,
            'categoryIds' => $categoryIds,
            'sortBy' => $sortBy,
            'sortOrder' => $sortOrder,
            'includeDeleted' => $includeDeleted,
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

        $categories = $this->categoryModel->getAll();

        $this->view('seller/products/create', [
            'store' => $store,
            'categories' => $categories,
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

        $errors = $this->validateProductData($name, $price, $stock, $description);

        $imagePath = null;
        if (isset($_FILES['image'])) {
            $uploadResult = $this->validateAndUploadImage($_FILES['image']);
            $errors = array_merge($errors, $uploadResult['errors']);
            $imagePath = $uploadResult['imagePath'];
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

        $productData = [
            'store_id' => $store['id'],
            'name' => $name,
            'description' => $description,
            'price' => $price,
            'stock' => $stock,
            'image_path' => $imagePath
        ];

        $productId = $this->productModel->insert($productData);

        // Handle multiple categories
        $categoryIds = [];
        
        // Get category IDs from form (array of IDs)
        if (!empty($_POST['category_ids']) && is_array($_POST['category_ids'])) {
            $categoryIds = array_map('intval', $_POST['category_ids']);
        }

        // Attach categories to product
        if (!empty($categoryIds)) {
            $this->categoryModel->syncProductCategories($productId, $categoryIds);
        }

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

    public function edit(?string $id = null): void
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

        $categories = $this->categoryModel->getAll();
        $productCategories = $this->categoryModel->getCategoriesForProduct((int)$productId);

        $this->view('seller/products/edit', [
            'product' => $product,
            'store' => $store,
            'categories' => $categories,
            'productCategories' => $productCategories,
            'user' => $_SESSION
        ]);
    }

    public function update(?string $id = null): void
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

        $errors = $this->validateProductData($name, $price, $stock, $description);

        $updateData = [
            'name' => $name,
            'description' => $description,
            'price' => $price,
            'stock' => $stock
        ];

        if (isset($_FILES['image'])) {
            $uploadResult = $this->validateAndUploadImage($_FILES['image'], $product['image_path'] ?? null);
            $errors = array_merge($errors, $uploadResult['errors']);
            if ($uploadResult['imagePath']) {
                $updateData['image_path'] = $uploadResult['imagePath'];
            }
        }

        if (!empty($errors)) {
            $this->json(['success' => false, 'errors' => $errors], 400);
            return;
        }

        $success = $this->productModel->updateProduct((int)$productId, $updateData);

        // Handle multiple categories
        $categoryIds = [];
        
        // Get category IDs from form (array of IDs)
        if (!empty($_POST['category_ids']) && is_array($_POST['category_ids'])) {
            $categoryIds = array_map('intval', $_POST['category_ids']);
        }

        // Update categories
        $this->categoryModel->syncProductCategories((int)$productId, $categoryIds);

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

    public function destroy(?string $id = null): void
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

        $success = $this->productModel->delete((int)$productId);

        $this->json([
            'success' => $success,
            'message' => $success ? 'Product deleted successfully' : 'Failed to delete product'
        ]);
    }

    public function getCategories(): void
    {
        $categories = $this->categoryModel->getAll();
        $this->json([
            'success' => true,
            'categories' => $categories
        ]);
    }
}
