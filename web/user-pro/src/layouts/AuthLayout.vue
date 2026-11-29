<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ShieldCheckIcon, SparklesIcon, GlobeIcon, ZapIcon, LayersIcon, WaypointsIcon } from '@lucide/vue'
import { Card, CardContent } from '@gv/shared/ui/card'
import { cfg } from '@base/api'
import TopActions from '../components/TopActions.vue'
import { activePreset } from '../theme'
import { createCyberMesh, type MeshStats } from '../home/mesh'

const { t, locale } = useI18n()
const isZh = computed(() => String(locale.value).startsWith('zh'))
const bg = computed(() => String(cfg.value.theme.config.background_url || ''))
const protocols = ['VLESS', 'REALITY', 'Hysteria2', 'TUIC', 'AnyTLS', 'Trojan']

const canvas = ref<HTMLCanvasElement>()
const stats = ref<MeshStats>({ nodes: 36, links: 68, pulses: 9 })
let mesh: ReturnType<typeof createCyberMesh> | null = null
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

onMounted(() => {
  if (canvas.value) {
    mesh = createCyberMesh(canvas.value, {
      reducedMotion: reduced,
      accent: () => activePreset.value.primary,
      accent2: () => activePreset.value.secondary,
      onStats: (s) => (stats.value = s),
    })
  }
})
onBeforeUnmount(() => mesh?.destroy())
</script>

