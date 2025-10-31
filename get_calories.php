<?php
// get_calories.php
// Recibe GET o POST: usuario, date (YYYY-MM-DD opcional)
// Devuelve JSON: total del día y entradas

header('Content-Type: application/json; charset=utf-8');

$method = $_SERVER['REQUEST_METHOD'];
if ($method === 'POST') {
    $usuario = isset($_POST['usuario']) ? trim($_POST['usuario']) : '';
    $date = isset($_POST['date']) ? trim($_POST['date']) : date('Y-m-d');
} else {
    $usuario = isset($_GET['usuario']) ? trim($_GET['usuario']) : '';
    $date = isset($_GET['date']) ? trim($_GET['date']) : date('Y-m-d');
}

if ($usuario === '') {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'usuario es requerido']);
    exit();
}

$usuario = preg_replace('/[^a-zA-Z0-9_\-]/', '', $usuario);
if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
    $date = date('Y-m-d');
}

$dir = __DIR__ . DIRECTORY_SEPARATOR . 'data';
$file = $dir . DIRECTORY_SEPARATOR . 'calories.csv';

if (!file_exists($file)) {
    echo json_encode(['success' => true, 'total' => 0, 'entries' => []]);
    exit();
}

$fp = fopen($file, 'r');
if (!$fp) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'No se puede leer archivo']);
    exit();
}

$entries = [];
$total = 0.0;
while (($row = fgetcsv($fp)) !== false) {
    if (count($row) < 3) continue;
    list($u, $d, $c) = $row;
    if ($u === $usuario && $d === $date) {
        $entries[] = ['usuario' => $u, 'date' => $d, 'calories' => floatval($c)];
        $total += floatval($c);
    }
}
fclose($fp);

echo json_encode(['success' => true, 'total' => $total, 'entries' => $entries]);

?>