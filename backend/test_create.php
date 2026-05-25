<?php
$loginData = json_encode(['username' => 'kadiv_ahmad', 'password' => 'password']);
$ch = curl_init('http://localhost/cp-kominfo/backend/api/auth/login');
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_POSTFIELDS, $loginData);
curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
$resp = curl_exec($ch);
$decoded = json_decode($resp);

if (!isset($decoded->data->token)) {
    echo "Login failed: " . $resp;
    exit;
}

$token = $decoded->data->token;
echo "Token: $token\n";

$userData = json_encode(['nama' => 'Test User', 'username' => 'test_user', 'role' => 'minbi']);
$ch2 = curl_init('http://localhost/cp-kominfo/backend/api/users');
curl_setopt($ch2, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch2, CURLOPT_POSTFIELDS, $userData);
curl_setopt($ch2, CURLOPT_HTTPHEADER, [
    'Content-Type: application/json',
    'Authorization: Bearer ' . $token
]);
$resp2 = curl_exec($ch2);
echo "Create User Response: " . $resp2;
?>
