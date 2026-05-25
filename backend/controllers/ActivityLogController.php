<?php
namespace Controllers;

use Config\Database;
use Helpers\Response;
use Middleware\AuthMiddleware;
use PDO;

class ActivityLogController {
    private $conn;

    public function __construct() {
        $db = new Database();
        $this->conn = $db->getConnection();
    }

    public function getLogs() {
        AuthMiddleware::authorizeRole(['kadiv']); // Only Kadiv can view activity logs

        try {
            $query = "SELECT l.*, u.nama as user_nama, u.username as user_username, u.role as user_role
                      FROM activity_logs l
                      JOIN users u ON l.user_id = u.id
                      ORDER BY l.created_at DESC
                      LIMIT 100";
            
            $stmt = $this->conn->prepare($query);
            $stmt->execute();
            $logs = $stmt->fetchAll(PDO::FETCH_ASSOC);

            Response::success("Berhasil mengambil log aktivitas", $logs);
        } catch (\Exception $e) {
            Response::error("Gagal mengambil log aktivitas: " . $e->getMessage(), 500);
        }
    }
}
?>
