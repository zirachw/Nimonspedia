-- Seed Chat Data for Testing (FIXED VERSION)
-- This creates messages using ACTUAL room IDs from your database

-- First, let's see what rooms we have
DO $$
DECLARE
    room1_id INT;
    room2_id INT;
BEGIN
    -- Find room ID for aram (buyer 3) <-> salman (seller 1)
    SELECT id INTO room1_id FROM chat_rooms WHERE buyer_id = 3 AND seller_id = 1;

    -- Find room ID for aram (buyer 3) <-> razi (seller 2)
    SELECT id INTO room2_id FROM chat_rooms WHERE buyer_id = 3 AND seller_id = 2;

    -- Clear existing messages for these rooms
    DELETE FROM chat_messages WHERE room_id = room1_id OR room_id = room2_id;

    -- Insert Messages for Room 1 (aram <-> salman about MacBook)
    INSERT INTO chat_messages (room_id, sender_id, message, is_read, created_at) VALUES
    -- Conversation from 2 days ago
    (room1_id, 3, 'Hi! I''m interested in the Macbook Pro 14" M3. Is it still available?', true, NOW() - INTERVAL '2 days'),
    (room1_id, 1, 'Hello! Yes, it''s still available. We have 15 units in stock.', true, NOW() - INTERVAL '2 days' + INTERVAL '5 minutes'),
    (room1_id, 3, 'Great! Can you tell me more about the warranty?', true, NOW() - INTERVAL '2 days' + INTERVAL '10 minutes'),
    (room1_id, 1, 'It comes with 1 year Apple warranty. We can also extend it to 2 years for an additional fee.', true, NOW() - INTERVAL '2 days' + INTERVAL '15 minutes'),
    (room1_id, 3, 'Perfect! How about shipping? I''m in Jakarta.', true, NOW() - INTERVAL '2 days' + INTERVAL '20 minutes'),
    (room1_id, 1, 'We offer free shipping to Jakarta! Delivery usually takes 2-3 business days.', true, NOW() - INTERVAL '2 days' + INTERVAL '25 minutes'),

    -- Recent conversation from today
    (room1_id, 3, 'Hi again! Do you have any discounts if I buy 2 units?', true, NOW() - INTERVAL '2 hours'),
    (room1_id, 1, 'Yes! For 2 units, I can give you 5% discount. That would be Rp 47,500,000 total.', true, NOW() - INTERVAL '1 hour'),
    (room1_id, 3, 'That sounds good! Can I also get the ASUS ROG Strix G15 with that discount?', true, NOW() - INTERVAL '30 minutes'),
    (room1_id, 1, 'Let me check with my manager and get back to you in a few minutes.', true, NOW() - INTERVAL '10 minutes'),
    (room1_id, 3, 'Sure, take your time!', false, NOW() - INTERVAL '5 minutes');

    -- Insert Messages for Room 2 (aram <-> razi about Fashion)
    INSERT INTO chat_messages (room_id, sender_id, message, is_read, created_at) VALUES
    -- Conversation from 1 day ago
    (room2_id, 3, 'Hello! I love the Premium Cotton T-Shirt. Do you have it in black?', true, NOW() - INTERVAL '1 day'),
    (room2_id, 2, 'Hi! Yes, we have black, white, navy, and gray. What size are you looking for?', true, NOW() - INTERVAL '1 day' + INTERVAL '10 minutes'),
    (room2_id, 3, 'I need size L. How''s the fit? Is it true to size?', true, NOW() - INTERVAL '1 day' + INTERVAL '15 minutes'),
    (room2_id, 2, 'Yes, it''s true to size. The cotton is pre-shrunk so it won''t shrink after washing.', true, NOW() - INTERVAL '1 day' + INTERVAL '20 minutes'),
    (room2_id, 3, 'Awesome! I''ll take 3 shirts - one in each color except gray.', true, NOW() - INTERVAL '1 day' + INTERVAL '25 minutes'),

    -- Recent conversation from today
    (room2_id, 2, 'Great choice! I''ve set aside 3 shirts for you. Would you like me to add the Denim Jacket? It pairs well with the t-shirts!', true, NOW() - INTERVAL '1 hour'),
    (room2_id, 3, 'The denim jacket looks nice! What''s the material composition?', true, NOW() - INTERVAL '45 minutes'),
    (room2_id, 2, '100% cotton denim, medium weight. Perfect for Bandung weather! 😊', false, NOW() - INTERVAL '30 minutes');

    -- Update the updated_at timestamp for both rooms
    UPDATE chat_rooms SET updated_at = NOW() - INTERVAL '5 minutes' WHERE id = room1_id;
    UPDATE chat_rooms SET updated_at = NOW() - INTERVAL '30 minutes' WHERE id = room2_id;

    -- Display what we created
    RAISE NOTICE 'Created messages for Room % (aram <-> salman): % messages', room1_id, (SELECT COUNT(*) FROM chat_messages WHERE room_id = room1_id);
    RAISE NOTICE 'Created messages for Room % (aram <-> razi): % messages', room2_id, (SELECT COUNT(*) FROM chat_messages WHERE room_id = room2_id);
END $$;

-- Display results
SELECT
  cr.id as room_id,
  buyer.full_name as buyer,
  seller.full_name as seller,
  stores.name as store,
  COUNT(cm.id) as messages
FROM chat_rooms cr
JOIN users buyer ON cr.buyer_id = buyer.id
JOIN users seller ON cr.seller_id = seller.id
LEFT JOIN stores ON seller.id = stores.user_id
LEFT JOIN chat_messages cm ON cr.id = cm.room_id
WHERE cr.buyer_id = 3
GROUP BY cr.id, buyer.full_name, seller.full_name, stores.name
ORDER BY cr.id;
