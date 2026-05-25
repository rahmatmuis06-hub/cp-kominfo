<?php
require_once __DIR__ . '/vendor/autoload.php';

echo "=== Testing Google Drive Connection ===\n\n";

// 1. Check credentials.json
$credFile = __DIR__ . '/credentials.json';
if (!file_exists($credFile)) {
    die("ERROR: credentials.json TIDAK DITEMUKAN di: $credFile\n");
}
echo "✓ credentials.json ditemukan\n";

// 2. Read and check credentials
$creds = json_decode(file_get_contents($credFile), true);
if (!$creds) {
    die("ERROR: credentials.json TIDAK VALID (bukan JSON)\n");
}
echo "✓ credentials.json valid JSON\n";
echo "  - Type: " . ($creds['type'] ?? 'MISSING') . "\n";
echo "  - Client email: " . ($creds['client_email'] ?? 'MISSING') . "\n";
echo "  - Project: " . ($creds['project_id'] ?? 'MISSING') . "\n\n";

// 3. Try connecting to Google Drive
try {
    $client = new Google\Client();
    $client->setAuthConfig($credFile);
    $client->addScope(Google\Service\Drive::DRIVE);
    
    $service = new Google\Service\Drive($client);
    echo "✓ Google Client berhasil dibuat\n\n";
    
    // 4. Try listing folders
    $folderId = '1loi9fCX5xK_djBjQsJPwTGDHGfZELlOZ'; // Folder Desain
    echo "Mencoba baca folder Desain (ID: $folderId)...\n";
    
    $results = $service->files->listFiles([
        'q' => "'$folderId' in parents AND mimeType = 'application/vnd.google-apps.folder' AND trashed = false",
        'fields' => 'files(id, name)',
        'orderBy' => 'name',
        'supportsAllDrives' => true,
        'includeItemsFromAllDrives' => true
    ]);
    
    $files = $results->getFiles();
    echo "✓ BERHASIL! Ditemukan " . count($files) . " folder:\n";
    foreach ($files as $file) {
        echo "  📂 " . $file->getName() . " (ID: " . $file->getId() . ")\n";
    }
    
} catch (Exception $e) {
    echo "❌ ERROR: " . $e->getMessage() . "\n";
    echo "\nKemungkinan penyebab:\n";
    echo "1. Service Account belum di-share sebagai Editor di folder Drive\n";
    echo "2. Google Drive API belum di-enable di Google Cloud Console\n";
    echo "3. credentials.json bukan untuk Service Account\n";
}
