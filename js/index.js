import { createApp, ref, onMounted } from "https://unpkg.com/vue@3/dist/vue.esm-browser.prod.js";
import { getCours, getTravaux } from "../api/api.js";

createApp({
  setup() {
    const cours = ref([]);
    const travaux = ref([]);
    const coursChoisi = ref("");
    const erreurs = ref([]);
    const chargement = ref(true);

    async function chargerTravaux() {
      try {
        erreurs.value = [];
        travaux.value = await getTravaux(coursChoisi.value);
      } catch (err) {
        erreurs.value = err.erreurs ?? ["Erreur inattendue."];
      }
    }

    function titreCours(coursId) {
      const c = cours.value.find((x) => x.id === coursId);
      return c ? c.titre : coursId;
    }

    onMounted(async () => {
      try {
        cours.value = await getCours();
      } catch (err) {
        erreurs.value = err.erreurs ?? ["Erreur inattendue."];
      }
      await chargerTravaux();
      chargement.value = false;
    });

    return { cours, travaux, coursChoisi, erreurs, chargement, chargerTravaux, titreCours };
  },
  template: `
    <h1>Travaux ouverts</h1>
    <label for="filtre">Filtrer par cours</label>
    <select id="filtre" v-model="coursChoisi" @change="chargerTravaux">
      <option value="">Tous les cours</option>
      <option v-for="c in cours" :key="c.id" :value="c.id">{{ c.id }} &mdash; {{ c.titre }}</option>
    </select>

    <div class="erreurs" v-if="erreurs.length"><p v-for="e in erreurs" :key="e">{{ e }}</p></div>
    <p v-if="chargement" class="discret">Chargement...</p>
    <p v-else-if="travaux.length === 0 && erreurs.length === 0">Aucun travail ouvert pour ce choix.</p>

    <div class="carte" v-for="t in travaux" :key="t.id">
      <h3><a :href="'travail.php?id=' + encodeURIComponent(t.id)">{{ t.titre }}</a></h3>
      <p class="discret">{{ titreCours(t.cours_id) }} &middot; {{ t.type === 'equipe' ? 'En équipe' : 'Individuel' }} &middot; remise le {{ t.remise.slice(0, 16) }}</p>
      <p>{{ t.description }}</p>
    </div>
  `,
}).mount("#app");
