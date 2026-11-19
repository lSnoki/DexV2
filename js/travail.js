import { createApp, ref, computed, watch, onMounted } from "https://unpkg.com/vue@3/dist/vue.esm-browser.prod.js";
import { getTravail, getDisponibilites, enregistrerDisponibilites } from "../api/api.js";

const travailId = document.getElementById("app").dataset.travail;

createApp({
  setup() {
    const travail = ref(null);
    const dispos = ref([]);
    const introuvable = ref(false);
    const matricule = ref(localStorage.getItem("dexMatricule") ?? ""); 
    const nom = ref(localStorage.getItem("dexNom") ?? "");
    const choisis = ref([]);        
    const erreurs = ref([]);
    const message = ref("");

    
    function disposDe(creneauId) {
      return dispos.value.find((d) => d.creneau_id === creneauId) ?? { nombre: 0, noms: [], matricules: [] };
    }

  
    const maximum = computed(() => Math.max(0, ...dispos.value.map((d) => d.nombre)));

    function estMeilleur(creneauId) {
      return maximum.value > 0 && disposDe(creneauId).nombre === maximum.value;
    }

    function cocherSelonMatricule() {
      choisis.value = dispos.value
        .filter((d) => d.matricules.includes(matricule.value.trim()))
        .map((d) => d.creneau_id);
    }

    watch(matricule, cocherSelonMatricule);

    async function chargerDispos() {
      dispos.value = await getDisponibilites(travailId);
    }

    async function enregistrer() {
      erreurs.value = [];
      message.value = "";
      try {
        await enregistrerDisponibilites(travailId, matricule.value.trim(), nom.value.trim(), choisis.value);
        localStorage.setItem("dexMatricule", matricule.value.trim());
        localStorage.setItem("dexNom", nom.value.trim());
        await chargerDispos();
        message.value = "Vos disponibilités ont été enregistrées.";
      } catch (err) {
        erreurs.value = err.erreurs ?? ["Erreur inattendue."];
      }
    }

    onMounted(async () => {
      try {
        travail.value = await getTravail(travailId);
        await chargerDispos();
        cocherSelonMatricule();
      } catch (err) {
        if (err.status === 404) introuvable.value = true; 
        else erreurs.value = err.erreurs ?? ["Erreur inattendue."];
      }
    });

    return { travail, dispos, introuvable, matricule, nom, choisis, erreurs, message, disposDe, estMeilleur, enregistrer };
  },
  template: `
    <div v-if="introuvable">
      <h1>404 &mdash; Travail introuvable</h1>
      <p><a href="index.php">Retour à l'accueil</a></p>
    </div>
    <div class="erreurs" v-else-if="!travail && erreurs.length"><p v-for="e in erreurs" :key="e">{{ e }}</p></div>
    <p v-else-if="!travail" class="discret">Chargement...</p>

    <div v-else>
      <h1>{{ travail.titre }}</h1>
      <p class="discret">{{ travail.type === 'equipe' ? 'En équipe' : 'Individuel' }} &middot; disponible dès le {{ travail.disponible }} &middot; remise le {{ travail.remise.slice(0, 16) }}</p>
      <p>{{ travail.description }}</p>

      <p class="erreurs" v-if="!travail.ouvert">Ce travail est fermé : il n'accepte plus de réponses.</p>

      <form v-else @submit.prevent="enregistrer">
        <label for="matricule">Matricule</label>
        <input id="matricule" v-model="matricule" maxlength="20" required>
        <label for="nom">Nom</label>
        <input id="nom" v-model="nom" maxlength="100" required>
        <p>Cochez les créneaux où vous êtes libre :</p>
        <div v-for="c in travail.creneaux" :key="c.id">
          <label><input type="checkbox" :value="c.id" v-model="choisis"> {{ c.debut.slice(0, 16) }} &rarr; {{ c.fin.slice(11, 16) }}</label>
        </div>
        <button type="submit">Enregistrer mes disponibilités</button>
      </form>

      <div class="erreurs" v-if="erreurs.length"><p v-for="e in erreurs" :key="e">{{ e }}</p></div>
      <div class="succes" v-if="message">{{ message }}</div>

      <h2>Disponibilités</h2>
      <p v-if="travail.creneaux.length === 0">Aucun créneau n'est proposé pour ce travail.</p>
      <!-- too many unicode under -->
      <div class="carte" :class="{ meilleur: estMeilleur(c.id) }" v-for="c in travail.creneaux" :key="'d' + c.id">
        <strong>{{ c.debut.slice(0, 16) }} &rarr; {{ c.fin.slice(11, 16) }}</strong>
        <span v-if="estMeilleur(c.id)"> &#9733; meilleur moment</span><br>
        {{ disposDe(c.id).nombre }} étudiant(s) disponible(s)
        <span v-if="disposDe(c.id).nombre > 0">: {{ disposDe(c.id).noms.join(', ') }}</span>
      </div>
    </div>
  `,
}).mount("#app");
