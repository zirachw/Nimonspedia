FROM php:8.3-fpm

RUN pecl install redis && docker-php-ext-enable redis

RUN apt-get update && apt-get install -y \
    libpq-dev libpng-dev libjpeg-dev \
    libfreetype6-dev libzip-dev \
    && rm -rf /var/lib/apt/lists/*

RUN docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install pdo pdo_pgsql gd zip

WORKDIR /var/www/html

RUN mkdir -p /var/www/html/public/uploads/products \
             /var/www/html/public/uploads/stores \
    && chown -R www-data:www-data /var/www/html \
    && chmod -R 755 /var/www/html

USER www-data

EXPOSE 9000