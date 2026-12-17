<script setup lang="ts">
import { ref, watch } from "vue";
import { useRoute } from "vue-router";
import { Search, Pencil, Package } from "lucide-vue-next";
import { money } from "../api";
import { productKindLabels, useProducts } from "../useProducts";
import ProductEditor from "../components/ProductEditor.vue";
import ProductIdentity from "../components/ProductIdentity.vue";
import { productSearchLabel, productWork, useProductSearch } from "../useProductSearch";

const {
  state,
  products,
  search,
  category,
  kind,
  knownOnly,
  processing,
  order,
  sortColumns,
  sortBy,
  rows,
} = useProducts();
const route = useRoute();
const editing = ref<number | null>(null);
const { waiting, categorizing, available, unidentified, search: searchDetails, busy } = useProductSearch();
watch(
  () => route.query.lavorazione,
  (value) => {
    processing.value = value === "1";
  },
  { immediate: true },
);
</script>

<template>
  <div class="page-heading">
    <div>
      <h1>Prodotti</h1>
    </div>
    <span class="tag">{{ products.length }} prodotti</span>
  </div>
  <div class="search-progress" role="status">
    <p v-if="waiting">Ricerca dettagli: {{ waiting }} {{ waiting === 1 ? 'prodotto in lavorazione' : 'prodotti in lavorazione' }}. Puoi continuare a usare Spencer.</p>
    <p v-else>Nome, foto e formato cercati sul web con IA locale.</p>
    <p v-if="categorizing">Categorie IA: {{ categorizing }} {{ categorizing === 1 ? 'prodotto in lavorazione' : 'prodotti in lavorazione' }}.</p>
    <p v-if="unidentified">
      {{ unidentified }} {{ unidentified === 1 ? "prodotto non identificato" : "prodotti non identificati" }}.
      Puoi correggere i dettagli con il pulsante Modifica o riprovare la ricerca dal singolo prodotto.
    </p>
    <button v-if="available" class="button small" :disabled="busy" @click="searchDetails">
      Cerca dettagli per {{ available }} prodotti
    </button>
  </div>
  <div class="filters">
    <label class="search-field"
      ><Search :size="18" /><input
        v-model="search"
        placeholder="Cerca un prodotto…"
        aria-label="Cerca un prodotto" /></label
    ><select v-model="category" aria-label="Filtra per categoria">
      <option value="all">Tutte le categorie</option>
      <option value="null">Non categorizzato</option>
      <option
        v-for="item in state.categories"
        :key="item.id"
        :value="String(item.id)"
      >
        {{ item.name }}
      </option></select
    ><select v-model="kind" aria-label="Filtra per tipo di prodotto">
      <option value="all">Tutti i tipi</option>
      <option v-for="(label, value) in productKindLabels" :key="value" :value="value">
        {{ label }}
      </option></select
    ><select v-model="order" aria-label="Ordina prodotti">
      <option value="spending">Spesa maggiore</option>
      <option value="spending-asc">Spesa minore</option>
      <option value="visits">Più ricorrenti</option>
      <option value="visits-asc">Meno ricorrenti</option>
      <option value="name-asc">Prodotto: A–Z</option>
      <option value="name">Prodotto: Z–A</option>
      <option value="category-asc">Categoria: A–Z</option>
      <option value="category">Categoria: Z–A</option>
      <option value="kind-asc">Tipo: A–Z</option>
      <option value="kind">Tipo: Z–A</option>
    </select>
  </div>
  <label class="checkbox-label">
    <input v-model="knownOnly" type="checkbox" />Solo prodotti conosciuti dall’IA
  </label>
  <label class="checkbox-label">
    <input v-model="processing" type="checkbox" />Solo prodotti in elaborazione
  </label>
  <section class="panel">
    <div class="table-wrap">
      <table class="products-table" aria-label="Prodotti">
        <thead>
          <tr>
            <th
              v-for="column in sortColumns"
              :key="column.key"
              :class="{ 'align-right': column.key === 'spending' }"
              :aria-sort="order === `${column.key}-asc` ? 'ascending' : order === column.key ? 'descending' : 'none'"
            >
              <button class="sort-button" @click="sortBy(column.key)">
                {{ column.label }}
                <span aria-hidden="true">{{ order === `${column.key}-asc` ? '↑' : order === column.key ? '↓' : '↕' }}</span>
              </button>
            </th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="product in rows" :key="product.id">
            <td>
              <RouterLink class="table-button" :to="`/prodotti/${product.id}`">
                <ProductIdentity :product="product" :original="state.aliases.filter((alias) => alias.product_id === product.id).map((alias) => alias.label).join(' · ')" />
                <small>{{ productSearchLabel(product) }}</small>
              </RouterLink>
              <small v-if="productWork(product).length">{{ productWork(product).join(" · ") }}</small>
              <small v-if="product.search_error && ['retry', 'failed'].includes(product.search_status ?? '')" class="text-error">{{ product.search_error }}</small>
            </td>
            <td data-label="Categoria">
              {{
                state.categories.find((item) => item.id === product.category_id)
                  ?.name ?? "Non categorizzato"
              }}
            </td>
            <td data-label="Tipo">{{ productKindLabels[product.kind ?? "unknown"] }}</td>
            <td data-label="Visite con acquisto">{{ product.visits }}</td>
            <td class="align-right number" data-label="Spesa totale">{{ money(product.amount) }}</td>
            <td>
              <button
                class="icon-button"
                :aria-label="`Modifica ${product.name}`"
                @click="editing = product.id"
              >
                <Pencil :size="16" />
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div v-if="!rows.length" class="empty-state">
      <Package :size="30" />
      <h2>Nessun prodotto trovato.</h2>
      <p>
        {{
          products.length
            ? "Prova un altro nome o modifica i filtri."
            : "I prodotti compariranno dopo il primo scontrino."
        }}
      </p>
    </div>
  </section>
  <ProductEditor v-if="editing" :product-id="editing" @close="editing = null" />
</template>
