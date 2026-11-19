import express from 'express';
import cors from 'cors'; 
import routePublique from "./routes/routePublique.js";
import routePrivee from "./routes/routePrivee.js";
import auth from "./routes/auth.js";

const app = express();

app.use(express.json());
app.use(cors());

app.use('/api', routePublique);
app.use('/api', routePrivee);
app.use('/api', auth);

app.use((req, res) => {
  res.status(404).json({ erreurs: ['Ressource introuvable.'] });
});

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ erreurs: ["Le corps de la requête n'est pas du JSON valide."] });
  }
  console.error(err);
  res.status(500).json({ erreurs: ['Erreur interne du serveur.'] });
});

export default app;
