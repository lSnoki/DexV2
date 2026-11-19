<?php
$id = $_GET['id'] ?? null;
$idValide = is_string($id) && preg_match('/^[a-z0-9-]{1,30}$/', $id);

if (!$idValide) {
    http_response_code(404);
    $titrePage = 'Page introuvable';
    include 'Includes/header.php';
    include '404.php';
    include 'Includes/footer.php';
    exit; 
}

$titrePage = 'Travail';
include 'Includes/header.php';
?>
    <div id="app" data-travail="<?= htmlspecialchars($id) ?>"></div>
    <script type="module" src="../js/travail.js"></script>
<?php include 'Includes/footer.php'; ?>
