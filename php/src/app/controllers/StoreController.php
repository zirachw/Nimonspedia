<?php

class StoreController extends Controller
{
    private Store $storeModel;
    private Product $productModel;
    private Category $categoryModel;

    public function __construct()
    {
        $this->storeModel = new Store();
        $this->productModel = new Product();
        $this->categoryModel = new Category();
    }

    public function detail($id): void
    {
        $store = $this->storeModel->find($id);

        if (!$store) {
            http_response_code(404);
            $this->view('errors/404');
            return;
        }

        $search = $_GET['search'] ?? '';
        $categoryIds = $_GET['category'] ?? [];
        if (!is_array($categoryIds)) {
            $categoryIds = $categoryIds ? [$categoryIds] : [];
        }
        $categoryIds = array_map('intval', array_filter($categoryIds));

        $minPrice = isset($_GET['min_price']) ? (int)$_GET['min_price'] : null;
        $maxPrice = isset($_GET['max_price']) ? (int)$_GET['max_price'] : null;
        $page = isset($_GET['page']) ? (int)$_GET['page'] : 1;
        $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : (int)($_ENV['PAGINATION'] ?? 15);

        $search = sanitizeInput($search);
        $pagination = validatePagination($page, $limit);
        $priceRange = validatePriceRange($minPrice, $maxPrice);

        $filters = [
            'store_id' => $id,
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

        if (isset($_GET['ajax']) && $_GET['ajax'] === '1') {
            $this->json([
                'products' => $products,
                'pagination' => [
                    'page' => $pagination['page'],
                    'limit' => $pagination['limit'],
                    'total' => $total,
                    'totalPages' => $totalPages
                ]
            ]);
        }

        $categories = $this->categoryModel->getAll();

        $this->view('store-detail', [
            'store' => $store,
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

    public function products($id): void
    {
        $store = $this->storeModel->find($id);

        if (!$store) {
            http_response_code(404);
            $this->json(['error' => 'Store not found']);
            return;
        }

        $search = $_GET['search'] ?? '';
        $categoryIds = $_GET['category'] ?? [];
        if (!is_array($categoryIds)) {
            $categoryIds = $categoryIds ? [$categoryIds] : [];
        }
        $categoryIds = array_map('intval', array_filter($categoryIds));

        $minPrice = isset($_GET['min_price']) ? (int)$_GET['min_price'] : null;
        $maxPrice = isset($_GET['max_price']) ? (int)$_GET['max_price'] : null;
        $page = isset($_GET['page']) ? (int)$_GET['page'] : 1;
        $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : (int)($_ENV['PAGINATION'] ?? 15);

        $search = sanitizeInput($search);
        $pagination = validatePagination($page, $limit);
        $priceRange = validatePriceRange($minPrice, $maxPrice);

        $filters = [
            'store_id' => $id,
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

        $this->json([
            'products' => $products,
            'pagination' => [
                'page' => $pagination['page'],
                'limit' => $pagination['limit'],
                'total' => $total,
                'totalPages' => $totalPages
            ]
        ]);
    }
}
