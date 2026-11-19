import mysql from 'mysql2/promise';
import { readFileSync } from 'node:fs';

const initSQL = readFileSync(new URL('init.sql', import.meta.url), 'utf8');

const configBD = {
  host: "localhost",
  user: "root",
  password: ""
};


let pool = mysql.createPool({
  ...configBD,
  database: "DexAppBD",
  dateStrings: true,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

export async function initDatabase() {
  const connexion = await mysql.createConnection({ ...configBD, multipleStatements: true });
  try {
    await connexion.query(initSQL);
  } finally {
    await connexion.end();
  }
  console.log("Database created and initialized successfully.");
}

export default pool;
