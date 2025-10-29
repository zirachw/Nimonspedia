-- Seed Categories
INSERT INTO categories (name) VALUES
('Electronics'),
('Fashion'),
('Books'),
('Home & Living'),
('Sports & Outdoors');

-- Seed Users (password: Password123!)
INSERT INTO users (email, password, full_name, address, role, balance) VALUES
('seller1@test.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Tech Store Owner', 'Jl. Asia Afrika No. 5, Bandung', 'SELLER', 0),
('seller2@test.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Fashion House Owner', 'Jl. Thamrin No. 15, Jakarta', 'SELLER', 0),
('buyer1@test.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'John Doe', 'Jl. Ganesha No. 10, Bandung', 'BUYER', 5000000),
('buyer2@test.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Jane Smith', 'Jl. Sudirman No. 20, Jakarta', 'BUYER', 3000000);

-- Seed Stores
INSERT INTO stores (user_id, name, description, logo, balance) VALUES
(1, 'TechMart', '<p>Your one-stop shop for all electronic needs. We sell laptops, smartphones, and accessories.</p>', '/uploads/logos/store_68fe10312f270_1761480753.jpg', 10000000),
(2, 'StyleHub', '<p>Premium fashion store offering trendy clothing and accessories for men and women.</p>', '/uploads/logos/store_68fe1449236dc_1761481801.jpg', 5000000);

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
(2, 'Denim Jacket', '<p>Classic denim jacket with modern fit. A wardrobe essential.</p>', 450000, 20, '/uploads/products/10.jpg'),
(2, 'Leather Sneakers', '<p>Genuine leather sneakers for men and women. Stylish and comfortable.</p>', 800000, 15, '/uploads/products/11.jpg'),
(2, 'Backpack Canvas', '<p>Durable canvas backpack for daily commute or travel.</p>', 350000, 30, '/uploads/products/12.jpg');

-- Link Products to Categories
INSERT INTO category_items (product_id, category_id) VALUES
-- Electronics products
(1, 1), -- Macbook Pro: Electronics
(2, 1), (2, 5), -- ASUS ROG: Electronics, Sports & Outdoors (gaming)
(3, 1), -- ThinkPad: Electronics
(4, 1), (4, 2), -- iPhone: Electronics, Fashion (accessory)
(5, 1), (5, 2), -- Galaxy: Electronics, Fashion (accessory)
(6, 1), -- Dell XPS: Electronics
(7, 1), (7, 3), -- Acer Swift: Electronics, Books (student)
(8, 1), (8, 2), -- Sony Headphones: Electronics, Fashion (accessory)
-- Fashion products
(9, 2), -- T-Shirt: Fashion
(10, 2), (10, 5), -- Denim Jacket: Fashion, Sports & Outdoors
(11, 2), (11, 5), -- Leather Sneakers: Fashion, Sports & Outdoors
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

-- Seed Cart
INSERT INTO cart_items (user_id, product_id, quantity) VALUES
(3, 1, 1), -- John Doe adds Macbook Pro
(3, 9, 2), -- John Doe adds 2 Premium Cotton T-Shirts
(4, 4, 1), -- Jane Smith adds iPhone 15 Pro Max
(4, 10, 1); -- Jane Smith adds Denim Jacket