import { createApp, ref, onMounted } from "https://unpkg.com/vue@3/dist/vue.esm-browser.prod.js";
import {
  getJeton, setJeton, effacerJeton, connexion, deconnexion, getTravauxAdmin, getTravail, getDisponibilites,
  modifierTravail, ajouterCreneau, modifierCreneau, supprimerCreneau,
} from "../api/api.js";

const versInput = (dateApi) => dateApi.replace(" ", "T").slice(0, 16);
const versApi = (valeurInput) => valeurInput.replace("T", " ") + (valeurInput.length === 16 ? ":00" : "");

createApp({
  setup() {
    const connecte = ref(!!getJeton());                      
    const nomEnseignant = ref(sessionStorage.getItem("nomEnseignant") ?? "");
    const identifiant = ref("");                              
    const motDePasse = ref("");
    const travaux = ref([]);                                 
    const form = ref(null);                                 
    const creneaux = ref([]);                                 
    const nouveau = ref({ debut: "", fin: "" });            
    const erreurs = ref([]);
    const message = ref("");

    function gererErreur(err) {
      if (err.status === 401 && connecte.value) {
        effacerJeton();
        connecte.value = false;
      }
      erreurs.value = err.erreurs ?? ["Erreur inattendue."];
    }

    async function chargerTravaux() {
      try {
        travaux.value = await getTravauxAdmin();
      } catch (err) {
        gererErreur(err);
      }
    }

    async function seConnecter() {
      erreurs.value = [];
      try {
        const reponse = await connexion(identifiant.value, motDePasse.value);
        setJeton(reponse.jeton);
        sessionStorage.setItem("nomEnseignant", reponse.nom);
        nomEnseignant.value = reponse.nom;
        motDePasse.value = "";
        connecte.value = true;
        await chargerTravaux();
      } catch (err) {
        gererErreur(err);
      }
    }

    async function seDeconnecter() {
      try {
        await deconnexion();
      } catch (err) {
      }
      effacerJeton();
      connecte.value = false;
      form.value = null;
      travaux.value = [];
    }

    async function chargerCreneaux(travailId) {
      const t = await getTravail(travailId);
      creneaux.value = t.creneaux.map((c) => ({ id: c.id, debut: versInput(c.debut), fin: versInput(c.fin) }));
    }

    async function choisir(t) {
      erreurs.value = [];
      message.value = "";
      form.value = {
        id: t.id,
        titre: t.titre,
        description: t.description,
        type: t.type,
        disponible: t.disponible,               
        remise: versInput(t.remise),
        ouvert: !!t.ouvert,                     
      };
      try {
        await chargerCreneaux(t.id);
      } catch (err) {
        gererErreur(err);
      }
    }

    async function enregistrerTravail() {
      erreurs.value = [];
      message.value = "";
      try {
        const f = form.value;
        await modifierTravail(f.id, {
          titre: f.titre, description: f.description, type: f.type,
          disponible: f.disponible, remise: versApi(f.remise), ouvert: f.ouvert,
        });
        message.value = "Travail enregistré.";
        await chargerTravaux();
      } catch (err) {
        gererErreur(err);
      }
    }

    async function ajouter() {
      erreurs.value = [];
      message.value = "";
      try {
        await ajouterCreneau(form.value.id, versApi(nouveau.value.debut), versApi(nouveau.value.fin));
        nouveau.value = { debut: "", fin: "" };
        await chargerCreneaux(form.value.id);
        message.value = "Créneau ajouté.";
      } catch (err) {
        gererErreur(err);
      }
    }

    async function modifier(c) {
      erreurs.value = [];
      message.value = "";
      try {
        await modifierCreneau(c.id, versApi(c.debut), versApi(c.fin));
        message.value = "Créneau " + c.id + " modifié.";
      } catch (err) {
        gererErreur(err);
      }
    }

    async function supprimer(c) {
      erreurs.value = [];
      message.value = "";
      try {
        const dispos = await getDisponibilites(form.value.id);
        const nombre = dispos.find((d) => d.creneau_id === c.id)?.nombre ?? 0;
        const texte = "Ce créneau a " + nombre + " réponse" + (nombre > 1 ? "s" : "") + ". " +
          (nombre > 1 ? "Elles seront supprimées." : "Elle sera supprimée.") + " Continuer ?";
        if (!confirm(texte)) return;
        await supprimerCreneau(c.id);
        await chargerCreneaux(form.value.id);
        message.value = "Créneau supprimé.";
      } catch (err) {
        gererErreur(err);
      }
    }

    onMounted(() => {
      if (connecte.value) chargerTravaux();
    });

    return {
      connecte, nomEnseignant, identifiant, motDePasse, travaux, form, creneaux, nouveau, erreurs, message,
      seConnecter, seDeconnecter, choisir, enregistrerTravail, ajouter, modifier, supprimer,
    };
  },
  template: `
    <h1>Administration</h1>
    <div class="erreurs" v-if="erreurs.length"><p v-for="e in erreurs" :key="e">{{ e }}</p></div>
    <div class="succes" v-if="message">{{ message }}</div>

    <form v-if="!connecte" @submit.prevent="seConnecter">
      <label for="identifiant">Identifiant</label>
      <input id="identifiant" v-model="identifiant" required>
      <label for="mdp">Mot de passe</label>
      <input id="mdp" type="password" v-model="motDePasse" required>
      <p><button type="submit">Se connecter</button></p>
    </form>

    <div v-else>
      <p>Connecté : <strong>{{ nomEnseignant }}</strong> <button @click="seDeconnecter">Se déconnecter</button></p>

      <h2>Vos travaux</h2>
      <div class="carte" v-for="t in travaux" :key="t.id">
        <strong>{{ t.titre }}</strong> <span class="discret">({{ t.cours_titre }} &middot; {{ t.ouvert ? 'ouvert' : 'fermé' }})</span>
        <button @click="choisir(t)">Modifier</button>
      </div>

      <div v-if="form">
        <h2>Modifier : {{ form.id }}</h2>
        <form @submit.prevent="enregistrerTravail">
          <label>Titre</label><input v-model="form.titre" maxlength="150" size="50">
          <label>Description</label><textarea v-model="form.description" rows="3"></textarea>
          <label>Type</label>
          <select v-model="form.type"><option value="individuel">Individuel</option><option value="equipe">En équipe</option></select>
          <label>Disponible dès le</label><input type="date" v-model="form.disponible">
          <label>Remise</label><input type="datetime-local" v-model="form.remise">
          <label><input type="checkbox" v-model="form.ouvert"> Travail ouvert</label>
          <p><button type="submit">Enregistrer le travail</button></p>
        </form>

        <h2>Créneaux</h2>
        <div class="carte" v-for="c in creneaux" :key="c.id">
          <span class="discret">{{ c.id }}</span><br>
          <input type="datetime-local" v-model="c.debut"> &rarr; <input type="datetime-local" v-model="c.fin">
          <button @click="modifier(c)">Enregistrer</button>
          <button @click="supprimer(c)">Supprimer</button>
        </div>
        <p v-if="creneaux.length === 0" class="discret">Aucun créneau.</p>

        <h3>Ajouter un créneau</h3>
        <input type="datetime-local" v-model="nouveau.debut"> &rarr; <input type="datetime-local" v-model="nouveau.fin">
        <button @click="ajouter">Ajouter</button>
      </div>
    </div>
  `,
}).mount("#app");
