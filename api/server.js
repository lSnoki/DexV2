import app from './app.js';
import { initDatabase } from '../db.js';

const PORT = 3000;

export function verify(req) {
    
}

async function start() {
  try {
    await initDatabase();

    app.listen(PORT, () => {
      console.log(`API du catalogue : http://localhost:${PORT}/api`);
    });
  } catch (err) {
    console.error("Erreur critique au démarrage :", err);
    process.exit(1); 
  }
}

start();