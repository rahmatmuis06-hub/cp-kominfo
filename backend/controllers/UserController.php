<?php
namespace Controllers;

use Config\Database;
use Helpers\Response;
use Middleware\AuthMiddleware;
use PDO;
use Exception;

class UserController {
    private $conn;

    public function __construct() {
        $db = new Database();
        $this->conn = $db->getConnection();
    }

    public function getAllUsers() {
        AuthMiddleware::authenticate(); // Any logged in user can view members

        $query = "SELECT id, nama, username, role, is_active, created_at FROM users ORDER BY created_at DESC";
        $stmt = $this->conn->prepare($query);
        $stmt->execute();
        $users = $stmt->fetchAll(PDO::FETCH_ASSOC);

        Response::success("Berhasil mengambil data anggota", $users);
    }

    public function createUser() {
        AuthMiddleware::authorizeRole(['kadiv']); // Only Kadiv can create

        $data = json_decode(file_get_contents("php://input"));
        
        if (!isset($data->nama) || !isset($data->username) || !isset($data->role)) {
            Response::error("Data tidak lengkap", 400);
        }

        // Set default password to 'password'
        $password = password_hash('password', PASSWORD_BCRYPT);
        
        try {
            $query = "INSERT INTO users (nama, username, password, role) VALUES (:nama, :username, :password, :role)";
            $stmt = $this->conn->prepare($query);
            
            $stmt->bindParam(':nama', $data->nama);
            $stmt->bindParam(':username', $data->username);
            $stmt->bindParam(':password', $password);
            $stmt->bindParam(':role', $data->role);
            
            if ($stmt->execute()) {
                $newId = $this->conn->lastInsertId();
                $user = AuthMiddleware::authenticate();
                \Helpers\ActivityLogger::log($user->id, 'Tambah Anggota', "Menambahkan anggota baru: {$data->nama} (@{$data->username}) dengan peran {$data->role}.");
                Response::success("Anggota berhasil ditambahkan", ['id' => $newId], 201);
            }
        } catch (Exception $e) {
            // Error 23000 is Duplicate entry for unique constraint (username)
            if ($e->getCode() == 23000) {
                Response::error("Username sudah terdaftar", 409);
            }
            Response::error("Gagal menambah anggota: " . $e->getMessage(), 500);
        }
    }

    public function toggleUserStatus($id) {
        $user = AuthMiddleware::authorizeRole(['kadiv']); // Only Kadiv can toggle

        if (empty($id)) {
            Response::error("ID tidak valid", 400);
        }

        // Fetch user details first for logging and current status
        $userQuery = "SELECT nama, username, role, is_active FROM users WHERE id = :id";
        $userStmt = $this->conn->prepare($userQuery);
        $userStmt->bindParam(':id', $id);
        $userStmt->execute();
        $targetUser = $userStmt->fetch(PDO::FETCH_ASSOC);

        if (!$targetUser) {
            Response::error("Anggota tidak ditemukan", 404);
        }
        
        if ($targetUser['role'] === 'kadiv') {
            Response::error("Tidak dapat menonaktifkan akun Kadiv", 403);
        }

        $newStatus = $targetUser['is_active'] ? 0 : 1;
        $statusText = $newStatus ? 'mengaktifkan' : 'menonaktifkan';

        $query = "UPDATE users SET is_active = :status WHERE id = :id";
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':status', $newStatus);
        $stmt->bindParam(':id', $id);
        
        if ($stmt->execute()) {
            \Helpers\ActivityLogger::log($user->id, 'Ubah Status Anggota', ucfirst($statusText) . " anggota: {$targetUser['nama']} (@{$targetUser['username']}).");
            Response::success("Status anggota berhasil diperbarui");
        } else {
            Response::error("Gagal mengubah status anggota", 500);
        }
    }

    public function changePassword() {
        $user = AuthMiddleware::authenticate(); // Any logged-in user

        $data = json_decode(file_get_contents("php://input"));
        
        if (!isset($data->old_password) || !isset($data->new_password)) {
            Response::error("Password lama dan baru diperlukan", 400);
        }

        if (strlen($data->new_password) < 6) {
            Response::error("Password baru minimal 6 karakter", 400);
        }

        // Verify old password
        $query = "SELECT password FROM users WHERE id = :id";
        $stmt = $this->conn->prepare($query);
        $userId = $user->id;
        $stmt->bindParam(':id', $userId);
        $stmt->execute();
        $row = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!password_verify($data->old_password, $row['password'])) {
            Response::error("Password lama salah", 401);
        }

        // Update password
        $newHash = password_hash($data->new_password, PASSWORD_BCRYPT);
        $updateQuery = "UPDATE users SET password = :password WHERE id = :id";
        $updateStmt = $this->conn->prepare($updateQuery);
        $updateStmt->bindParam(':password', $newHash);
        $updateStmt->bindParam(':id', $userId);

        if ($updateStmt->execute()) {
            \Helpers\ActivityLogger::log($user->id, 'Ubah Password', "Mengubah password akun pribadi.");
            Response::success("Password berhasil diubah");
        } else {
            Response::error("Gagal mengubah password", 500);
        }
    }
}
?>
