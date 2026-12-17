<script setup lang="ts">
import { computed, watchEffect } from "vue";
import { useRoute } from "vue-router";
import { ArrowLeft } from "lucide-vue-next";
import { dateLabel, money } from "../api";
import { productKindLabels, useProducts } from "../useProducts";
import Chart from "../components/Chart.vue";
import ProductImage from "../components/ProductImage.vue";

const route = useRoute();
const { state, selected, selectedProduct: product, comparable, history, option } =
  useProducts();
watchEffect(() => (selected.value = Number(route.params.id) || null));
const category = computed(
  () =>
    state.value.categories.find((item) => item.id === product.value?.category_id)
      ?.name ?? "Non categorizzato",
);
const total = computed(() => history.value.reduce((sum, entry) => sum + entry.net, 0));
const visits = computed(() => new Set(history.value.map((entry) => entry.receiptId)).size);
const monthlyOption = computed(() => {
  const monthly = new Map<string, number>();
  for (const entry of history.value) {
    const month = entry.date.slice(0, 7);
    monthly.set(month, (monthly.get(month) ?? 0) + entry.net);
  }
  const entries = [...monthly].sort(([a], [b]) => a.localeCompare(b));
  return {
    textStyle: { fontFamily: "inherit", color: "#7e8982" },
    tooltip: { trigger: "axis", valueFormatter: (value: unknown) => money(Number(value) * 100) },
    grid: { left: 55, right: 25, top: 25, bottom: 40 },
    xAxis: {
      type: "category",
      data: entries.map(([month]) =>
        new Intl.DateTimeFormat("it-IT", { month: "short", year: "2-digit" }).format(
          new Date(`${month}-01T12:00:00`),
        ),
      ),
      axisTick: { show: false },
      axisLine: { show: false },
    },
    yAxis: {
      type: "value",
      axisLabel: { formatter: "{value} €" },
      splitLine: { lineStyle: { color: "#edf0eb", type: "dashed" } },
    },
    series: [
      {
        name: "Spesa",
        type: "bar",
        barMaxWidth: 42,
        itemStyle: { color: "#29634f", borderRadius: [5, 5, 0, 0] },
        data: entries.map(([, cents]) => cents / 100),
      },
    ],
  };
});
</script>

<template>
  <RouterLink to="/prodotti" class="text-button back-link"><ArrowLeft :size="16" />Tutti i prodotti</RouterLink>
  <div v-if="!product" class="panel empty-state"><h2>Prodotto non trovato.</h2></div>
  <template v-else>
    <header class="product-hero">
      <ProductImage
        class="large"
        :product-id="product.id"
        :url="product.image_url"
        :illustration="product.illustration"
        :category-id="product.category_id"
        :name="product.name"
      />
      <div>
        <h1>{{ product.name }}</h1>
        <p v-if="product.brand || product.pack_size" class="muted">
          {{ [product.brand, product.pack_size].filter(Boolean).join(" · ") }}
        </p>
        <p class="tags">
          <span class="tag">{{ category }}</span>
          <span class="tag">{{ productKindLabels[product.kind ?? "unknown"] }}</span>
        </p>
        <p>
          {{ visits }} {{ visits === 1 ? "acquisto" : "acquisti" }} ·
          {{ money(total) }} in totale
        </p>
      </div>
    </header>

    <p v-if="!history.length" class="panel inline-empty">Nessun acquisto registrato.</p>
    <template v-else>
      <div class="chart-grid">
        <section class="panel chart-panel">
          <div class="panel-heading">
            <h2>{{ comparable ? "Prezzo pagato" : "Spesa per acquisto" }}</h2>
          </div>
          <Chart
            :option="option"
            :label="
              comparable
                ? 'Prezzi pagati: acquisti a prezzo pieno e in promozione'
                : 'Spesa per il prodotto in ogni acquisto'
            "
          />
          <p class="panel-footnote">
            {{
              comparable
                ? "Prezzo medio per riga: ● prezzo pieno, ◆ in promozione. Esclusi buoni sullo scontrino; non è un confronto al kg o al litro."
                : product.kind === "variable_weight"
                  ? "Prodotto a peso variabile: le confezioni possono avere quantità diverse. La spesa degli acquisti non è un confronto dei prezzi."
                  : "Tipo di prodotto da determinare: il confronto dei prezzi sarà disponibile dopo la conferma di un formato fisso."
            }}
          </p>
        </section>
        <section class="panel chart-panel">
          <div class="panel-heading"><h2>Spesa mensile</h2></div>
          <Chart :option="monthlyOption" label="Spesa mensile per il prodotto" />
        </section>
      </div>

      <section class="panel product-history">
        <div class="panel-heading"><h2>Storico acquisti</h2></div>
        <div class="table-wrap">
          <table aria-label="Storico acquisti del prodotto">
            <thead>
              <tr>
                <th>Data</th>
                <th>Acquisto</th>
                <th>Righe</th>
                <th class="align-right">{{ comparable ? "Prezzo pagato per riga" : "Spesa acquisti" }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="entry in history" :key="entry.id">
                <td>{{ dateLabel(entry.date) }}</td>
                <td>
                  <span class="status-badge" :class="entry.promotional ? 'promotion' : 'full-price'">{{
                    entry.promotional ? "In promozione" : "Prezzo pieno"
                  }}</span>
                </td>
                <td>{{ entry.count }}</td>
                <td class="align-right number">
                  <template v-if="entry.verified"
                    ><del v-if="entry.promotional" class="original-price">{{
                      money(comparable ? entry.gross / entry.count : entry.gross)
                    }}</del
                    >{{ money(comparable ? entry.net / entry.count : entry.net) }}</template
                  ><span v-else>Da verificare</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>
  </template>
</template>
