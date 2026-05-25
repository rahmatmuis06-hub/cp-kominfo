<?php
namespace Helpers;

use Google\Client;
use Google\Service\Drive;
use Google\Service\Drive\DriveFile;
use Config\Database;
use PDO;

class GoogleDriveService {
    private $service;
    private $conn;

    const REDIRECT_URI = 'http://localhost/cp-kominfo/backend/api/auth/google/callback';

    const FOLDER_DESAIN = '1loi9fCX5xK_djBjQsJPwTGDHGfZELlOZ';
    const FOLDER_VIDEO  = '1U86cbUTleuKzP8sEBBNfqlic4UJ28i6O';

    private static function initEnv() {
        if (getenv('GOOGLE_CLIENT_ID') === false || getenv('GOOGLE_CLIENT_SECRET') === false) {
            $envPath = dirname(__DIR__) . '/.env';
            if (file_exists($envPath)) {
                $lines = file($envPath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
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
        }
    }

    public function __construct() {
        self::initEnv();
        $db = new Database();
        $this->conn = $db->getConnection();

        $client = new Client();
        $client->setClientId(getenv('GOOGLE_CLIENT_ID'));
        $client->setClientSecret(getenv('GOOGLE_CLIENT_SECRET'));
        $client->setRedirectUri(self::REDIRECT_URI);
        $client->addScope(Drive::DRIVE);
        $client->setAccessType('offline');
        $client->setPrompt('consent');

        // Load saved token
        $token = $this->getSavedToken();
        if ($token) {
            $client->setAccessToken($token);
            if ($client->isAccessTokenExpired()) {
                $refreshToken = $client->getRefreshToken();
                if ($refreshToken) {
                    $client->fetchAccessTokenWithRefreshToken($refreshToken);
                    $this->saveToken($client->getAccessToken());
                }
            }
        }

        $this->service = new Drive($client);
    }

    public static function getAuthUrl() {
        self::initEnv();
        $client = new Client();
        $client->setClientId(getenv('GOOGLE_CLIENT_ID'));
        $client->setClientSecret(getenv('GOOGLE_CLIENT_SECRET'));
        $client->setRedirectUri(self::REDIRECT_URI);
        $client->addScope(Drive::DRIVE);
        $client->setAccessType('offline');
        $client->setPrompt('consent');
        return $client->createAuthUrl();
    }

    public static function handleCallback($code) {
        self::initEnv();
        $client = new Client();
        $client->setClientId(getenv('GOOGLE_CLIENT_ID'));
        $client->setClientSecret(getenv('GOOGLE_CLIENT_SECRET'));
        $client->setRedirectUri(self::REDIRECT_URI);
        $token = $client->fetchAccessTokenWithAuthCode($code);

        if (isset($token['error'])) {
            throw new \Exception('Google OAuth Error: ' . $token['error_description']);
        }

        // Save token to database
        $db = new Database();
        $conn = $db->getConnection();
        $tokenJson = json_encode($token);

        $check = $conn->prepare("SELECT id FROM settings WHERE setting_key = 'google_drive_token'");
        $check->execute();
        if ($check->rowCount() > 0) {
            $stmt = $conn->prepare("UPDATE settings SET setting_value = :val WHERE setting_key = 'google_drive_token'");
        } else {
            $stmt = $conn->prepare("INSERT INTO settings (setting_key, setting_value) VALUES ('google_drive_token', :val)");
        }
        $stmt->bindParam(':val', $tokenJson);
        $stmt->execute();

        return $token;
    }

    public function isConnected() {
        $token = $this->getSavedToken();
        return $token !== null;
    }

    private function getSavedToken() {
        $stmt = $this->conn->prepare("SELECT setting_value FROM settings WHERE setting_key = 'google_drive_token'");
        $stmt->execute();
        if ($stmt->rowCount() > 0) {
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            return json_decode($row['setting_value'], true);
        }
        return null;
    }

    private function saveToken($token) {
        $tokenJson = json_encode($token);
        $stmt = $this->conn->prepare("UPDATE settings SET setting_value = :val WHERE setting_key = 'google_drive_token'");
        $stmt->bindParam(':val', $tokenJson);
        $stmt->execute();
    }

    public static function getRootFolderByRole($role) {
        if ($role === 'desain') return self::FOLDER_DESAIN;
        if ($role === 'fotovideo') return self::FOLDER_VIDEO;
        return self::FOLDER_DESAIN;
    }

    public function listFolders($parentId) {
        $query = "'{$parentId}' in parents AND mimeType = 'application/vnd.google-apps.folder' AND trashed = false";
        $results = $this->service->files->listFiles([
            'q' => $query,
            'fields' => 'files(id, name)',
            'orderBy' => 'name',
            'pageSize' => 100
        ]);
        $folders = [];
        foreach ($results->getFiles() as $file) {
            $folders[] = ['id' => $file->getId(), 'name' => $file->getName()];
        }
        return $folders;
    }

    public function createFolder($name, $parentId) {
        $fileMetadata = new DriveFile([
            'name' => $name,
            'mimeType' => 'application/vnd.google-apps.folder',
            'parents' => [$parentId]
        ]);
        $folder = $this->service->files->create($fileMetadata, ['fields' => 'id, name']);
        return ['id' => $folder->getId(), 'name' => $folder->getName()];
    }

    public function uploadFile($filePath, $fileName, $mimeType, $folderId) {
        $fileMetadata = new DriveFile([
            'name' => $fileName,
            'parents' => [$folderId]
        ]);

        $content = file_get_contents($filePath);

        $file = $this->service->files->create($fileMetadata, [
            'data' => $content,
            'mimeType' => $mimeType,
            'uploadType' => 'multipart',
            'fields' => 'id, name, webViewLink'
        ]);

        // Make viewable by anyone with link
        try {
            $permission = new \Google\Service\Drive\Permission([
                'type' => 'anyone',
                'role' => 'reader',
            ]);
            $this->service->permissions->create($file->getId(), $permission);
        } catch (\Exception $e) {
            // Non-critical
        }

        return [
            'id' => $file->getId(),
            'name' => $file->getName(),
            'url' => $file->getWebViewLink() ?: 'https://drive.google.com/file/d/' . $file->getId() . '/view'
        ];
    }
}
?>
