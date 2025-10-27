<?php

session_start();

require_once __DIR__ . '/../app/utils/sanitize.php';
require_once __DIR__ . '/../app/utils/image.php';

spl_autoload_register(function ($class) {
    $paths = [
        __DIR__ . '/../app/core/' . $class . '.php',
        __DIR__ . '/../app/controllers/' . $class . '.php',
        __DIR__ . '/../app/controllers/guest/' . $class . '.php',
        __DIR__ . '/../app/controllers/buyer/' . $class . '.php',
        __DIR__ . '/../app/controllers/seller/' . $class . '.php',
        __DIR__ . '/../app/models/' . $class . '.php',
        __DIR__ . '/../app/utils/' . $class . '.php',
    ];

    foreach ($paths as $path) {
        if (file_exists($path)) {
            require_once $path;
            return;
        }
    }
});

$router = new Router();
require_once __DIR__ . '/../routes.php';
$router->dispatch();
