<?php
require_once __DIR__ . '/vendor/autoload.php';

use Config\Database;

try {
    $db = new Database();
    $conn = $db->getConnection();
    
    // Create activity_logs table
    $sql = "CREATE TABLE IF NOT EXISTS `activity_logs` (
        `id` int(11) NOT NULL AUTO_INCREMENT,
        `user_id` int(11) NOT NULL,
        `action` varchar(255) NOT NULL,
        `details` text DEFAULT NULL,
        `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
        PRIMARY KEY (`id`),
        FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;";
    
    $conn->exec($sql);
    echo "Database updated successfully: activity_logs table created.\n";
} catch (\PDOException $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
?>
