<?php
namespace Controllers;

use Config\Database;
use Helpers\Response;
use Middleware\AuthMiddleware;
use PDO;

class ContentController {
    private $conn;

    public function __construct() {
        $db = new Database();
        $this->conn = $db->getConnection();
    }

    public function getContents($monthYear) {
        $user = AuthMiddleware::authenticate();

        if (empty($monthYear)) {
            Response::error("Parameter bulan diperlukan (month=YYYY-MM)", 400);
        }

        // Kalau role nya kreatif (desain/fotovideo), hanya ambil task miliknya sendiri,
        // Tapi untuk prototype sebelumnya sepertinya semua bisa lihat (difilter di frontend).
        // Kita biarkan ambil semua untuk Minbi & Kadiv, filter di query jika kreatif
        $query = "SELECT c.*, u.nama as pic_name, u.username as pic_username 
                  FROM contents c 
                  LEFT JOIN users u ON c.pic_id = u.id 
                  WHERE c.month_year = :month_year ";
        
        if ($user->role === 'desain' || $user->role === 'fotovideo') {
            $query .= " AND c.pic_id = :user_id ";
        }
        
        $query .= " ORDER BY c.tanggal ASC";

        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':month_year', $monthYear);
        if ($user->role === 'desain' || $user->role === 'fotovideo') {
            $stmt->bindParam(':user_id', $user->id);
        }
        
        $stmt->execute();
        $contents = $stmt->fetchAll(PDO::FETCH_ASSOC);

