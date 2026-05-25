<?php
namespace Config;

class App {
    // Secret key for JWT Authentication
    // IN PRODUCTION: Change this to a secure random string and move to .env
    public const JWT_SECRET_KEY = "genbi_ung_kominfo_super_secret_key_2026_xyz!";
    
    // JWT Expiration time (e.g., 24 hours)
    public const JWT_EXPIRATION_TIME = 86400; 

    // Handle CORS Headers
    public static function setCORS() {
        // Allow any origin for development
        if (isset($_SERVER['HTTP_ORIGIN'])) {
            header("Access-Control-Allow-Origin: {$_SERVER['HTTP_ORIGIN']}");
            header('Access-Control-Allow-Credentials: true');
            header('Access-Control-Max-Age: 86400');    // cache for 1 day
        }

        // Access-Control headers are received during OPTIONS requests
        if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
            if (isset($_SERVER['HTTP_ACCESS_CONTROL_REQUEST_METHOD']))
                header("Access-Control-Allow-Methods: GET, POST, OPTIONS, PUT, DELETE, PATCH");
            
            if (isset($_SERVER['HTTP_ACCESS_CONTROL_REQUEST_HEADERS']))
                header("Access-Control-Allow-Headers: {$_SERVER['HTTP_ACCESS_CONTROL_REQUEST_HEADERS']}");
        
            exit(0);
        }
    }
}
?>
