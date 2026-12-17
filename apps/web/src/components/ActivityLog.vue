<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref } from "vue";
import { X } from "lucide-vue-next";
import { request } from "../api";

type Entry = { id: number; time: number; level: "info" | "ok" | "warn" | "error"; text: string };

const emit = defineEmits<{ close: [] }>();
const dialog = ref<HTMLDialogElement>();
const list = ref<HTMLElement>();
const entries = ref<Entry[]>([]);
const follow = ref(true);

const poll = async () => {
  try {
    const fresh = await request<Entry[]>(`/activity?after=${entries.value.at(-1)?.id ?? 0}`);
    if (!fresh.length) return;
    entries.value = [...entries.value, ...fresh].slice(-300);
    if (follow.value) {
      await nextTick();
      list.value?.scrollTo({ top: list.value.scrollHeight });
    }
  } catch {
    // The sidebar already surfaces connection errors; keep showing what we have.
  }
};
const onScroll = () => {
  const el = list.value;
  if (el) follow.value = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
};
const clock = (time: number) =>
  new Date(time * 1000).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

let timer: ReturnType<typeof setInterval>;
onMounted(() => {
  dialog.value?.showModal();
  void poll();
  timer = setInterval(poll, 1500);
});
onUnmounted(() => clearInterval(timer));
</script>

<template>
  <dialog ref="dialog" class="editor-dialog activity-dialog" aria-labelledby="activity-title" @close="emit('close')">
    <div class="panel-heading">
      <div>
        <h2 id="activity-title">Cosa sta facendo Spencer</h2>
      </div>
      <button class="icon-button" aria-label="Chiudi" @click="emit('close')">
        <X :size="20" />
      </button>
    </div>
    <ol ref="list" class="activity-list" aria-live="polite" @scroll="onScroll">
      <li v-if="!entries.length" class="activity-empty">Nessuna attività recente.</li>
      <li v-for="entry in entries" :key="entry.id" :class="`activity-${entry.level}`">
        <time>{{ clock(entry.time) }}</time>
        <span>{{ entry.text }}</span>
      </li>
    </ol>
  </dialog>
</template>
