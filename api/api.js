export const URL_API = "http://localhost:3000/api";

export class ErreurApi extends Error {
  constructor(status, erreurs) {
    super(erreurs.join(" "));
    this.status = status;
    this.erreurs = erreurs;
  }
}

export function getJeton() {
  return sessionStorage.getItem("jeton");
}
export function setJeton(jeton) {
  sessionStorage.setItem("jeton", jeton);
}
export function effacerJeton() {
  sessionStorage.removeItem("jeton");
  sessionStorage.removeItem("nomEnseignant");
}


async function appeler(route, methode = "GET", body = undefined) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (getJeton()) headers["Authorization"] = "Bearer " + getJeton();

  let reponse;
  try {
    reponse = await fetch(URL_API + route, {
      method: methode,
      headers: headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    throw new ErreurApi(0, ["Impossible de joindre l'API. Est-elle démarrée ?"]);
  }

  if (reponse.status === 204) return null;

  const donnees = await reponse.json().catch(() => null);
  if (!reponse.ok) {
    throw new ErreurApi(reponse.status, donnees?.erreurs ?? ["Erreur inconnue."]);
  }
  return donnees;
}

// ---------- Routes publiques ----------
export const getCours = () => appeler("/cours");
export const getTravaux = (coursId = "") =>
  appeler("/travaux" + (coursId ? "?cours=" + encodeURIComponent(coursId) : ""));
export const getTravail = (id) => appeler("/travaux/" + encodeURIComponent(id));
export const getDisponibilites = (id) => appeler("/travaux/" + encodeURIComponent(id) + "/disponibilites");
export const enregistrerDisponibilites = (id, matricule, nom, creneaux) =>
  appeler("/travaux/" + encodeURIComponent(id) + "/disponibilites/" + encodeURIComponent(matricule), "PUT", { nom, creneaux });

// ---------- Connexion ----------
export const connexion = (identifiant, motDePasse) => appeler("/connexion", "POST", { identifiant, motDePasse });
export const deconnexion = () => appeler("/deconnexion", "POST");

// ---------- Routes protégées ----------
export const getTravauxAdmin = () => appeler("/admin/travaux");
export const modifierTravail = (id, travail) => appeler("/travaux/" + encodeURIComponent(id), "PUT", travail);
export const ajouterCreneau = (travailId, debut, fin) =>
  appeler("/travaux/" + encodeURIComponent(travailId) + "/creneaux", "POST", { debut, fin });
export const modifierCreneau = (id, debut, fin) => appeler("/creneaux/" + encodeURIComponent(id), "PUT", { debut, fin });
export const supprimerCreneau = (id) => appeler("/creneaux/" + encodeURIComponent(id), "DELETE");
