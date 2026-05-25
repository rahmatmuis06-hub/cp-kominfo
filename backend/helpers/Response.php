<?php
namespace Helpers;

class Response {
    public static function json($status, $message, $data = null, $httpCode = 200) {
        http_response_code($httpCode);
        header('Content-Type: application/json');
        
        $response = [
            'status' => $status,
            'message' => $message
        ];

        if ($data !== null) {
            $response['data'] = $data;
        }

        echo json_encode($response);
        exit();
    }

    public static function success($message, $data = null, $httpCode = 200) {
        self::json('success', $message, $data, $httpCode);
    }

    public static function error($message, $httpCode = 400) {
        self::json('error', $message, null, $httpCode);
    }
}
?>
