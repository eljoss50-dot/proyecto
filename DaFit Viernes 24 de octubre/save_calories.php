<?php
// save_calories.php
// Recibe POST: usuario, date (YYYY-MM-DD opcional), calories (número)
// Almacena en data/calories.csv: usuario,date,calories,timestamp

header('Content-Type: application/json; charset=utf-8');

// Validar método
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Método no permitido']);
    exit();
}

$usuario = isset($_POST['usuario']) ? trim($_POST['usuario']) : '';
$calories = isset($_POST['calories']) ? trim($_POST['calories']) : '';
$date = isset($_POST['date']) ? trim($_POST['date']) : date('Y-m-d');

if ($usuario === '' || $calories === '') {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'usuario y calories son requeridos']);
    exit();
}

// Normalizar y validar
$usuario = preg_replace('/[^a-zA-Z0-9_\-]/', '', $usuario);
if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
    $date = date('Y-m-d');
}
if (!is_numeric($calories)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'calories debe ser numérico']);
    exit();
}
$calories = floatval($calories);

$dir = __DIR__ . DIRECTORY_SEPARATOR . 'data';
$file = $dir . DIRECTORY_SEPARATOR . 'calories.csv';

// Asegurar que existe el directorio
if (!is_dir($dir)) {
    mkdir($dir, 0755, true);
}

$timestamp = time();
$line = [$usuario, $date, $calories, $timestamp];

// Escribir con bloqueo
$fp = fopen($file, 'a');
if (!$fp) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'No se puede abrir archivo para escribir']);
    exit();
}
if (flock($fp, LOCK_EX)) {
    fputcsv($fp, $line);
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);
    echo json_encode(['success' => true, 'message' => 'Guardado', 'data' => ['usuario' => $usuario, 'date' => $date, 'calories' => $calories]]);
    exit();
} else {
    fclose($fp);
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'No se pudo bloquear archivo']);
    exit();
}

?>