import { Router } from 'express';
import pool from '../../db.js';

const router = Router();

router.get('/cours', async (req, res) => {
  try {
    const [cours] = await pool.query("SELECT * FROM cours ORDER BY id");
    res.json(cours);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erreurs: ["Erreur interne du serveur"] });
  }
});

router.get("/travaux", async (req, res) => {
  try {
    const [travaux] = await pool.query("SELECT * FROM travaux WHERE ouvert= 1 ORDER BY id");
    const cours = typeof req.query.cours === "string" ? req.query.cours.trim() : "";
    if (!cours) {
      return res.json(travaux);
    }
    const filtrees = travaux.filter(
      (b) => b.cours_id === cours
    );
    res.json(filtrees);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erreurs: ["Erreur interne du serveur"] });
  }

});

router.get('/travaux/:id', async (req, res) => {
  try {
    const [travaux] = await pool.query("SELECT * FROM travaux WHERE id = ?", [req.params.id]);
    if (travaux.length === 0) {
      return res.status(404).json({ erreurs: ["Travail introuvable."] });
    }
    const [creneaux] = await pool.query("SELECT * FROM creneaux WHERE travail_id = ? ORDER BY debut", [req.params.id]);
    res.json({ ...travaux[0], creneaux }); 
  } catch (err) {
    console.error(err);
    res.status(500).json({ erreurs: ["Erreur interne du serveur"] });
  }
});

router.get('/travaux/:id/disponibilites', async (req, res) => {
  try {
    const [travaux] = await pool.query("SELECT id FROM travaux WHERE id = ?", [req.params.id]);
    if (travaux.length === 0) {
      return res.status(404).json({ erreurs: ["Travail introuvable."] });
    }

    const [lignes] = await pool.query(
      "SELECT c.id AS creneau_id, d.matricule, d.nom FROM creneaux c LEFT JOIN disponibilites d ON d.creneau_id = c.id WHERE c.travail_id = ? ORDER BY c.debut, d.nom",
      [req.params.id]
    );

    const parCreneau = new Map();
    for (const ligne of lignes) {
      if (!parCreneau.has(ligne.creneau_id)) {
        parCreneau.set(ligne.creneau_id, { creneau_id: ligne.creneau_id, nombre: 0, noms: [], matricules: [] });
      }
      if (ligne.matricule !== null) { 
        const groupe = parCreneau.get(ligne.creneau_id);
        groupe.nombre++;
        groupe.noms.push(ligne.nom);
        groupe.matricules.push(ligne.matricule);
      }
    }
    res.json([...parCreneau.values()]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erreurs: ["Erreur interne du serveur"] });
  }
});


router.put('/travaux/:id/disponibilites/:matricule', async (req, res) => {
  let connexion;
  try {
    const { nom, creneaux } = req.body ?? {};
    const matricule = req.params.matricule;

    const [travaux] = await pool.query("SELECT * FROM travaux WHERE id = ?", [req.params.id]);
    if (travaux.length === 0) {
      return res.status(404).json({ erreurs: ["Travail introuvable."] });
    }
    if (!travaux[0].ouvert) {
      return res.status(409).json({ erreurs: ["Ce travail est fermé : impossible d'enregistrer une réponse."] });
    }

    const erreurs = [];
    if (matricule.trim() === "" || matricule.length > 20) {
      erreurs.push("Le matricule est obligatoire (20 caractères maximum).");
    }
    if (typeof nom !== "string" || nom.trim() === "" || nom.length > 100) {
      erreurs.push("Le nom est obligatoire (100 caractères maximum).");
    }
    if (!Array.isArray(creneaux) || creneaux.some((c) => typeof c !== "string")) {
      erreurs.push("Les créneaux doivent être un tableau d'identifiants.");
    } else {
      const [permis] = await pool.query("SELECT id FROM creneaux WHERE travail_id = ?", [req.params.id]);
      const idsPermis = permis.map((c) => c.id);
      if (creneaux.some((c) => !idsPermis.includes(c))) {
        erreurs.push("Un des créneaux n'appartient pas à ce travail.");
      }
    }
    if (erreurs.length > 0) {
      return res.status(400).json({ erreurs });
    }

   
    const choisis = [...new Set(creneaux)];

    connexion = await pool.getConnection();
    await connexion.beginTransaction();
    await connexion.query("DELETE FROM disponibilites WHERE travail_id = ? AND matricule = ?", [req.params.id, matricule]);
    if (choisis.length > 0) {
      const lignes = choisis.map((creneauId) => [req.params.id, creneauId, matricule, nom.trim()]);
      await connexion.query("INSERT INTO disponibilites (travail_id, creneau_id, matricule, nom) VALUES ?", [lignes]);
    }
    await connexion.commit();

    res.status(204).end();
  } catch (err) {
    if (connexion) await connexion.rollback();
    console.error(err);
    res.status(500).json({ erreurs: ["Erreur interne du serveur"] });
  } finally {
    if (connexion) connexion.release(); 
  }
});

export default router;
