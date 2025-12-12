-- Seed Feature Flags (Explicitly set for non-admins and global defaults)
INSERT INTO user_feature_access (user_id, feature_name, is_enabled, reason) VALUES
-- Global Defaults (user_id = NULL)
(NULL, 'checkout_enabled', true, ''),
(NULL, 'chat_enabled', true, ''),
(NULL, 'auction_enabled', true, '');

-- Seed Categories
INSERT INTO categories (name) VALUES
('Electronics'),
('Fashion'),
('Books'),
('Home & Living'),
('Sports & Outdoors');

-- Seed Users (password: <user>@ITB1920)
INSERT INTO users (email, password, full_name, address, role, balance) VALUES
('salman@wbd.com', '$2y$10$hJafe7PQAuz.v9gICtwOt.utP23vQYch0l3pkWoxCfyUfDWc6UYlS', 'salman', 'Jl. Asia Afrika No. 5, Bandung', 'SELLER', 0),
('razi@wbd.com', '$2y$10$nC.5fr2WzC8hmwf4K3QvvOU.YCbsfeH8toyz2MXXPGNeIeJ7H4ppe', 'razi', 'Jl. Sekeloa Tengah, Bandung', 'SELLER', 0),
('aram@wbd.com', '$2y$10$XPVgacZDj7PZwEK6pYrb6.Pfyy4PPYlrenBdeepXO520YHOmnRUSa', 'aram', 'Jl. Thamrin No. 15, Jakarta', 'BUYER', 100000000),
('bigmo@wbd.com', '$2y$12$45x6pcfpVloBd.17ss4kJu1tkuGI3gdEGgK6y.PzeoAYGMYyrpy4C', 'bigmo', 'Jl. Merdeka No. 10, Jakarta', 'BUYER', 50000000);

-- Seed Stores
INSERT INTO stores (user_id, name, description, logo, balance) VALUES
(1, 'TechMart', '<p>Your one-stop shop for all electronic needs. We sell laptops, smartphones, and accessories.</p>', '/uploads/logos/store_69074bc942c30_1762085833.jpg', 10000000),
(2, 'StyleHub', '<p>Premium fashion store offering trendy <b>clothing and accessories</b> for men and women.</p>', '/uploads/logos/store_69034838acd3b_1761822776.jpg', 5000000);

-- Seed Products
INSERT INTO products (store_id, name, description, price, stock, image_path) VALUES
-- TechMart Products (Electronics)
(1, 'Macbook Pro 14" M3', '<p>Latest Apple MacBook Pro with M3 chip, 16GB RAM, 512GB SSD. Perfect for professionals.</p>', 25000000, 15, '/uploads/products/1.jpg'),
(1, 'ASUS ROG Strix G15', '<p>Gaming laptop with RTX 4060, AMD Ryzen 9, 16GB RAM. Dominate your games!</p>', 18000000, 10, '/uploads/products/2.jpg'),
(1, 'Lenovo ThinkPad X1', '<p>Business ultrabook with Intel i7, 16GB RAM, lightweight and durable.</p>', 20000000, 8, '/uploads/products/3.jpg'),
(1, 'iPhone 15 Pro Max', '<p>Apple flagship smartphone with A17 Pro chip, 256GB storage, titanium design.</p>', 22000000, 20, '/uploads/products/4.jpg'),
(1, 'Samsung Galaxy S24 Ultra', '<p>Android flagship with S Pen, 200MP camera, 12GB RAM, 512GB storage.</p>', 19000000, 12, '/uploads/products/5.jpg'),
(1, 'Dell XPS 13', '<p>Compact ultrabook with InfinityEdge display, Intel i5, 8GB RAM.</p>', 15000000, 5, '/uploads/products/6.jpg'),
(1, 'Acer Swift 3', '<p>Affordable laptop for students and professionals, Intel i5, 8GB RAM.</p>', 8000000, 0, '/uploads/products/7.jpg'),
(1, 'Sony WH-1000XM5', '<p>Premium noise-cancelling headphones with 30-hour battery life.</p>', 5000000, 25, '/uploads/products/8.jpg'),

