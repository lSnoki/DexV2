import { Router } from 'express';
import pool from '../../db.js';
import { verifierJeton } from './auth.js';

const router = Router();


async function validate(req, mode) {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    const dateTimeRegex = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}$/;
    const { titre, description, type, disponible, remise, ouvert, debut, fin } = req.body ?? {};

    if (mode === "travail") {
        const isValidDispoStr = typeof disponible === "string" && dateRegex.test(disponible);
        const isValidRemiseStr = typeof remise === "string" && dateTimeRegex.test(remise);

        let [y, m, d] = isValidDispoStr ? disponible.split("-").map(Number) : [];
        let dateObj = isValidDispoStr ? new Date(Date.UTC(y, m - 1, d)) : null;
        let expected = [y, m - 1, d];
        let actual = dateObj ? [dateObj.getUTCFullYear(), dateObj.getUTCMonth(), dateObj.getUTCDate()] : [];
        const dispoTime = dateObj ? dateObj.getTime() : NaN;

        let [datePart, timePart] = isValidRemiseStr ? remise.trim().split(/[ T]/) : [];
        [y, m, d] = datePart ? datePart.split("-").map(Number) : [];
        const [h, min, s] = timePart ? timePart.split(":").map(Number) : [];
        dateObj = isValidRemiseStr ? new Date(Date.UTC(y, m - 1, d, h, min, s)) : null;
        const expectedRemise = [y, m - 1, d, h, min, s];
        const actualRemise = dateObj
            ? [
                dateObj.getUTCFullYear(),
                dateObj.getUTCMonth(),
                dateObj.getUTCDate(),
                dateObj.getUTCHours(),
                dateObj.getUTCMinutes(),
                dateObj.getUTCSeconds(),
            ]
            : [];
        const remiseTime = dateObj ? dateObj.getTime() : NaN;

        if (typeof titre !== "string" || titre.trim() === "" || titre.length > 150) {
            return -1;
        }
        if (typeof description !== "string" || description.trim() === "") {
            return -1;
        }
        if (type !== "individuel" && type !== "equipe") {
            return -1;
        }
        if (typeof ouvert !== "boolean") {
            return -1;
        }
        if (!isValidDispoStr || expected.some((val, idx) => val !== actual[idx])) {
            return -1;
        }
        if (!isValidRemiseStr || expectedRemise.some((val, idx) => val !== actualRemise[idx])) {
            return -1;
        }
        if (remiseTime <= dispoTime) {
            return -1;
        }

        return 1;
    }

    if (mode === "creneau") {
        const isValidDebutStr = typeof debut === "string" && dateTimeRegex.test(debut);
        const isValidFinStr = typeof fin === "string" && dateTimeRegex.test(fin);

        let [datePart, timePart] = isValidDebutStr ? debut.trim().split(/[ T]/) : [];
        let [y, m, d] = datePart ? datePart.split("-").map(Number) : [];
        let [h, min, s] = timePart ? timePart.split(":").map(Number) : [];
        let dateObj = isValidDebutStr ? new Date(Date.UTC(y, m - 1, d, h, min, s)) : null;
        let expected = [y, m - 1, d, h, min, s];
        let actual = dateObj
            ? [
                dateObj.getUTCFullYear(),
                dateObj.getUTCMonth(),
                dateObj.getUTCDate(),
                dateObj.getUTCHours(),
                dateObj.getUTCMinutes(),
                dateObj.getUTCSeconds(),
            ]
            : [];
        const debutTime = dateObj ? dateObj.getTime() : NaN;

        [datePart, timePart] = isValidFinStr ? fin.trim().split(/[ T]/) : [];
        [y, m, d] = datePart ? datePart.split("-").map(Number) : [];
        const [fh, fmin, fs] = timePart ? timePart.split(":").map(Number) : [];
        dateObj = isValidFinStr ? new Date(Date.UTC(y, m - 1, d, fh, fmin, fs)) : null;
        const expectedFin = [y, m - 1, d, fh, fmin, fs];
        const actualFin = dateObj
            ? [
                dateObj.getUTCFullYear(),
                dateObj.getUTCMonth(),
                dateObj.getUTCDate(),
                dateObj.getUTCHours(),
                dateObj.getUTCMinutes(),
                dateObj.getUTCSeconds(),
            ]
            : [];
        const finTime = dateObj ? dateObj.getTime() : NaN;

        if (!isValidDebutStr || expected.some((val, idx) => val !== actual[idx])) {
            return -1;
        }
        if (!isValidFinStr || expectedFin.some((val, idx) => val !== actualFin[idx])) {
            return -1;
        }
        if (finTime <= debutTime) {
            return -1;
        }

        return 1;
    }
}

async function trouverTravail(travailId) {
    const [lignes] = await pool.query(
        "SELECT t.*, c.utilisateur_id FROM travaux t JOIN cours c ON c.id = t.cours_id WHERE t.id = ?",
        [travailId]
    );
    return lignes[0] ?? null;
}

