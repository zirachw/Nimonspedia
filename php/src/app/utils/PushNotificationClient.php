<?php

class PushNotificationClient
{
    private string $nodeApiUrl;
    private string $secret;

    public function __construct()
    {
        // FIX 1: Changed default from 'node' to '127.0.0.1' for Windows/Local usage
        $nodeHost = getenv('NODE_HOST') ?: '127.0.0.1';
        $nodePort = getenv('NODE_PORT') ?: '3000';
        $this->nodeApiUrl = "http://{$nodeHost}:{$nodePort}/api";
        
        $this->secret = getenv('PHP_NOTIFICATION_SECRET') ?: 'php_notification_secret_key';
    }

    public function sendOrderNotification(int $userId, int $orderId, string $status): array
    {
        $endpoint = $this->nodeApiUrl . '/orders/notify';
        
        $data = [
            'user_id' => $userId,
            'order_id' => $orderId,
            'status' => $status,
            'secret' => $this->secret
        ];

        return $this->sendRequest($endpoint, $data);
    }

    public function sendAuctionEndingSoonNotification(
        int $auctionId,
        string $productName,
        int $secondsRemaining,
        array $bidderIds
    ): array {
        $endpoint = $this->nodeApiUrl . '/auctions/notify-ending-soon';
        
        $data = [
            'auction_id' => $auctionId,
            'product_name' => $productName,
            'seconds_remaining' => $secondsRemaining,
            'bidder_ids' => $bidderIds,
            'secret' => $this->secret
        ];

        return $this->sendRequest($endpoint, $data);
    }

    private function sendRequest(string $endpoint, array $data): array
    {
        $ch = curl_init($endpoint);
        
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => json_encode($data),
            CURLOPT_HTTPHEADER => [
                'Content-Type: application/json',
                'Accept: application/json'
            ],
            CURLOPT_TIMEOUT => 5, // 5 second timeout
            CURLOPT_CONNECTTIMEOUT => 2 // 2 second connection timeout
        ]);

        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $error = curl_error($ch);
        
        // FIX 2: Removed deprecated curl_close($ch); 
        // Modern PHP handles this automatically.

        if ($error) {
            // Log the specific URL we tried to hit to help debugging
            error_log("Push notification failed to {$endpoint}: " . $error);
            return [
                'success' => false,
                'error' => $error
            ];
        }

        $responseData = json_decode($response, true);
        
        if ($httpCode !== 200) {
            error_log("Push notification API returned HTTP {$httpCode}: " . $response);
        }

        return $responseData ?? [
            'success' => false,
            'error' => 'Invalid response from notification service'
        ];
    }

    public function testConnection(): bool
    {
        try {
            $ch = curl_init($this->nodeApiUrl . '/health');
            
            curl_setopt_array($ch, [
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_TIMEOUT => 2
            ]);

            $response = curl_exec($ch);
            $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
            // Removed deprecated curl_close($ch);

            return $httpCode === 200;
        } catch (Exception $e) {
            error_log("Node.js API connection test failed: " . $e->getMessage());
            return false;
        }
    }
}