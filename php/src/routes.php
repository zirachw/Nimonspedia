<?php

// public
$router->get('/', 'ProductController', 'index');
$router->get('/products', 'ProductController', 'index');
$router->get('/products/[id]', 'ProductController', 'detail');
$router->get('/stores/[id]', 'StoreController', 'detail');
$router->get('/api/products', 'ProductController', 'index');
$router->get('/api/stores/[id]/products', 'StoreController', 'products');
$router->get('/api/categories', 'ProductManagementController', 'getCategories');

$router->get('/login', 'LoginController', 'index');
$router->get('/register', 'RegisterController', 'index');
$router->post('/api/login', 'LoginController', 'login');
$router->post('/api/register', 'RegisterController', 'register');
$router->post('/api/logout', 'LoginController', 'logout');

// buyer
$router->addMiddleware('/cart', 'BUYER');
$router->get('/cart', 'CartController', 'index');

$router->addMiddleware('/checkout', 'BUYER');
$router->get('/checkout', 'OrderController', 'checkout');

$router->addMiddleware('/orders', 'BUYER');
$router->get('/orders', 'OrderController', 'index');
$router->get('/orders/[id]', 'OrderController', 'detail');

$router->addMiddleware('/profile', 'BUYER');
$router->get('/profile', 'ProfileController', 'index');

$router->addMiddleware('/api/cart', 'BUYER');
$router->get('/api/cart', 'CartController', 'index');
$router->post('/api/cart/add', 'CartController', 'add');
$router->post('/api/cart/update/[id]', 'CartController', 'update');
$router->post('/api/cart/remove/[id]', 'CartController', 'remove');
$router->post('/api/cart/process', 'CartController', 'process');

$router->addMiddleware('/api/checkout', 'BUYER');
$router->post('/api/checkout/process', 'OrderController', 'process');

$router->addMiddleware('/api/orders', 'BUYER');
$router->get('/api/orders', 'OrderController', 'index');
$router->post('/api/orders/[id]/confirm', 'OrderController', 'confirmReceived');
$router->post('/api/orders/[id]/cancel', 'OrderController', 'cancel');

$router->addMiddleware('/api/profile', 'BUYER');
$router->post('/api/profile/update', 'ProfileController', 'update');
$router->post('/api/profile/update-address', 'ProfileController', 'updateAddress');
$router->post('/api/profile/update-password', 'ProfileController', 'updatePassword');
$router->post('/api/profile/topup', 'ProfileController', 'topup');

$router->addMiddleware('/review', 'BUYER');
$router->post('/review/create', 'ReviewController', 'create');
$router->get('/api/reviews/product/[id]', 'ReviewController', 'getByProduct');
$router->get('/api/reviews/stats/[id]', 'ReviewController', 'getRatingStats');

$router->addMiddleware('/api/reviews/[id]/seller-response', 'SELLER');
$router->post('/api/reviews/[id]/seller-response', 'ReviewController', 'addSellerResponse');

// seller
$router->addMiddleware('/seller', 'SELLER');
$router->get('/seller/dashboard', 'DashboardController', 'index');
$router->get('/seller/dashboard/export', 'DashboardController', 'export');
$router->get('/seller/profile', 'ProfileController', 'index');
$router->get('/seller/products', 'ProductManagementController', 'index');
$router->get('/seller/products/create', 'ProductManagementController', 'create');
$router->get('/seller/products/[id]/edit', 'ProductManagementController', 'edit');
$router->get('/seller/auctions/create', 'SellerAuctionController', 'create');
$router->get('/seller/orders', 'OrderManagementController', 'index');
$router->get('/seller/orders/[id]', 'OrderManagementController', 'show');

$router->addMiddleware('/api/seller', 'SELLER');
$router->get('/api/seller/products', 'ProductManagementController', 'index');
$router->get('/api/seller/orders', 'OrderManagementController', 'index');
$router->get('/api/seller/categories', 'ProductManagementController', 'getCategories');
$router->post('/api/seller/profile/update', 'ProfileController', 'update');
$router->post('/api/seller/profile/update-password', 'ProfileController', 'updatePassword');
$router->post('/api/seller/profile/update-store', 'ProfileController', 'updateStore');
$router->post('/api/seller/products/create', 'ProductManagementController', 'store');
$router->post('/api/seller/products/[id]/update', 'ProductManagementController', 'update');
$router->post('/api/seller/products/[id]/delete', 'ProductManagementController', 'destroy');
$router->post('/api/seller/orders/[id]/approve', 'OrderManagementController', 'approve');
$router->post('/api/seller/orders/[id]/reject', 'OrderManagementController', 'reject');
$router->post('/api/seller/orders/[id]/ship', 'OrderManagementController', 'ship');
