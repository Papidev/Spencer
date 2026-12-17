<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import {
  LayoutDashboard,
  ChartLine,
  ReceiptText,
  Package,
  ListChecks,
  X,
} from "lucide-vue-next";
import { useSpending } from "./store";
import { useProductSearch } from "./useProductSearch";
import ActivityLog from "./components/ActivityLog.vue";

const { products, reload, pending, error, notice, loading } = useSpending();
const { waiting, categorizing, illustrating } = useProductSearch();
const showLog = ref(false);
onMounted(reload);
const polling = setInterval(() => {
  if (
    products.value.some((product) =>
      product.illustration_pending ||
      ["pending", "running", "retry"].includes(product.search_status ?? "") ||
      (product.category_id === null &&
        !product.manual_fields?.includes("category_id") &&
        ["pending", "running", "retry"].includes(product.category_status ?? "")),
    )
  ) void reload();
}, 4000);
onUnmounted(() => clearInterval(polling));
</script>

<template>
  <div class="app-shell">
    <aside class="sidebar">
      <RouterLink to="/" class="brand" aria-label="Spencer, panoramica"
        >Spencer</RouterLink
      >
      <nav aria-label="Navigazione principale">
        <RouterLink to="/" class="nav-link" exact-active-class="active"
          ><LayoutDashboard :size="18" />Panoramica</RouterLink
        >
        <RouterLink to="/grafici" class="nav-link" active-class="active"
          ><ChartLine :size="18" />Grafici</RouterLink
        >
        <RouterLink to="/scontrini" class="nav-link" active-class="active"
          ><ReceiptText :size="18" />Scontrini</RouterLink
        >
        <RouterLink to="/prodotti" class="nav-link" active-class="active"
          ><Package :size="18" />Prodotti</RouterLink
        >
        <RouterLink to="/da-rivedere" class="nav-link" active-class="active"
          ><ListChecks :size="18" />Da rivedere<span
            v-if="pending.length"
            class="nav-count"
            >{{ pending.length }}</span
          ></RouterLink
        >
      </nav>
      <div v-if="waiting || categorizing || illustrating" class="background-work" role="status">
        <strong>Elaborazione in corso</strong>
        <span v-if="waiting">Ricerca dettagli: {{ waiting }}</span>
        <span v-if="categorizing">Categorie: {{ categorizing }}</span>
        <span v-if="illustrating">Illustrazioni: {{ illustrating }}</span>
        <button class="text-button" @click="showLog = true">Vedi log in diretta →</button>
        <RouterLink :to="{ path: '/prodotti', query: { lavorazione: '1' } }">Prodotti coinvolti →</RouterLink>
      </div>
      <ActivityLog v-if="showLog" @close="showLog = false" />
    </aside>
    <div class="main-shell">
      <main>
        <div v-if="error" class="alert error" role="alert">
          {{ error }}
          <button class="text-button" @click="reload">Riprova</button>
        </div>
        <div v-if="notice" class="alert success" role="status">
          {{ notice
          }}<button
            class="icon-button"
            aria-label="Chiudi notifica"
            @click="notice = ''"
          >
            <X :size="16" />
          </button>
        </div>
        <div v-if="loading" class="loading-state">Apro il tuo archivio…</div>
        <RouterView v-else />
      </main>
    </div>
  </div>
</template>