-- StyleHub Products (Fashion)
(2, 'Premium Cotton T-Shirt', '<p>Comfortable cotton t-shirt available in multiple colors. Perfect for casual wear.</p>', 150000, 50, '/uploads/products/9.jpg'),
(2, 'Denim Jacket', '<p>Classic denim jacket with modern fit. <b>A wardrobe</b> essential.</p>', 450000, 20, '/uploads/products/10.jpg'),
(2, 'Leather Sneakers', '<p>Genuine leather sneakers for men and women. Stylish and comfortable.</p>', 800000, 15, '/uploads/products/11.jpg'),
(2, 'Backpack Canvas', '<p>Durable canvas backpack for daily commute or travel.</p>', 350000, 30, '/uploads/products/12.jpg');

-- Link Products to Categories
INSERT INTO category_items (product_id, category_id) VALUES
-- Electronics products
(1, 1),                    -- Macbook Pro: Electronics
(2, 1), (2, 5),            -- ASUS ROG: Electronics, Sports & Outdoors (gaming)
(3, 1),                    -- ThinkPad: Electronics
(4, 1), (4, 2),            -- iPhone: Electronics, Fashion (accessory)
(5, 1), (5, 2),            -- Galaxy: Electronics, Fashion (accessory)
(6, 1),                    -- Dell XPS: Electronics
(7, 1), (7, 3),            -- Acer Swift: Electronics, Books (student)
(8, 1), (8, 2),            -- Sony Headphones: Electronics, Fashion (accessory)

-- Fashion products
(9, 2),                    -- T-Shirt: Fashion
(10, 2), (10, 5),          -- Denim Jacket: Fashion, Sports & Outdoors
(11, 2), (11, 5),          -- Leather Sneakers: Fashion, Sports & Outdoors
(12, 2), (12, 3), (12, 5); -- Backpack: Fashion, Books (student), Sports & Outdoors

-- Seed Product Synonyms for Advanced Search
INSERT INTO product_synonyms (category_id, keyword, synonyms) VALUES
(1, 'laptop', 'notebook,macbook,thinkpad,chromebook,ultrabook,asus,lenovo,acer,dell,hp,komputer'),
(1, 'macbook', 'laptop,apple laptop,mac,macbook pro,macbook air,notebook'),
(1, 'asus', 'laptop,notebook,rog,zenbook,vivobook,tuf,gaming laptop'),
(1, 'lenovo', 'laptop,notebook,thinkpad,ideapad,yoga'),
(1, 'dell', 'laptop,notebook,xps,inspiron,alienware'),
(1, 'acer', 'laptop,notebook,swift,aspire,predator'),
(1, 'smartphone', 'handphone,hp,phone,iphone,android,galaxy,xiaomi,oppo,vivo,samsung'),
(1, 'iphone', 'smartphone,apple phone,ios,apple,handphone'),
(1, 'samsung', 'smartphone,galaxy,android,handphone,hp'),
(1, 'headphone', 'headset,earphone,audio,sony,bose,jbl'),
(2, 'shirt', 't-shirt,tshirt,kaos,baju,pakaian,clothing'),
(2, 'jacket', 'jaket,coat,outerwear,denim,jeans'),
(2, 'shoes', 'sepatu,sneakers,footwear,boots'),
(2, 'bag', 'tas,backpack,ransel,sling bag');

-- Seed Admin
INSERT INTO users (email, password, full_name, address, role, balance) VALUES
('atmint@wbd.com', '$2a$12$LFLm2Z.23P.T7IYuVEbPDe4ziqarYqUC7F9U2I0vumJxPwe74X2qW', 'atmint', '', 'ADMIN', 0);

