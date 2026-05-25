<?php
require_once __DIR__ . '/vendor/autoload.php';

// Load environment variables from .env file
if (file_exists(__DIR__ . '/.env')) {
    $lines = file(__DIR__ . '/.env', FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach ($lines as $line) {
        if (strpos(trim($line), '#') === 0) {
            continue;
        }
        $parts = explode('=', $line, 2);
        if (count($parts) === 2) {
            $key = trim($parts[0]);
            $value = trim($parts[1]);
            $value = trim($value, "\"'");
            putenv("$key=$value");
            $_ENV[$key] = $value;
            $_SERVER[$key] = $value;
        }
    }
}

use Config\App;
use Helpers\Response;

// Enable CORS
App::setCORS();

// Basic Error Handling
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Get Request Data
$request_method = $_SERVER['REQUEST_METHOD'];
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
// Base path setup depending on server config, adjust if needed
$base_path = '/cp-kominfo/backend'; 
$route = str_replace($base_path, '', $uri);
if ($route == '') $route = '/';

// Simple Router
try {
    if ($route == '/api/health') {
        Response::success("API is running");
    }
    else if ($route == '/api/auth/login' && $request_method == 'POST') {
        $controller = new \Controllers\AuthController();
        $controller->login();
    }
    // Users Routing
    else if ($route == '/api/users' && $request_method == 'GET') {
        $controller = new \Controllers\UserController();
        $controller->getAllUsers();
    }
    else if ($route == '/api/users' && $request_method == 'POST') {
        $controller = new \Controllers\UserController();
        $controller->createUser();
    }
    else if (preg_match('/^\/api\/users\/([0-9]+)\/toggle-status$/', $route, $matches) && $request_method == 'PATCH') {
        $controller = new \Controllers\UserController();
        $controller->toggleUserStatus($matches[1]);
    }
    // Settings Routing
    else if (preg_match('/^\/api\/settings\/assigned-minbi\/([0-9]{4}-[0-9]{2})$/', $route, $matches) && $request_method == 'GET') {
        $controller = new \Controllers\SettingController();
        $controller->getAssignedMinbi($matches[1]);
    }
    else if ($route == '/api/settings/assigned-minbi' && $request_method == 'POST') {
        $controller = new \Controllers\SettingController();
        $controller->setAssignedMinbi();
    }
    // Contents Routing
    else if ($route == '/api/contents' && $request_method == 'GET') {
        $controller = new \Controllers\ContentController();
        $month = isset($_GET['month']) ? $_GET['month'] : '';
        $controller->getContents($month);
    }
    else if ($route == '/api/contents' && $request_method == 'POST') {
        $controller = new \Controllers\ContentController();
        $controller->createContent();
    }
    else if (preg_match('/^\/api\/contents\/([0-9]+)\/status$/', $route, $matches) && $request_method == 'PATCH') {
        $controller = new \Controllers\ContentController();
        $controller->updateStatus($matches[1]);
    }
    else if (preg_match('/^\/api\/contents\/([0-9]+)$/', $route, $matches) && $request_method == 'DELETE') {
        $controller = new \Controllers\ContentController();
        $controller->deleteContent($matches[1]);
    }
    else if (preg_match('/^\/api\/contents\/([0-9]+)\/reset-file$/', $route, $matches) && $request_method == 'PATCH') {
        $controller = new \Controllers\ContentController();
        $controller->resetFile($matches[1]);
    }
    // Activity Logs
    else if ($route == '/api/activity-logs' && $request_method == 'GET') {
        $controller = new \Controllers\ActivityLogController();
        $controller->getLogs();
    }
    // Change Password
    else if ($route == '/api/users/password' && $request_method == 'PATCH') {
        $controller = new \Controllers\UserController();
        $controller->changePassword();
    }
    // Google Drive Routes
    else if ($route == '/api/auth/google' && $request_method == 'GET') {
        $controller = new \Controllers\DriveController();
        $controller->redirectToGoogle();
    }
    else if ($route == '/api/auth/google/callback' && $request_method == 'GET') {
        $controller = new \Controllers\DriveController();
        $controller->handleGoogleCallback();
    }
    else if ($route == '/api/drive/status' && $request_method == 'GET') {
        $controller = new \Controllers\DriveController();
        $controller->getDriveStatus();
    }
    else if ($route == '/api/drive/folders' && $request_method == 'GET') {
        $controller = new \Controllers\DriveController();
        $controller->listFolders();
    }
    else if ($route == '/api/drive/folders' && $request_method == 'POST') {
        $controller = new \Controllers\DriveController();
        $controller->createFolder();
    }
    else if (preg_match('/^\/api\/contents\/([0-9]+)\/upload$/', $route, $matches) && $request_method == 'POST') {
        $controller = new \Controllers\DriveController();
        $controller->uploadFile($matches[1]);
    }
    else {
        Response::error("Endpoint not found", 404);
    }
} catch (Exception $e) {
    Response::error("Internal Server Error: " . $e->getMessage(), 500);
}
?>
