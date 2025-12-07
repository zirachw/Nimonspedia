@echo off
REM Simple Chat API Testing Script for Windows
REM This version uses hardcoded room_id=2 for simplicity

set BASE_URL=http://localhost:3000/api/chat
set ROOM_ID=2

echo =======================================
echo Chat REST API Testing Script (Simple)
echo =======================================
echo.
echo NOTE: Using room_id=%ROOM_ID%
echo If tests fail, check the room_id from Test 1
echo.

REM Test 1: Create Chat Room
echo [Test 1] Create Chat Room
curl -X POST "%BASE_URL%/rooms" -H "Content-Type: application/json" -d "{\"buyer_id\":2,\"seller_id\":3}"
echo.
echo.
timeout /t 1 >nul

REM Test 2: Get Chat Rooms for Buyer
echo [Test 2] Get Chat Rooms for Buyer
curl "%BASE_URL%/rooms?user_id=2&role=BUYER"
echo.
echo.
timeout /t 1 >nul

REM Test 3: Send Message from Buyer
echo [Test 3] Send Message from Buyer
curl -X POST "%BASE_URL%/messages" -H "Content-Type: application/json" -d "{\"room_id\":%ROOM_ID%,\"sender_id\":2,\"message\":\"Hello, is this product still available?\"}"
echo.
echo.
timeout /t 1 >nul

REM Test 4: Send Message from Seller
echo [Test 4] Send Message from Seller
curl -X POST "%BASE_URL%/messages" -H "Content-Type: application/json" -d "{\"room_id\":%ROOM_ID%,\"sender_id\":3,\"message\":\"Yes, it's available!\"}"
echo.
echo.
timeout /t 1 >nul

REM Test 5: Get Messages
echo [Test 5] Get Messages for Room %ROOM_ID%
curl "%BASE_URL%/rooms/%ROOM_ID%/messages"
echo.
echo.
timeout /t 1 >nul

REM Test 6: Mark All Messages as Read
echo [Test 6] Mark All Messages as Read
curl -X POST "%BASE_URL%/rooms/%ROOM_ID%/read" -H "Content-Type: application/json" -d "{\"user_id\":2}"
echo.
echo.
timeout /t 1 >nul

REM Test 7: Get Chat Rooms Again
echo [Test 7] Get Chat Rooms for Buyer (Check unread_count should be 0)
curl "%BASE_URL%/rooms?user_id=2&role=BUYER"
echo.
echo.

echo =======================================
echo All Tests Completed!
echo =======================================
pause
