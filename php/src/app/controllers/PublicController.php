<?php

class PublicController extends Controller
{
    public function notFound(): void
    {
        http_response_code(404);
        $this->view('errors/404');
    }

    public function serverError(): void
    {
        http_response_code(500);
        $this->view('errors/500');
    }
}
