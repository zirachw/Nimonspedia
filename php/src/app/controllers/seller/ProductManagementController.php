<?php

require_once __DIR__ . '/../../utils/image.php';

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

    public function index(): void
    {
        $store = $this->getSellerStore();

        if (!$store) {
            $this->redirect('/seller/dashboard');
            return;
        }

        $search = $_GET['search'] ?? '';
        $categoryIds = $_GET['category'] ?? [];
        $sortBy = $_GET['sort'] ?? 'created_at';
        $sortOrder = $_GET['order'] ?? 'desc';
        $includeDeleted = isset($_GET['include_deleted']) ? filter_var($_GET['include_deleted'], FILTER_VALIDATE_BOOLEAN) : true;

        if (!is_array($categoryIds)) {
            $categoryIds = $categoryIds ? [$categoryIds] : [];
        }

        $categoryIds = array_filter(array_map('intval', $categoryIds));

        $validSortFields = ['product_name', 'price', 'stock', 'created_at'];
        $validSortOrders = ['asc', 'desc'];
        
        if (!in_array($sortBy, $validSortFields)) {
            $sortBy = 'created_at';
        }
        if (!in_array($sortOrder, $validSortOrders)) {
            $sortOrder = 'desc';
        }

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

        $categories = $this->categoryModel->getAll();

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

        $imagePath = null;
        if (isset($_FILES['image']) && $_FILES['image']['error'] === UPLOAD_ERR_OK) {
            try {
                if ($oldImage = $product['image_path'] ?? null) {
                    deleteImage($oldImage);
                }
                $imagePath = uploadImage($_FILES['image'], 'products', 'product_');
            } catch (Exception $e) {
                $this->json(['success' => false, 'message' => $e->getMessage()], 400);
                return;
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

        $productId = $this->productModel->insert($productData);

        $categoryIds = [];

        if (!empty($_POST['category_ids']) && is_array($_POST['category_ids'])) {
            $categoryIds = array_map('intval', $_POST['category_ids']);
        }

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

        // Check if product is in active auction
        if ($this->productModel->isInActiveAuction((int)$productId)) {
            $_SESSION['error'] = 'Cannot edit product that is currently in an active auction';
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

        // Check if product is in active auction
        if ($this->productModel->isInActiveAuction((int)$productId)) {
            $this->json(['success' => false, 'message' => 'Cannot update product that is currently in an active auction'], 403);
            return;
        }

        $name = trim($_POST['name'] ?? '');
        $description = trim($_POST['description'] ?? '');
        $price = floatval($_POST['price'] ?? 0);
        $stock = intval($_POST['stock'] ?? 0);

        $updateData = [
            'name' => $name,
            'description' => $description,
            'price' => $price,
            'stock' => $stock
        ];

        if (isset($_FILES['image']) && $_FILES['image']['error'] === UPLOAD_ERR_OK) {
            try {
                if ($oldImage = $product['image_path'] ?? null) {
                    deleteImage($oldImage);
                }
                $updateData['image_path'] = uploadImage($_FILES['image'], 'products', 'product_');
            } catch (Exception $e) {
                $this->json(['success' => false, 'message' => $e->getMessage()], 400);
                return;
            }
        }

        $success = $this->productModel->updateProduct((int)$productId, $updateData);

        $categoryIds = [];

        if (!empty($_POST['category_ids']) && is_array($_POST['category_ids'])) {
            $categoryIds = array_map('intval', $_POST['category_ids']);
        }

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

        // Check if product is in active auction
        if ($this->productModel->isInActiveAuction((int)$productId)) {
            $this->json(['success' => false, 'message' => 'Cannot delete product that is currently in an active auction'], 403);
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