        Response::success("Berhasil mengambil data konten", $contents);
    }

    public function createContent() {
        $user = AuthMiddleware::authorizeRole(['minbi', 'kadiv']);

        $data = json_decode(file_get_contents("php://input"));
        
        if (!isset($data->topic) || !isset($data->tanggal) || !isset($data->platform) || !isset($data->pic_id) || !isset($data->month_year)) {
            Response::error("Data tidak lengkap", 400);
        }

        // Cek Smart Lock (Hanya jika user adalah minbi)
        if ($user->role === 'minbi') {
            $isAssigned = SettingController::checkMinbiAssignment($this->conn, $user->id, $data->month_year);
            if (!$isAssigned) {
                Response::error("Smart Lock: Anda tidak ditugaskan untuk mengelola konten di bulan " . $data->month_year, 403);
            }
        }

        $query = "INSERT INTO contents (topic, tanggal, platform, pic_id, month_year, created_by) 
                  VALUES (:topic, :tanggal, :platform, :pic_id, :month_year, :created_by)";
        $stmt = $this->conn->prepare($query);
        
        $stmt->bindParam(':topic', $data->topic);
        $stmt->bindParam(':tanggal', $data->tanggal);
        $stmt->bindParam(':platform', $data->platform);
        $stmt->bindParam(':pic_id', $data->pic_id);
        $stmt->bindParam(':month_year', $data->month_year);
        $stmt->bindParam(':created_by', $user->id);

        if ($stmt->execute()) {
            $newId = $this->conn->lastInsertId();
            \Helpers\ActivityLogger::log($user->id, 'Buat Jadwal Konten', "Membuat jadwal konten baru: '{$data->topic}' untuk tanggal {$data->tanggal} (Platform: {$data->platform}).");
            Response::success("Konten berhasil ditambahkan", ['id' => $newId], 201);
        } else {
            Response::error("Gagal menambah konten", 500);
        }
    }

    public function updateStatus($id) {
        $user = AuthMiddleware::authenticate();
        $data = json_decode(file_get_contents("php://input"));
        
        if (!isset($data->status)) {
            Response::error("Status diperlukan", 400);
        }

        // Cek apakah data konten ada
        $checkQuery = "SELECT pic_id, month_year, topic FROM contents WHERE id = :id";
        $checkStmt = $this->conn->prepare($checkQuery);
        $checkStmt->bindParam(':id', $id);
        $checkStmt->execute();
        
        if ($checkStmt->rowCount() === 0) {
            Response::error("Konten tidak ditemukan", 404);
        }
        $content = $checkStmt->fetch(PDO::FETCH_ASSOC);

        // Otorisasi: Yang boleh update adalah PIC bersangkutan ATAU Minbi yang ditugaskan ATAU Kadiv
        $canUpdate = false;
        if ($user->role === 'kadiv') {
            $canUpdate = true;
        } else if ($user->role === 'minbi') {
            $canUpdate = SettingController::checkMinbiAssignment($this->conn, $user->id, $content['month_year']);
        } else if (($user->role === 'desain' || $user->role === 'fotovideo') && intval($content['pic_id']) === intval($user->id)) {
            $canUpdate = true;
        }

        if (!$canUpdate) {
            Response::error("Anda tidak memiliki akses untuk mengubah status konten ini", 403);
        }

        $query = "UPDATE contents SET status = :status WHERE id = :id";
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':status', $data->status);
        $stmt->bindParam(':id', $id);

        if ($stmt->execute()) {
            \Helpers\ActivityLogger::log($user->id, 'Update Status', "Mengubah status konten '{$content['topic']}' menjadi '{$data->status}'.");
            Response::success("Status konten berhasil diupdate");
        } else {
            Response::error("Gagal update status konten", 500);
        }
    }

    public function deleteContent($id) {
        $user = AuthMiddleware::authorizeRole(['minbi', 'kadiv']);

        $checkQuery = "SELECT month_year, topic FROM contents WHERE id = :id";
        $checkStmt = $this->conn->prepare($checkQuery);
        $checkStmt->bindParam(':id', $id);
        $checkStmt->execute();
        
        if ($checkStmt->rowCount() === 0) {
            Response::error("Konten tidak ditemukan", 404);
        }
        $content = $checkStmt->fetch(PDO::FETCH_ASSOC);

        // Jika minbi, cek Smart Lock
        if ($user->role === 'minbi') {
            $isAssigned = SettingController::checkMinbiAssignment($this->conn, $user->id, $content['month_year']);
            if (!$isAssigned) {
                Response::error("Smart Lock: Anda tidak ditugaskan untuk bulan ini", 403);
            }
        }

        $query = "DELETE FROM contents WHERE id = :id";
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':id', $id);

        if ($stmt->execute()) {
            \Helpers\ActivityLogger::log($user->id, 'Hapus Jadwal Konten', "Menghapus jadwal konten dengan topik '{$content['topic']}'.");
            Response::success("Konten berhasil dihapus");
        } else {
            Response::error("Gagal menghapus konten", 500);
        }
    }

    /**
     * PATCH /api/contents/{id}/reset-file
     * Reset status to Not Started and clear file_drive_url (for re-upload)
     */
    public function resetFile($id) {
        $user = AuthMiddleware::authenticate();

        $checkQuery = "SELECT * FROM contents WHERE id = :id";
        $checkStmt = $this->conn->prepare($checkQuery);
        $checkStmt->bindParam(':id', $id);
        $checkStmt->execute();

        if ($checkStmt->rowCount() === 0) {
            Response::error("Konten tidak ditemukan", 404);
        }
        $content = $checkStmt->fetch(PDO::FETCH_ASSOC);

        // Only PIC or Kadiv can reset
        if (intval($content['pic_id']) !== intval($user->id) && $user->role !== 'kadiv') {
            Response::error("Hanya PIC yang ditugaskan yang boleh menghapus file", 403);
        }

        $query = "UPDATE contents SET status = 'Not Started', file_drive_url = NULL WHERE id = :id";
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':id', $id);

        if ($stmt->execute()) {
            \Helpers\ActivityLogger::log($user->id, 'Hapus File Konten', "Menghapus file hasil kerja untuk konten '{$content['topic']}'.");
            Response::success("File berhasil dihapus, status dikembalikan ke Not Started");
        } else {
            Response::error("Gagal menghapus file", 500);
        }
    }
}
?>
