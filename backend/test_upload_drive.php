<?php
require_once __DIR__ . '/vendor/autoload.php';

echo "=== Testing Resumable Upload ===\n\n";

$credFile = __DIR__ . '/credentials.json';
$client = new Google\Client();
$client->setAuthConfig($credFile);
$client->addScope(Google\Service\Drive::DRIVE);
$service = new Google\Service\Drive($client);

// Create test file
$testFile = __DIR__ . '/test_img.txt';
file_put_contents($testFile, 'Test file content from CP Kominfo - ' . date('Y-m-d H:i:s'));

$folderId = '1loi9fCX5xK_djBjQsJPwTGDHGfZELlOZ';

try {
    $fileMetadata = new Google\Service\Drive\DriveFile([
        'name' => 'test_upload_' . time() . '.txt',
        'parents' => [$folderId]
    ]);

    $fileSize = filesize($testFile);

    $client->setDefer(true);
    $request = $service->files->create($fileMetadata, [
        'fields' => 'id, name, webViewLink',
        'supportsAllDrives' => true
    ]);

    $chunkSize = 5 * 1024 * 1024;
    $media = new Google\Http\MediaFileUpload($client, $request, 'text/plain', null, true, $chunkSize);
    $media->setFileSize($fileSize);

    $status = false;
    $handle = fopen($testFile, "rb");
    while (!$status && !feof($handle)) {
        $chunk = fread($handle, $chunkSize);
        $status = $media->nextChunk($chunk);
    }
    fclose($handle);
    $client->setDefer(false);

    echo "✓ UPLOAD BERHASIL!\n";
    echo "  - Name: " . $status->getName() . "\n";
    echo "  - ID: " . $status->getId() . "\n";
    echo "  - URL: " . ($status->getWebViewLink() ?: 'https://drive.google.com/file/d/' . $status->getId() . '/view') . "\n";

    unlink($testFile);
} catch (Exception $e) {
    echo "❌ ERROR: " . $e->getMessage() . "\n";
    if (file_exists($testFile)) unlink($testFile);
}