async function trouverCreneau(creneauId) {
    const [lignes] = await pool.query(
        "SELECT cr.*, c.utilisateur_id FROM creneaux cr " +
        "JOIN travaux t ON t.id = cr.travail_id JOIN cours c ON c.id = t.cours_id WHERE cr.id = ?",
        [creneauId]
    );
    return lignes[0] ?? null;
}

async function prochainIdCreneau(travailId) {
    const [existants] = await pool.query("SELECT id FROM creneaux WHERE travail_id = ?", [travailId]);
    const ids = existants.map((c) => c.id);
    for (let n = 1; n <= 99; n++) {
        const candidat = travailId + "-" + String(n).padStart(2, "0");
        if (!ids.includes(candidat)) {
            return candidat;
        }
    }
    return null;
}

router.get("/admin/travaux", verifierJeton, async (req, res) => {
    try {
        const [travaux] = await pool.query(
            "SELECT t.*, c.titre AS cours_titre FROM travaux t JOIN cours c ON c.id = t.cours_id " +
            "WHERE c.utilisateur_id = ? ORDER BY t.id",
            [req.utilisateur.id]
        );
        return res.json(travaux);
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreurs: ["Erreur interne du serveur"] });
    }
});


router.put("/travaux/:id", verifierJeton, async (req, res) => {
    try {
        const travail = await trouverTravail(req.params.id);
        if (!travail) {
            return res.status(404).json({ erreurs: ["Travail introuvable."] });
        }
        if (travail.utilisateur_id !== req.utilisateur.id) {
            return res.status(403).json({ erreurs: ["Ce travail appartient au cours d'un autre enseignant."] });
        }
        if (await validate(req, "travail") === -1) {
            return res.status(400).json({ erreurs: [
                "Données invalides : titre (150 max) et description non vides, type individuel/equipe, " +
                "disponible (AAAA-MM-JJ), remise (AAAA-MM-JJ HH:MM:SS) postérieure à disponible, ouvert booléen."
            ] });
        }

        const { titre, description, type, disponible, remise, ouvert } = req.body;
        await pool.query(
            "UPDATE travaux SET titre = ?, description = ?, type = ?, disponible = ?, remise = ?, ouvert = ? WHERE id = ?",
            [titre, description, type, disponible, remise, ouvert, req.params.id]
        );
        res.status(204).end();
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreurs: ["Erreur interne du serveur"] });
    }
});


router.post("/travaux/:id/creneaux", verifierJeton, async (req, res) => {
    try {
        const travail = await trouverTravail(req.params.id);
        if (!travail) {
            return res.status(404).json({ erreurs: ["Travail introuvable."] });
        }
        if (travail.utilisateur_id !== req.utilisateur.id) {
            return res.status(403).json({ erreurs: ["Ce travail appartient au cours d'un autre enseignant."] });
        }
        if (await validate(req, "creneau") === -1) {
            return res.status(400).json({ erreurs: [
                "Données invalides : debut et fin doivent être des dates et heures valides (AAAA-MM-JJ HH:MM:SS) et fin doit être postérieure à debut."
            ] });
        }

        const id = await prochainIdCreneau(req.params.id);
        if (id === null) {
            return res.status(409).json({ erreurs: ["Ce travail a déjà 99 créneaux."] });
        }

        const { debut, fin } = req.body;
        await pool.query("INSERT INTO creneaux (id, travail_id, debut, fin) VALUES (?, ?, ?, ?)", [id, req.params.id, debut, fin]);
        res.status(201).json({ id, travail_id: req.params.id, debut, fin });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreurs: ["Erreur interne du serveur"] });
    }
});

router.put("/creneaux/:id", verifierJeton, async (req, res) => {
    try {
        const creneau = await trouverCreneau(req.params.id);
        if (!creneau) {
            return res.status(404).json({ erreurs: ["Créneau introuvable."] });
        }
        if (creneau.utilisateur_id !== req.utilisateur.id) {
            return res.status(403).json({ erreurs: ["Ce créneau appartient au cours d'un autre enseignant."] });
        }
        if (await validate(req, "creneau") === -1) {
            return res.status(400).json({ erreurs: [
                "Données invalides : debut et fin doivent être des dates et heures valides (AAAA-MM-JJ HH:MM:SS) et fin doit être plus tard que debut."
            ] });
        }

        const { debut, fin } = req.body;
        await pool.query("UPDATE creneaux SET debut = ?, fin = ? WHERE id = ?", [debut, fin, req.params.id]);
        res.status(204).end();
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreurs: ["Erreur interne du serveur"] });
    }
});


router.delete("/creneaux/:id", verifierJeton, async (req, res) => {
    try {
        const creneau = await trouverCreneau(req.params.id);
        if (!creneau) {
            return res.status(404).json({ erreurs: ["Créneau introuvable."] });
        }
        if (creneau.utilisateur_id !== req.utilisateur.id) {
            return res.status(403).json({ erreurs: ["Ce créneau appartient au cours d'un autre enseignant."] });
        }

        await pool.query("DELETE FROM creneaux WHERE id = ?", [req.params.id]);
        res.status(204).end();
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreurs: ["Erreur interne du serveur"] });
    }
});

export default router;
