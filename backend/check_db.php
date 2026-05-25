<?php
$conn = new mysqli("127.0.0.1", "root", "", "cp_kominfo");
if ($conn->connect_error) {
  die("Connection failed: " . $conn->connect_error);
}
$result = $conn->query("SELECT id, username, password FROM users");
while($row = $result->fetch_assoc()) {
  echo "User: " . $row["username"] . " | Password: " . $row["password"] . "\n";
}
$conn->close();
?>
