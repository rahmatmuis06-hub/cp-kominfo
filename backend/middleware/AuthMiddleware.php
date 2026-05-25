<?php
namespace Middleware;

use Exception;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use Config\App;
use Helpers\Response;

class AuthMiddleware {
    public static function authenticate() {
        $headers = null;
        if (isset($_SERVER['Authorization'])) {
            $headers = trim($_SERVER["Authorization"]);
        } else if (isset($_SERVER['HTTP_AUTHORIZATION'])) { // Nginx or fast CGI
            $headers = trim($_SERVER["HTTP_AUTHORIZATION"]);
        } elseif (function_exists('apache_request_headers')) {
            $requestHeaders = apache_request_headers();
            $requestHeaders = array_combine(array_map('ucwords', array_keys($requestHeaders)), array_values($requestHeaders));
            if (isset($requestHeaders['Authorization'])) {
                $headers = trim($requestHeaders['Authorization']);
            }
        }
        
        $authHeader = $headers;

        if (!$authHeader) {
            Response::error('Token tidak ditemukan', 401);
        }

        $arr = explode(" ", $authHeader);
        if (count($arr) !== 2 || $arr[0] !== 'Bearer') {
            Response::error('Format token tidak valid', 401);
        }

        $token = $arr[1];

        try {
            $decoded = JWT::decode($token, new Key(App::JWT_SECRET_KEY, 'HS256'));
            return $decoded->data; // Contains user info (id, role, dsb)
        } catch (Exception $e) {
            Response::error('Token tidak valid atau sudah kadaluarsa', 401);
        }
    }

    public static function authorizeRole($allowedRoles = []) {
        $user = self::authenticate();
        if (!in_array($user->role, $allowedRoles)) {
            Response::error('Anda tidak memiliki akses ke fitur ini', 403);
        }
        return $user;
    }
}
?>