-- Seed additional buyers for reviews (password: buyer@ITB1920)
INSERT INTO users (email, password, full_name, address, role, balance) VALUES
('buyer1@wbd.com', '$2y$10$9jXW8h1nT.L/Cm6qVvT8Ee6XhNhGxJ8P4L.Qf0Z5wY6vZ7X8Y9Z0a', 'John Doe', 'Jl. Sudirman No. 1, Jakarta', 'BUYER', 10000000),
('buyer2@wbd.com', '$2y$10$9jXW8h1nT.L/Cm6qVvT8Ee6XhNhGxJ8P4L.Qf0Z5wY6vZ7X8Y9Z0a', 'Jane Smith', 'Jl. Gatot Subroto No. 2, Bandung', 'BUYER', 10000000),
('buyer3@wbd.com', '$2y$10$9jXW8h1nT.L/Cm6qVvT8Ee6XhNhGxJ8P4L.Qf0Z5wY6vZ7X8Y9Z0a', 'Bob Wilson', 'Jl. Thamrin No. 3, Jakarta', 'BUYER', 10000000),
('buyer4@wbd.com', '$2y$10$9jXW8h1nT.L/Cm6qVvT8Ee6XhNhGxJ8P4L.Qf0Z5wY6vZ7X8Y9Z0a', 'Alice Johnson', 'Jl. Asia Afrika No. 4, Bandung', 'BUYER', 10000000),
('buyer5@wbd.com', '$2y$10$9jXW8h1nT.L/Cm6qVvT8Ee6XhNhGxJ8P4L.Qf0Z5wY6vZ7X8Y9Z0a', 'Charlie Brown', 'Jl. Merdeka No. 5, Jakarta', 'BUYER', 10000000),
('buyer6@wbd.com', '$2y$10$9jXW8h1nT.L/Cm6qVvT8Ee6XhNhGxJ8P4L.Qf0Z5wY6vZ7X8Y9Z0a', 'Diana Prince', 'Jl. Sudirman No. 6, Surabaya', 'BUYER', 10000000),
('buyer7@wbd.com', '$2y$10$9jXW8h1nT.L/Cm6qVvT8Ee6XhNhGxJ8P4L.Qf0Z5wY6vZ7X8Y9Z0a', 'Edward Norton', 'Jl. Malioboro No. 7, Yogyakarta', 'BUYER', 10000000),
('buyer8@wbd.com', '$2y$10$9jXW8h1nT.L/Cm6qVvT8Ee6XhNhGxJ8P4L.Qf0Z5wY6vZ7X8Y9Z0a', 'Fiona Green', 'Jl. Diponegoro No. 8, Semarang', 'BUYER', 10000000),
('buyer9@wbd.com', '$2y$10$9jXW8h1nT.L/Cm6qVvT8Ee6XhNhGxJ8P4L.Qf0Z5wY6vZ7X8Y9Z0a', 'George Martin', 'Jl. Pemuda No. 9, Surabaya', 'BUYER', 10000000),
('buyer10@wbd.com', '$2y$10$9jXW8h1nT.L/Cm6qVvT8Ee6XhNhGxJ8P4L.Qf0Z5wY6vZ7X8Y9Z0a', 'Hannah Lee', 'Jl. Asia Afrika No. 10, Bandung', 'BUYER', 10000000),
('buyer11@wbd.com', '$2y$10$9jXW8h1nT.L/Cm6qVvT8Ee6XhNhGxJ8P4L.Qf0Z5wY6vZ7X8Y9Z0a', 'Ian McKellen', 'Jl. Thamrin No. 11, Jakarta', 'BUYER', 10000000),
('buyer12@wbd.com', '$2y$10$9jXW8h1nT.L/Cm6qVvT8Ee6XhNhGxJ8P4L.Qf0Z5wY6vZ7X8Y9Z0a', 'Julia Roberts', 'Jl. Sudirman No. 12, Jakarta', 'BUYER', 10000000),
('buyer13@wbd.com', '$2y$10$9jXW8h1nT.L/Cm6qVvT8Ee6XhNhGxJ8P4L.Qf0Z5wY6vZ7X8Y9Z0a', 'Kevin Hart', 'Jl. Malang No. 13, Surabaya', 'BUYER', 10000000),
('buyer14@wbd.com', '$2y$10$9jXW8h1nT.L/Cm6qVvT8Ee6XhNhGxJ8P4L.Qf0Z5wY6vZ7X8Y9Z0a', 'Laura Palmer', 'Jl. Veteran No. 14, Semarang', 'BUYER', 10000000),
('buyer15@wbd.com', '$2y$10$9jXW8h1nT.L/Cm6qVvT8Ee6XhNhGxJ8P4L.Qf0Z5wY6vZ7X8Y9Z0a', 'Michael Scott', 'Jl. Diponegoro No. 15, Bandung', 'BUYER', 10000000),
('buyer16@wbd.com', '$2y$10$9jXW8h1nT.L/Cm6qVvT8Ee6XhNhGxJ8P4L.Qf0Z5wY6vZ7X8Y9Z0a', 'Nancy Drew', 'Jl. Ahmad Yani No. 16, Yogyakarta', 'BUYER', 10000000),
('buyer17@wbd.com', '$2y$10$9jXW8h1nT.L/Cm6qVvT8Ee6XhNhGxJ8P4L.Qf0Z5wY6vZ7X8Y9Z0a', 'Oscar Wilde', 'Jl. Gajah Mada No. 17, Jakarta', 'BUYER', 10000000),
('buyer18@wbd.com', '$2y$10$9jXW8h1nT.L/Cm6qVvT8Ee6XhNhGxJ8P4L.Qf0Z5wY6vZ7X8Y9Z0a', 'Patricia Hill', 'Jl. Hayam Wuruk No. 18, Surabaya', 'BUYER', 10000000);

