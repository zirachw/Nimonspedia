<?php

// Public Routes (Product Discovery - no auth required)
$router->get('/', 'ProductController', 'index');
$router->get('/products', 'ProductController', 'index');
$router->get('/products/[id]', 'ProductController', 'detail');
$router->get('/stores/[id]', 'StoreController', 'detail');
$router->get('/stores/[id]/products', 'StoreController', 'products');

// API Routes (JSON responses)
$router->get('/api/products', 'ProductController', 'index');
$router->get('/api/products/[id]', 'ProductController', 'detail');

// Guest Routes (Auth)
$router->get('/login', 'LoginController', 'index');
$router->get('/register', 'RegisterController', 'index');
$router->post('/login', 'LoginController', 'login');
$router->post('/register', 'RegisterController', 'register');
$router->post('/logout', 'LoginController', 'logout');

// Buyer Routes (protected with BUYER role)
$router->addMiddleware('/cart', 'BUYER');
$router->get('/cart', 'CartController', 'index');
$router->post('/cart/add', 'CartController', 'add');
$router->post('/cart/update/[id]', 'CartController', 'update');
$router->post('/cart/remove/[id]', 'CartController', 'remove');
$router->post('/cart/select-items', 'CartController', 'selectItems');
$router->get('/api/cart/count', 'CartController', 'count');
$router->get('/api/cart/productCount', 'CartController', 'productCount');

$router->addMiddleware('/checkout', 'BUYER');
$router->get('/checkout', 'OrderController', 'checkout');
$router->post('/checkout', 'OrderController', 'processCheckout');

$router->addMiddleware('/orders', 'BUYER');
$router->get('/orders', 'OrderController', 'index');
$router->get('/orders/[id]', 'OrderController', 'detail');
$router->post('/orders/[id]/confirm', 'OrderController', 'confirmReceived');
$router->post('/orders/[id]/cancel', 'OrderController', 'cancel');

$router->addMiddleware('/profile', 'BUYER');
$router->get('/profile', 'ProfileController', 'index');
$router->post('/profile/update', 'ProfileController', 'update');
$router->post('/profile/update-password', 'ProfileController', 'updatePassword');
$router->post('/profile/topup', 'ProfileController', 'topup');

// Seller Routes (protected with SELLER role)
$router->addMiddleware('/seller', 'SELLER');
$router->get('/seller/dashboard', 'DashboardController', 'index');

$router->get('/seller/profile', 'ProfileController', 'index');
$router->post('/seller/profile/update', 'ProfileController', 'update');
$router->post('/seller/profile/update-password', 'ProfileController', 'updatePassword');
$router->post('/seller/profile/update-store', 'ProfileController', 'updateStore');

$router->get('/seller/products', 'ProductManagementController', 'index');
$router->get('/seller/products/create', 'ProductManagementController', 'create');
$router->post('/seller/products/create', 'ProductManagementController', 'store');
$router->get('/seller/products/[id]/edit', 'ProductManagementController', 'edit');
$router->post('/seller/products/[id]/update', 'ProductManagementController', 'update');
$router->post('/seller/products/[id]/delete', 'ProductManagementController', 'destroy');

// Category API Routes
$router->get('/seller/api/categories', 'ProductManagementController', 'getCategories');
$router->post('/seller/api/categories/create', 'ProductManagementController', 'createCategory');

$router->get('/seller/orders', 'OrderManagementController', 'index');
$router->get('/seller/orders/[id]', 'OrderManagementController', 'show');
$router->post('/seller/orders/[id]/approve', 'OrderManagementController', 'approve');
$router->post('/seller/orders/[id]/reject', 'OrderManagementController', 'reject');
$router->post('/seller/orders/[id]/ship', 'OrderManagementController', 'ship');
