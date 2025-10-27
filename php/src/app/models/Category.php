<?php

class Category extends Model
{
    protected string $table = 'categories';

    public function getAll(): array
    {
        return $this->query("SELECT * FROM {$this->table} ORDER BY name ASC");
    }

    public function getById(int $id): ?array
    {
        return $this->find($id);
    }
}
