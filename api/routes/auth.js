import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import pool from '../../db.js';

const router = Router();


const DUREE_JETON = 180 * 60 * 1000;

const jetons = new Map();

export function verifierJeton(req, res, next) {
    const header = req.header("Authorization") || "";
    const [type, jeton] = header.split(" ");
    const session = type === "Bearer" && jeton ? jetons.get(jeton) : undefined;

    if (!session) {
        return res.status(401).json({ erreurs: ["Jeton absent ou invalide."] });
    }
    if (session.expiration < Date.now()) {
        jetons.delete(jeton);
        return res.status(401).json({ erreurs: ["Jeton expiré."] });
    }

    req.utilisateur = { id: session.utilisateurId };
    req.jeton = jeton;
    next();
}

router.post("/connexion", async (req, res) => {
    try {
        const { identifiant, motDePasse } = req.body ?? {};

        if (typeof identifiant !== "string" || identifiant.trim() === "" ||
            typeof motDePasse !== "string" || motDePasse === "") {
            return res.status(400).json({ erreurs: ["L'identifiant et le mot de passe sont obligatoires."] });
        }

        const [utilisateurs] = await pool.query("SELECT * FROM utilisateurs WHERE identifiant = ?", [identifiant]);
        const utilisateur = utilisateurs[0];

        const valide = utilisateur && await bcrypt.compare(motDePasse, utilisateur.mot_de_passe_hache);
        if (!valide) {
            return res.status(401).json({ erreurs: ["Identifiant ou mot de passe incorrect."] });
        }

        const jeton = randomUUID();
        jetons.set(jeton, { utilisateurId: utilisateur.id, expiration: Date.now() + DUREE_JETON });

        res.json({ jeton, nom: utilisateur.nom });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreurs: ["Erreur interne du serveur"] });
    }
});

router.post("/deconnexion", verifierJeton, (req, res) => {
    jetons.delete(req.jeton);
    res.status(204).end();
});

export default router;
