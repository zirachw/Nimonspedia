<?php

class Router
{
    private $routes = [];
    private $middleware = [];

    public function get(string $path, string $controller, string $method): void
    {
        $this->routes['GET'][$path] = ['controller' => $controller, 'method' => $method];
    }

    public function post(string $path, string $controller, string $method): void
    {
        $this->routes['POST'][$path] = ['controller' => $controller, 'method' => $method];
    }

    public function addMiddleware(string $path, string $role): void
    {
        $this->middleware[] = ['path' => $path, 'role' => $role];
    }

    public function dispatch(): void
    {
        $uri = strtok($_SERVER['REQUEST_URI'], '?');
        $requestMethod = $_SERVER['REQUEST_METHOD'];

        $this->checkMiddleware($uri);

        $route = $this->matchRoute($requestMethod, $uri);

        if ($route) {
            $controllerName = $route['controller'];
            $methodName = $route['method'];
            $params = $route['params'];

            $controller = new $controllerName();
            if (!empty($params)) {
                $controller->$methodName(...array_values($params));
            } else {
                $controller->$methodName();
            }
        } else {
            http_response_code(404);
            $publicController = new PublicController();
            $publicController->notFound();
        }
    }

    private function matchRoute(string $method, string $uri): ?array
    {
        if (isset($this->routes[$method][$uri])) {
            return array_merge($this->routes[$method][$uri], ['params' => []]);
        }

        foreach ($this->routes[$method] as $route => $handler) {
            $pattern = preg_replace('/\[(\w+)\]/', '(?P<$1>[^/]+)', $route);
            $pattern = '#^' . $pattern . '$#';

            if (preg_match($pattern, $uri, $matches)) {
                $params = array_filter($matches, 'is_string', ARRAY_FILTER_USE_KEY);
                return array_merge($handler, ['params' => $params]);
            }
        }

        return null;
    }

    private function checkMiddleware(string $uri): void
    {
        foreach ($this->middleware as $mw) {
            if (str_starts_with($uri, $mw['path'])) {
                Middleware::handle($mw['role']);
                break;
            }
        }
    }
}
