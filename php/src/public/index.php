<?php

// Configure Redis from environment
$redisHost = getenv('REDIS_HOST') ?: 'localhost';
$redisPort = getenv('REDIS_PORT') ?: '6379';
ini_set('session.save_handler', 'redis');
ini_set('session.save_path', "tcp://{$redisHost}:{$redisPort}");
ini_set('session.name', 'nimonspedia_session');
ini_set('session.gc_maxlifetime', '86400');
ini_set('session.cookie_lifetime', '86400');

session_start();

require_once __DIR__ . '/../app/utils/sanitize.php';
require_once __DIR__ . '/../app/utils/image.php';
require_once __DIR__ . '/../app/utils/PushNotificationClient.php';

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
