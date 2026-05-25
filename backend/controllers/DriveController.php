<?php
namespace Controllers;

use Helpers\GoogleDriveService;
use Helpers\Response;
use Middleware\AuthMiddleware;
use Config\Database;
use PDO;

class DriveController {
    private $conn;

    public function __construct() {
        $db = new Database();
        $this->conn = $db->getConnection();
    }

    /**
     * GET /api/auth/google — Redirect to Google OAuth consent
     */
    public function redirectToGoogle() {
        AuthMiddleware::authorizeRole(['kadiv']); // Only Kadiv can connect
        $url = GoogleDriveService::getAuthUrl();
        Response::success("Redirect ke URL ini", ['url' => $url]);
    }

    /**
     * GET /api/auth/google/callback — Handle OAuth callback
     */
    public function handleGoogleCallback() {
        $code = isset($_GET['code']) ? $_GET['code'] : null;
        if (!$code) {
            echo "<h2 style='color:red'>Error: Kode otorisasi tidak ditemukan</h2>";
            return;
        }

        try {
            GoogleDriveService::handleCallback($code);
            // Show success page that auto-closes
            echo "<!DOCTYPE html><html><head><title>Berhasil!</title></head><body style='font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;background:#0B0E14;color:white;flex-direction:column'>";
            echo "<div style='text-align:center;padding:40px;background:rgba(255,255,255,0.05);border-radius:20px;border:1px solid rgba(255,255,255,0.1)'>";
            echo "<h1 style='color:#10b981'>✅ Google Drive Terhubung!</h1>";
            echo "<p style='color:#94a3b8'>Akun Gmail Kominfo berhasil dihubungkan.</p>";
            echo "<p style='color:#94a3b8'>Anda bisa menutup halaman ini dan kembali ke dashboard.</p>";
            echo "</div></body></html>";
        } catch (\Exception $e) {
            echo "<h2 style='color:red'>Error: " . $e->getMessage() . "</h2>";
        }
    }

    /**
     * GET /api/drive/status — Check if Drive is connected
     */
    public function getDriveStatus() {
        AuthMiddleware::authenticate();
        try {
            $drive = new GoogleDriveService();
            $connected = $drive->isConnected();
            Response::success("Status Google Drive", ['connected' => $connected]);
        } catch (\Exception $e) {
            Response::success("Status Google Drive", ['connected' => false]);
        }
    }

    /**
     * GET /api/drive/folders
     */
    public function listFolders() {
        $user = AuthMiddleware::authenticate();
        $parentId = isset($_GET['parent_id']) ? $_GET['parent_id'] : null;
        if (!$parentId) {
            $parentId = GoogleDriveService::getRootFolderByRole($user->role);
        }

        try {
            $driveService = new GoogleDriveService();
            $folders = $driveService->listFolders($parentId);
            Response::success("Berhasil", ['parent_id' => $parentId, 'folders' => $folders]);
        } catch (\Exception $e) {
            Response::error("Gagal memuat folder: " . $e->getMessage(), 500);
        }
    }

    /**
     * POST /api/drive/folders
     */
    public function createFolder() {
        AuthMiddleware::authenticate();
        $data = json_decode(file_get_contents("php://input"));
        if (!isset($data->name) || !isset($data->parent_id)) {
            Response::error("Nama folder dan parent_id diperlukan", 400);
        }
        try {
            $driveService = new GoogleDriveService();
            $folder = $driveService->createFolder($data->name, $data->parent_id);
            Response::success("Folder berhasil dibuat", $folder, 201);
        } catch (\Exception $e) {
            Response::error("Gagal membuat folder: " . $e->getMessage(), 500);
        }
    }

    /**
     * POST /api/contents/{id}/upload
     */
    public function uploadFile($contentId) {
        $user = AuthMiddleware::authenticate();

        $query = "SELECT * FROM contents WHERE id = :id";
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':id', $contentId);
        $stmt->execute();

        if ($stmt->rowCount() === 0) {
            Response::error("Konten tidak ditemukan", 404);
        }
        $content = $stmt->fetch(PDO::FETCH_ASSOC);

        if (intval($content['pic_id']) !== intval($user->id) && $user->role !== 'kadiv') {
            Response::error("Hanya PIC yang ditugaskan yang boleh upload", 403);
        }

        if (!isset($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
            Response::error("File tidak valid", 400);
        }

        $folderId = isset($_POST['folder_id']) ? $_POST['folder_id'] : GoogleDriveService::getRootFolderByRole($user->role);
        $file = $_FILES['file'];

        if ($file['size'] > 50 * 1024 * 1024) {
            Response::error("Ukuran file maksimal 50MB", 400);
        }

        try {
            $driveService = new GoogleDriveService();
            $result = $driveService->uploadFile($file['tmp_name'], $file['name'], $file['type'], $folderId);

            $updateQuery = "UPDATE contents SET status = 'Completed', file_drive_url = :url WHERE id = :id";
            $updateStmt = $this->conn->prepare($updateQuery);
            $driveUrl = $result['url'];
            $updateStmt->bindParam(':url', $driveUrl);
            $updateStmt->bindParam(':id', $contentId);
            $updateStmt->execute();

            \Helpers\ActivityLogger::log($user->id, 'Upload File', "Mengunggah file hasil kerja '{$file['name']}' ke Google Drive untuk konten '{$content['topic']}'.");

            Response::success("File berhasil diupload ke Google Drive", $result);
        } catch (\Exception $e) {
            Response::error("Gagal upload: " . $e->getMessage(), 500);
        }
    }
}
?>