-- Seed Orders for reviews (received status so they can be reviewed)
INSERT INTO orders (user_id, store_id, total_amount, status, confirmed_at, received_at) VALUES
(3, 1, 25000000, 'received', NOW() - INTERVAL '10 days', NOW() - INTERVAL '5 days'),
(4, 1, 25000000, 'received', NOW() - INTERVAL '9 days', NOW() - INTERVAL '4 days'),
(6, 1, 25000000, 'received', NOW() - INTERVAL '8 days', NOW() - INTERVAL '3 days'),
(7, 1, 25000000, 'received', NOW() - INTERVAL '7 days', NOW() - INTERVAL '2 days'),
(8, 1, 25000000, 'received', NOW() - INTERVAL '6 days', NOW() - INTERVAL '1 day'),
(9, 1, 25000000, 'received', NOW() - INTERVAL '5 days', NOW()),
(10, 1, 25000000, 'received', NOW() - INTERVAL '4 days', NOW()),
(11, 1, 25000000, 'received', NOW() - INTERVAL '3 days', NOW()),
(12, 1, 25000000, 'received', NOW() - INTERVAL '2 days', NOW()),
(13, 1, 25000000, 'received', NOW() - INTERVAL '1 day', NOW()),
(14, 1, 25000000, 'received', NOW() - INTERVAL '12 hours', NOW()),
(15, 1, 25000000, 'received', NOW() - INTERVAL '10 hours', NOW()),
(16, 1, 25000000, 'received', NOW() - INTERVAL '8 hours', NOW()),
(17, 1, 25000000, 'received', NOW() - INTERVAL '6 hours', NOW()),
(18, 1, 25000000, 'received', NOW() - INTERVAL '4 hours', NOW()),
(19, 1, 25000000, 'received', NOW() - INTERVAL '2 hours', NOW()),
(20, 1, 25000000, 'received', NOW() - INTERVAL '1 hour', NOW()),
(21, 1, 25000000, 'received', NOW() - INTERVAL '30 minutes', NOW()),
(22, 1, 25000000, 'received', NOW() - INTERVAL '15 minutes', NOW()),
(23, 1, 25000000, 'received', NOW() - INTERVAL '5 minutes', NOW());

