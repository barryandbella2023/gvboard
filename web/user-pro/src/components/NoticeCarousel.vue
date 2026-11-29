<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { ChevronLeftIcon, ChevronRightIcon, MegaphoneIcon, ArrowUpRightIcon } from '@lucide/vue'
import { formatTime } from '@gv/shared'
import { cn } from '@gv/shared/lib/utils'
import type { Notice } from '@base/types'

const props = defineProps<{ notices: Notice[] }>()
const emit = defineEmits<{ open: [n: Notice] }>()
const { t } = useI18n()

const index = ref(0)
const current = computed(() => props.notices[index.value] || null)
const broken = ref(new Set<number>())
const image = (n: Notice) => (n.img_url && !broken.value.has(n.id) ? n.img_url : '')

let timer: ReturnType<typeof setInterval> | undefined
function restart() {
  clearInterval(timer)
  if (props.notices.length > 1) timer = setInterval(() => go(index.value + 1), 6500)
}
function pause() {
  clearInterval(timer)
}
function go(i: number) {
  const n = props.notices.length
  if (n) index.value = (i + n) % n
}
function step(d: number) {
  go(index.value + d)
  restart()
}
watch(
  () => props.notices.length,
  () => {
    index.value = 0
    restart()
  },
  { immediate: true },
)
onUnmounted(pause)
</script>

<template>
  <div
    v-if="current"
    class="group relative h-48 overflow-hidden rounded-2xl border border-primary/25 text-white shadow-xl sm:h-56"
    style="background: linear-gradient(135deg, #061024 0%, color-mix(in srgb, var(--pro-accent) 45%, #0b1630) 55%, color-mix(in srgb, var(--pro-accent-2) 55%, #111827) 100%)"
    @mouseenter="pause"
    @mouseleave="restart"
  >
    <div class="pro-bg-grid pointer-events-none absolute inset-0 opacity-45" />
    <template v-for="(n, i) in notices" :key="n.id">
      <img
        v-if="image(n)"
        :src="image(n)"
        alt=""
        :class="cn('absolute inset-0 size-full object-cover transition-all duration-700', i === index ? 'scale-100 opacity-100' : 'scale-105 opacity-0')"
        @error="broken = new Set(broken).add(n.id)"
      />
    </template>
    <div
      :class="
        cn(
          'absolute inset-0',
          image(current)
            ? 'bg-gradient-to-t from-slate-950/88 via-slate-950/45 to-slate-950/15'
            : 'bg-gradient-to-tr from-slate-950/55 via-transparent to-white/5',
        )
      "
    />
    <button type="button" class="absolute inset-0 flex flex-col justify-end p-5 text-start sm:p-7" @click="emit('open', current)">
      <div class="mb-2.5 flex flex-wrap items-center gap-2">
        <span class="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/12 px-3 py-0.5 text-xs font-medium backdrop-blur-md">
          <MegaphoneIcon class="size-3.5 text-cyan-300" />{{ t('dashboard.notices') }}
        </span>
        <span v-for="tag in (current.tags || []).slice(0, 2)" :key="tag" class="rounded-full bg-black/30 px-2.5 py-0.5 text-[11px] text-white/85 backdrop-blur">
          {{ tag }}
        </span>
      </div>
      <div class="flex items-end justify-between gap-4">
        <div class="min-w-0">
          <span class="line-clamp-2 text-lg font-bold tracking-tight drop-shadow sm:text-2xl">{{ current.title }}</span>
          <span class="mt-1.5 block font-mono text-xs text-white/75">{{ formatTime(current.created_at, false) }}</span>
        </div>
        <span class="hidden size-9 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 backdrop-blur transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 sm:flex">
          <ArrowUpRightIcon class="size-4" />
        </span>
      </div>
    </button>

    <template v-if="notices.length > 1">
      <button
        type="button"
        class="absolute top-1/2 start-3 flex size-9 -translate-y-1/2 items-center justify-center rounded-xl border border-white/15 bg-black/35 text-white opacity-0 backdrop-blur-md transition-all group-hover:opacity-100 hover:bg-black/55"
        @click.stop="step(-1)"
      >
        <ChevronLeftIcon class="size-4 rtl:rotate-180" />
      </button>
      <button
        type="button"
        class="absolute top-1/2 end-3 flex size-9 -translate-y-1/2 items-center justify-center rounded-xl border border-white/15 bg-black/35 text-white opacity-0 backdrop-blur-md transition-all group-hover:opacity-100 hover:bg-black/55"
        @click.stop="step(1)"
      >
        <ChevronRightIcon class="size-4 rtl:rotate-180" />
      </button>
      <div class="absolute end-5 top-4 flex gap-1.5 sm:end-6 sm:top-5">
        <button
          v-for="(n, i) in notices"
          :key="n.id"
          type="button"
          :aria-label="n.title"
          :class="cn('h-1.5 rounded-full bg-white/40 transition-all duration-300', i === index ? 'w-7 bg-white shadow-[0_0_10px_rgba(255,255,255,0.8)]' : 'w-1.5 hover:bg-white/70')"
          @click.stop="go(i), restart()"
        />
      </div>
    </template>
  </div>
</template>
