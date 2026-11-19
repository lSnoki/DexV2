Dex — TP2

Auteur : Ilyes

Présentation

Dex est un outil qui aide des étudiants à trouver le meilleur moment pour travailler ensemble. Chaque cours possède des travaux, chaque travail propose des créneaux, et les étudiants indiquent les créneaux où ils sont libres. Dex affiche pour chaque créneau combien d'étudiants sont disponibles (et lesquels) et met en évidence le ou les meilleurs moments.

Par rapport au TP1, le filtrage, l'enregistrement des réponses et la grille se font sans rechargement de page avec Vue.js, et un volet administration permet aux enseignants de gérer leurs travaux et leurs créneaux.

Architecture
Partie	Technologie	Adresse de développement
Base de données	MySQL (XAMPP), base DexAppBD	—
API	Node.js, Express, mysql2	http://localhost:3000/api
Site	PHP (Apache de XAMPP) : cadre HTML, routage et page 404, aucun accès à la BD	http://localhost/dex-tp2/site/
Interface	Vue.js 3 (par CDN) qui appelle l'API avec fetch	chargée par les pages PHP

L'API est la seule partie qui lit et écrit dans la base de données et elle valide toutes les données reçues.

Fonctionnalités

Étudiants

Liste des travaux ouverts, filtrable par cours (sans rechargement).
Page d'un travail : description, dates, créneaux, nombre d'étudiants disponibles par créneau et leurs noms, mise en évidence du ou des meilleurs créneaux.
Enregistrement des disponibilités (matricule, nom, créneaux cochés). Le matricule et le nom sont retenus dans localStorage : à la visite suivante, les champs sont préremplis et les créneaux déjà choisis sont cochés.
Un travail fermé n'accepte plus de réponse.

Enseignants (page d'administration)

Connexion par identifiant et mot de passe (jeton conservé dans sessionStorage).
Liste des travaux, ouverts et fermés, des cours de l'enseignant connecté.
Modification d'un travail : titre, description, type, dates, état ouvert ou fermé (le cours ne peut pas être changé).
Ajout, modification et suppression de créneaux. Avant une suppression, une confirmation indique le nombre de réponses qui seront supprimées.
Seul l'enseignant propriétaire d'un cours peut modifier ses travaux et ses créneaux.
Routes de l'API

Toutes les réponses sont en JSON (sauf les 204). En cas d'erreur : { "erreurs": ["Message 1", "Message 2"] }.

Méthode et chemin	Rôle
GET /api/cours	Liste des cours
GET /api/travaux?cours=<id>	Travaux ouverts (filtre optionnel)
GET /api/travaux/:id	Un travail et ses créneaux
GET /api/travaux/:id/disponibilites	Disponibilités agrégées par créneau
PUT /api/travaux/:id/disponibilites/:matricule	Remplace la réponse d'un étudiant
POST /api/connexion	Connexion, retourne un jeton
POST /api/deconnexion	Invalide le jeton
GET /api/admin/travaux	Travaux de l'enseignant connecté (protégée)
PUT /api/travaux/:id	Modifie un travail (protégée)
POST /api/travaux/:id/creneaux	Ajoute un créneau (protégée)
PUT /api/creneaux/:id	Modifie un créneau (protégée)
DELETE /api/creneaux/:id	Supprime un créneau et ses disponibilités (protégée)

Les routes protégées demandent l'en-tête Authorization: Bearer <jeton> et vérifient dans cet ordre : jeton (401), existence (404), propriétaire (403), données (400).

Installation

Prérequis : Node.js (version récente, pour --env-file), XAMPP (MySQL et Apache).

Démarrer MySQL et Apache dans XAMPP.
Installer les dépendances à la racine du projet :
npm install
Créer un fichier .env à la racine (il doit exister, le script start le lit) :
PORT=3000
Copier le site PHP (dossier UI et les fichiers js et api.js qu'il charge) dans le dossier d'Apache, par exemple C:\xampp\htdocs\dex-tp2\site\.
Exécution de init.sql

Le script crée la base DexAppBD, ses cinq tables (utilisateurs, cours, travaux, creneaux, disponibilites) et les données de départ. Il peut être relancé sans erreur ni doublon.

Automatique : l'API exécute init.sql à chaque démarrage.
Manuel : importer le fichier dans phpMyAdmin (onglet Importer) ou lancer mysql -u root < init.sql.
Démarrage de l'API
npm start

L'API écoute sur http://localhost:3000/api. Le site est ensuite accessible à http://localhost/dex-tp2/site/.

Comptes de démonstration
Identifiant	Mot de passe	Nom	Cours
prof	dex2026	Claire Dubois	420-245-AH, 420-248-AH
prof2	web2026	Marc Tremblay	420-244-AH, 420-253-AH

Les mots de passe sont conservés sous forme d'empreinte bcrypt dans la table utilisateurs.
