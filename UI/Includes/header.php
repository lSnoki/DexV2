<?php
$titrePage = $titrePage ?? 'Dex';
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= htmlspecialchars($titrePage) ?> | Dex</title>
    <link rel="stylesheet" href="style.css">
</head>
<body>
    <header class="dex">
        <a class="logo" href="index.php">DEX</a>
        <nav>
            <a href="index.php">Accueil</a>
            <a href="admin.php">Administration</a>
        </nav>
    </header>
    <main>