-- Seed Order Items (all for Macbook Pro 14" M3 - product_id = 1)
INSERT INTO order_items (order_id, product_id, quantity, price, subtotal) VALUES
(1, 1, 1, 25000000, 25000000),
(2, 1, 1, 25000000, 25000000),
(3, 1, 1, 25000000, 25000000),
(4, 1, 1, 25000000, 25000000),
(5, 1, 1, 25000000, 25000000),
(6, 1, 1, 25000000, 25000000),
(7, 1, 1, 25000000, 25000000),
(8, 1, 1, 25000000, 25000000),
(9, 1, 1, 25000000, 25000000),
(10, 1, 1, 25000000, 25000000),
(11, 1, 1, 25000000, 25000000),
(12, 1, 1, 25000000, 25000000),
(13, 1, 1, 25000000, 25000000),
(14, 1, 1, 25000000, 25000000),
(15, 1, 1, 25000000, 25000000),
(16, 1, 1, 25000000, 25000000),
(17, 1, 1, 25000000, 25000000),
(18, 1, 1, 25000000, 25000000),
(19, 1, 1, 25000000, 25000000),
(20, 1, 1, 25000000, 25000000);

-- Seed 20 Reviews for Macbook Pro 14" M3 (product_id = 1)
INSERT INTO product_reviews (product_id, user_id, order_id, rating, comment, created_at) VALUES
(1, 3, 1, 5, 'Excellent laptop! The M3 chip is incredibly fast. Perfect for my video editing work.', NOW() - INTERVAL '5 days'),
(1, 4, 2, 5, 'Best purchase ever! Battery life is amazing, easily lasts 12+ hours.', NOW() - INTERVAL '4 days'),
(1, 6, 3, 4, 'Great build quality and performance. Only wish it had more ports.', NOW() - INTERVAL '3 days'),
(1, 7, 4, 5, 'Super fast and responsive. The display is gorgeous, colors are vibrant.', NOW() - INTERVAL '2 days'),
(1, 8, 5, 5, 'Worth every penny! Handles multitasking like a breeze.', NOW() - INTERVAL '1 day'),
(1, 9, 6, 4, 'Very satisfied with the performance. A bit pricey but worth it.', NOW()),
(1, 10, 7, 5, 'Amazing laptop for coding and development. Compiles code super fast!', NOW()),
(1, 11, 8, 5, 'The keyboard is comfortable and the trackpad is the best I have used.', NOW()),
(1, 12, 9, 3, 'Good laptop but had some issues with software compatibility initially.', NOW()),
(1, 13, 10, 5, 'Lightweight and portable. Perfect for working on the go.', NOW()),
(1, 14, 11, 4, 'Solid performance for professional work. Highly recommended.', NOW()),
(1, 15, 12, 5, 'The speakers are impressive! Great for music and video calls.', NOW()),
(1, 16, 13, 5, 'Blazing fast startup and app launches. No lag whatsoever.', NOW()),
(1, 17, 14, 4, 'Excellent for photo editing with Adobe Lightroom. Colors are accurate.', NOW()),
(1, 18, 15, 5, 'Premium build quality. Feels solid and well-made.', NOW()),
(1, 19, 16, 5, 'The webcam quality is great for video conferences. Very clear.', NOW()),
(1, 20, 17, 4, 'Great machine overall. The only downside is the price tag.', NOW()),
(1, 21, 18, 5, 'Fast, quiet, and cool even under heavy load. Impressive!', NOW()),
(1, 22, 19, 5, 'Best laptop for developers. Xcode runs smoothly without any hiccups.', NOW()),
(1, 23, 20, 5, 'Absolutely love it! The retina display is stunning for watching movies.', NOW());
