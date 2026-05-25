<?php
namespace Controllers;

use Config\Database;
use Helpers\Response;
use Middleware\AuthMiddleware;
use PDO;

class SettingController {
    private $conn;

    public function __construct() {
        $db = new Database();
        $this->conn = $db->getConnection();
    }

    public function getAssignedMinbi($monthYear) {
        AuthMiddleware::authenticate();

        if (empty($monthYear)) {
            Response::error("Parameter bulan diperlukan (contoh: 2026-06)", 400);
        }

        $key = 'assigned_minbi_' . $monthYear;
        
        $query = "SELECT setting_value FROM settings WHERE setting_key = :key LIMIT 1";
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':key', $key);
        $stmt->execute();

        if ($stmt->rowCount() > 0) {
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            Response::success("Berhasil mengambil data", ['assigned_minbi' => intval($row['setting_value'])]);
        } else {
            Response::success("Belum ada Minbi yang ditugaskan", ['assigned_minbi' => null]);
        }
    }

    public function setAssignedMinbi() {
        AuthMiddleware::authorizeRole(['kadiv']);

        $data = json_decode(file_get_contents("php://input"));
        
        if (!isset($data->month_year) || !isset($data->minbi_id)) {
            Response::error("Parameter month_year dan minbi_id diperlukan", 400);
        }

        $key = 'assigned_minbi_' . $data->month_year;
        $val = $data->minbi_id;

        // Cek jika sudah ada
        $checkQuery = "SELECT id FROM settings WHERE setting_key = :key";
        $checkStmt = $this->conn->prepare($checkQuery);
        $checkStmt->bindParam(':key', $key);
        $checkStmt->execute();

        if ($checkStmt->rowCount() > 0) {
            // Update
            $query = "UPDATE settings SET setting_value = :val WHERE setting_key = :key";
        } else {
            // Insert
            $query = "INSERT INTO settings (setting_key, setting_value) VALUES (:key, :val)";
        }

        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':key', $key);
        $stmt->bindParam(':val', $val);

        if ($stmt->execute()) {
            Response::success("Berhasil mengatur Smart Lock untuk Minbi");
        } else {
            Response::error("Gagal menyimpan pengaturan", 500);
        }
    }
    
    // Helper function used by other controllers to check permissions
    public static function checkMinbiAssignment($conn, $userId, $monthYear) {
        $key = 'assigned_minbi_' . $monthYear;
        $query = "SELECT setting_value FROM settings WHERE setting_key = :key LIMIT 1";
        $stmt = $conn->prepare($query);
        $stmt->bindParam(':key', $key);
        $stmt->execute();
        
        if ($stmt->rowCount() > 0) {
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            return intval($row['setting_value']) === intval($userId);
        }
        return false;
    }
}
?>
