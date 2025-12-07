-- Test Data for Chat API
-- Run this in PostgreSQL to create test users

-- Insert test buyer (password: test123)
INSERT INTO users (full_name, email, password, role, address, balance)
VALUES (
  'John Buyer',
  'buyer@test.com',
  '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- bcrypt hash of 'test123'
  'BUYER',
  '123 Main Street, Cityville',
  10000.00
)
ON CONFLICT (email) DO NOTHING;

-- Insert test seller (password: test123)
INSERT INTO users (full_name, email, password, role, address, balance)
VALUES (
  'Jane Seller',
  'seller@test.com',
  '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- bcrypt hash of 'test123'
  'SELLER',
  '456 Store Avenue, Shoptown',
  5000.00
)
ON CONFLICT (email) DO NOTHING;

-- Insert a store for the seller
INSERT INTO stores (user_id, name, description, logo)
SELECT id, 'TechStore', 'Best tech products in town!', '/uploads/stores/default.png'
FROM users WHERE email = 'seller@test.com'
ON CONFLICT (user_id) DO NOTHING;

-- Display created users
SELECT id, full_name, email, role, balance FROM users WHERE email IN ('buyer@test.com', 'seller@test.com');

-- Display created store
SELECT s.id, s.name, s.description, u.full_name as seller_name
FROM stores s
INNER JOIN users u ON s.user_id = u.id
WHERE u.email = 'seller@test.com';
