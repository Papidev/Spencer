<script setup lang="ts">
import { computed, watchEffect } from "vue";
import { Search } from "lucide-vue-next";
import { useOverview } from "../useOverview";
import { useProducts } from "../useProducts";
import { money } from "../api";
import Chart from "../components/Chart.vue";

const {
  period,
  months,
  monthlyOption,
  selectedMonth,
  receiptsOption,
  receiptCategoriesOption,
  receiptsTrendOption,
  trendProductId,
  selectedTrendProduct,
  productTrendOption,
} = useOverview();
const { rows, search, order, selected, selectedProduct, comparable, option } =
  useProducts();
order.value = "visits";
// The overview picks a sensible default product; the price chart follows it.
watchEffect(() => (selected.value = trendProductId.value ?? null));
const bought = computed(() => rows.value.filter((row) => row.visits > 0));
const monthLabel = (month: string, format: "long" | "short" = "long") =>
  new Intl.DateTimeFormat("it-IT", { month: format, year: "numeric" }).format(
    new Date(`${month}-01T12:00:00`),
  );
</script>

<template>
  <div class="page-heading">
    <h1>Grafici</h1>
    <label class="period-select"
      ><span class="visually-hidden">Periodo</span
      ><select v-model="period">
        <option value="all">Tutto il periodo</option>
        <option v-for="month in months" :key="month" :value="month">
          {{ monthLabel(month) }}
        </option>
      </select></label
    >
  </div>

  <section class="panel chart-panel">
    <div class="panel-heading">
      <h2>Andamento prezzi per prodotto</h2>
      <RouterLink v-if="selectedProduct" class="text-button" :to="`/prodotti/${selectedProduct.id}`"
        >Scheda di {{ selectedProduct.name }} →</RouterLink
      >
    </div>
    <div class="product-trend">
      <div class="product-picker">
        <label class="search-field"
          ><Search :size="18" /><input
            v-model="search"
            placeholder="Cerca un prodotto…"
            aria-label="Cerca un prodotto da visualizzare"
        /></label>
        <ul aria-label="Prodotti acquistati, dai più frequenti">
          <li v-for="product in bought" :key="product.id">
            <button
              :aria-pressed="product.id === selected"
              @click="selectedTrendProduct = product.id"
            >
              <span>{{ product.name }}</span
              ><small
                >{{ product.visits }}
                {{ product.visits === 1 ? "acquisto" : "acquisti" }} ·
                {{ money(product.amount) }}</small
              >
            </button>
          </li>
          <li v-if="!bought.length" class="inline-empty">
            Nessun prodotto trovato.
          </li>
        </ul>
      </div>
      <div>
        <Chart
          v-if="comparable"
          class="large"
          :option="option"
          label="Prezzi pagati: acquisti a prezzo pieno e in promozione"
        />
        <Chart
          v-else
          class="large"
          :option="productTrendOption"
          label="Spesa per il prodotto selezionato in ogni scontrino"
        />
        <p class="panel-footnote">
          {{
            comparable
              ? "Prezzo pagato per confezione: ● prezzo pieno, ◆ in promozione. Esclusi buoni sullo scontrino."
              : "Formato non fisso o da determinare: mostra quanto hai speso per il prodotto in ogni scontrino, non il prezzo unitario."
          }}
        </p>
      </div>
    </div>
  </section>

  <div class="chart-grid">
  <section class="panel chart-panel">
    <div class="panel-heading">
      <h2>Esborso mensile</h2>
      <button v-if="selectedMonth" class="text-button" @click="selectedMonth = ''">
        Torna ai mesi
      </button>
    </div>
    <Chart
      v-if="selectedMonth"
      class="large"
      :option="receiptsOption"
      :label="`Esborso per scontrino a ${monthLabel(selectedMonth)}`"
    />
    <Chart
      v-else
      class="large"
      :option="monthlyOption"
      label="Esborso effettivo mensile in euro"
      @select="(d) => (selectedMonth = (d as { month: string }).month)"
    />
    <p class="panel-footnote">
      {{
        selectedMonth
          ? `Scontrini di ${monthLabel(selectedMonth)}.`
          : "Clicca su un mese per vederne gli scontrini. I mesi incompleti non sono previsioni."
      }}
    </p>
  </section>

  <section class="panel chart-panel">
    <div class="panel-heading"><h2>Andamento della spesa</h2></div>
    <Chart
      class="large"
      :option="receiptsTrendOption"
      label="Esborso per scontrino nel tempo"
    />
  </section>

  <section class="panel chart-panel">
    <div class="panel-heading"><h2>Categorie per scontrino</h2></div>
    <Chart
      class="large"
      :option="receiptCategoriesOption"
      label="Spesa per categoria in ogni scontrino"
    />
  </section>
  </div>
</template>
