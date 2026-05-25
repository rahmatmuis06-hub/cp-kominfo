<?php
namespace Controllers;

use Config\Database;
use Config\App;
use Helpers\Response;
use Firebase\JWT\JWT;
use PDO;

class AuthController {
    private $conn;

    public function __construct() {
        $db = new Database();
        $this->conn = $db->getConnection();
    }

    public function login() {
        // Read JSON input
        $data = json_decode(file_get_contents("php://input"));
        
        if (!isset($data->username) || !isset($data->password)) {
            Response::error("Username dan password diperlukan", 400);
        }

        $username = $data->username;
        $password = $data->password;

        $query = "SELECT id, nama, username, password, role, is_active FROM users WHERE username = :username LIMIT 1";
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':username', $username);
        $stmt->execute();

        if ($stmt->rowCount() > 0) {
            $user = $stmt->fetch(PDO::FETCH_ASSOC);

            if (isset($user['is_active']) && $user['is_active'] == 0) {
                Response::error("Akun Anda telah dinonaktifkan. Silakan hubungi Kepala Divisi.", 403);
            }

            if (password_verify($password, $user['password'])) {
                // Generate Token
                $issuedAt = time();
                $expirationTime = $issuedAt + App::JWT_EXPIRATION_TIME;
                
                $payload = [
                    'iat' => $issuedAt,
                    'exp' => $expirationTime,
                    'data' => [
                        'id' => $user['id'],
                        'nama' => $user['nama'],
                        'username' => $user['username'],
                        'role' => $user['role']
                    ]
                ];

                $jwt = JWT::encode($payload, App::JWT_SECRET_KEY, 'HS256');

                \Helpers\ActivityLogger::log($user['id'], 'Login', 'Pengguna berhasil masuk ke sistem.');

                Response::success("Login berhasil", [
                    'token' => $jwt,
                    'user' => [
                        'id' => $user['id'],
                        'nama' => $user['nama'],
                        'username' => $user['username'],
                        'role' => $user['role']
                    ]
                ]);
            } else {
                Response::error("Password salah", 401);
            }
        } else {
            Response::error("Username tidak ditemukan", 404);
        }
    }
}
?>
