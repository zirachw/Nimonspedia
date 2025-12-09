<?php

class ProductController extends Controller
{
    private Product $productModel;
    private Category $categoryModel;

    public function __construct()
    {
        $this->productModel = new Product();
        $this->categoryModel = new Category();
    }

    public function index(): void
    {
        $search = $_GET['search'] ?? '';
        $categoryIds = $_GET['category'] ?? [];
        if (!is_array($categoryIds)) {
            $categoryIds = $categoryIds ? [$categoryIds] : [];
        }
        $categoryIds = array_map('intval', array_filter($categoryIds));

        $minPrice = isset($_GET['min_price']) ? (int)$_GET['min_price'] : null;
        $maxPrice = isset($_GET['max_price']) ? (int)$_GET['max_price'] : null;
        $page = isset($_GET['page']) ? (int)$_GET['page'] : 1;
        $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : (int)($_ENV['PAGINATION'] ?? 5);

        $search = sanitizeInput($search);
        $pagination = validatePagination($page, $limit);
        $priceRange = validatePriceRange($minPrice, $maxPrice);

        $filters = [
            'category_ids' => $categoryIds,
            'min_price' => $priceRange['min'],
            'max_price' => $priceRange['max']
        ];

        if (!empty($search)) {
            $keywords = $this->productModel->expandSearchWithSynonyms($search);
            $products = $this->productModel->searchWithSynonyms($keywords, $filters, $pagination);
        } else {
            $products = $this->productModel->getAll($filters, $pagination);
        }

        $total = $this->productModel->countTotal(array_merge($filters, ['search' => $search]));
        $totalPages = ceil($total / $pagination['limit']);

        if ($this->isAjax()) {
            $this->json([
                'products' => $products,
                'pagination' => [
                    'page' => $pagination['page'],
                    'limit' => $pagination['limit'],
                    'total' => $total,
                    'totalPages' => $totalPages
                ]
            ]);
            return;
        }

        $categories = $this->categoryModel->getAll();

        $this->view('home', [
            'products' => $products,
            'categories' => $categories,
            'categoryIds' => $categoryIds,
            'search' => $search,
            'minPrice' => $minPrice,
            'maxPrice' => $maxPrice,
            'limit' => $limit,
            'pagination' => [
                'page' => $pagination['page'],
                'limit' => $pagination['limit'],
                'total' => $total,
                'totalPages' => $totalPages
            ]
        ]);
    }

    public function detail($id): void
    {
        $product = $this->productModel->getById($id);

        if (!$product) {
            http_response_code(404);
            $this->view('errors/404');
            return;
        }

        if ($this->isAjax()) {
            $this->json($product);
            return;
        }

        $db = Database::getInstance()->getConnection();
        $stmt = $db->prepare("SELECT id FROM auctions WHERE product_id = ?");
        $stmt->execute([$id]);
        $hasAuction = $stmt->fetch(PDO::FETCH_ASSOC) !== false;

        $this->view('product-detail', [
            'product' => $product,
            'hasAuction' => $hasAuction
        ]);
    }
}