<template>
  <div class="relative flex min-h-svh flex-col overflow-hidden bg-background lg:grid lg:grid-cols-[1.06fr_1fr]">
    <!-- 左侧量子拓扑科技视觉舱（桌面端显示） -->
    <aside class="dark relative hidden flex-col justify-between overflow-hidden bg-[#030712] p-10 text-slate-100 lg:flex">
      <canvas ref="canvas" class="pointer-events-none absolute inset-0 size-full" />
      <div
        class="pointer-events-none absolute inset-0"
        style="
          background:
            radial-gradient(65% 50% at 30% 25%, color-mix(in srgb, var(--pro-accent) 20%, transparent), transparent 72%),
            radial-gradient(50% 45% at 80% 80%, color-mix(in srgb, var(--pro-accent-2) 18%, transparent), transparent 70%);
        "
      />

      <div class="relative z-20 flex items-center gap-3">
        <component :is="cfg.site.home === false ? 'div' : RouterLink" v-bind="cfg.site.home === false ? {} : { to: '/' }" class="flex items-center gap-3">
          <img v-if="cfg.site.logo" :src="cfg.site.logo" alt="" class="h-9 w-auto rounded-lg" />
          <span
            v-else
            class="flex size-9 items-center justify-center rounded-xl text-white shadow-lg"
            style="background: linear-gradient(135deg, var(--pro-accent), var(--pro-accent-2)); box-shadow: 0 0 24px var(--pro-glow)"
          >
            <SparklesIcon class="size-4.5" />
          </span>
          <div>
            <div class="text-base font-semibold tracking-tight">{{ cfg.site.name }}</div>
            <div class="font-mono text-[10px] tracking-[0.22em] text-cyan-300/75 uppercase">QUANTUM ACCESS MESH</div>
          </div>
        </component>
      </div>

      <div class="relative z-20 my-auto max-w-md space-y-6">
        <div class="inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-950/60 px-3 py-1 font-mono text-[11px] text-cyan-200 backdrop-blur">
          <WaypointsIcon class="size-3.5 text-cyan-400" />
          <span>{{ stats.nodes }} NODES · {{ stats.links }} ACTIVE LINKS</span>
        </div>

        <h2 class="text-3xl leading-snug font-bold tracking-tight text-white">
          {{ cfg.site.description || t('home.tagline') }}
        </h2>

        <div class="grid grid-cols-3 gap-3 text-xs">
          <div class="rounded-2xl border border-white/10 bg-slate-950/65 p-3.5 backdrop-blur-md">
            <GlobeIcon class="mb-2 size-4 text-cyan-400" />
            <div class="font-medium text-white">{{ isZh ? '边缘加速' : 'Global Edge' }}</div>
            <div class="mt-0.5 text-[11px] text-slate-400">{{ isZh ? '智能低延迟路由' : 'Smart routing' }}</div>
          </div>
          <div class="rounded-2xl border border-white/10 bg-slate-950/65 p-3.5 backdrop-blur-md">
            <LayersIcon class="mb-2 size-4 text-indigo-400" />
            <div class="font-medium text-white">{{ isZh ? '多订阅独立' : 'Multi-Sub' }}</div>
            <div class="mt-0.5 text-[11px] text-slate-400">{{ isZh ? '流量配额隔离' : 'Isolated quota' }}</div>
          </div>
          <div class="rounded-2xl border border-white/10 bg-slate-950/65 p-3.5 backdrop-blur-md">
            <ShieldCheckIcon class="mb-2 size-4 text-emerald-400" />
            <div class="font-medium text-white">{{ isZh ? '端到端加密' : 'Encrypted' }}</div>
            <div class="mt-0.5 text-[11px] text-slate-400">{{ isZh ? '零信任通信' : 'Zero trust' }}</div>
          </div>
        </div>
      </div>

      <div class="relative z-20 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-5 text-[11px] text-slate-400">
        <div class="flex flex-wrap gap-2 font-mono uppercase">
          <span v-for="p in protocols" :key="p" class="rounded-md border border-cyan-400/20 bg-cyan-500/10 px-2 py-0.5 text-cyan-200/85">{{ p }}</span>
        </div>
        <span class="inline-flex items-center gap-1 font-mono text-emerald-400"><ZapIcon class="size-3" />ONLINE</span>
      </div>
    </aside>

    <!-- 右侧认证操作区 -->
    <div
      class="relative flex min-h-svh flex-col bg-cover bg-center"
      :style="bg ? { backgroundImage: `url(${bg})` } : undefined"
    >
      <div v-if="bg" class="pointer-events-none absolute inset-0 bg-background/72 backdrop-blur-sm" />
      <div v-else class="pro-bg-aurora pointer-events-none absolute inset-0" />
      <div v-if="!bg" class="pro-bg-grid pointer-events-none absolute inset-0 opacity-60" />

      <div class="relative z-10 flex items-center justify-between p-4 sm:p-6">
        <component
          :is="cfg.site.home === false ? 'div' : RouterLink"
          v-bind="cfg.site.home === false ? {} : { to: '/' }"
          class="flex items-center gap-2 lg:invisible"
        >
          <img v-if="cfg.site.logo" :src="cfg.site.logo" alt="" class="h-8 w-auto rounded-lg" />
          <span
            v-else
            class="flex size-8 items-center justify-center rounded-xl text-white"
            style="background: linear-gradient(135deg, var(--pro-accent), var(--pro-accent-2))"
          >
            <SparklesIcon class="size-4" />
          </span>
          <span class="font-semibold">{{ cfg.site.name }}</span>
        </component>
        <TopActions class="rounded-xl border border-border/70 bg-card/80 px-1 py-0.5 backdrop-blur-md" />
      </div>

      <div class="relative z-10 mx-auto my-auto w-full max-w-md px-4 pt-2 pb-12">
        <div class="mb-6 text-center lg:hidden">
          <h1 class="pro-gradient-text text-2xl font-bold tracking-tight">{{ cfg.site.name }}</h1>
          <p v-if="cfg.site.description" class="mt-1 text-sm text-muted-foreground">{{ cfg.site.description }}</p>
        </div>

        <Card class="overflow-hidden border-border/80 shadow-2xl">
          <div class="h-1 w-full" style="background: linear-gradient(90deg, var(--pro-accent), var(--pro-accent-2))" />
          <CardContent class="pt-6 pb-7">
            <RouterView />
          </CardContent>
        </Card>
      </div>
    </div>
  </div>
</template>
