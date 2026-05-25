<?php
namespace Helpers;

use Config\Database;

class ActivityLogger {
    public static function log($userId, $action, $details = null) {
        try {
            $db = new Database();
            $conn = $db->getConnection();
            
            $query = "INSERT INTO activity_logs (user_id, action, details) VALUES (:user_id, :action, :details)";
            $stmt = $conn->prepare($query);
            
            $stmt->bindParam(':user_id', $userId);
            $stmt->bindParam(':action', $action);
            $stmt->bindParam(':details', $details);
            
            $stmt->execute();
        } catch (\Exception $e) {
            // Silently log error to system log to ensure main request is not halted
            error_log("ActivityLogger Error: " . $e->getMessage());
        }
    }
}
?>
