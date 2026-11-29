<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  ActivityIcon, ArrowRightIcon, CheckCircle2Icon, GlobeIcon, LayersIcon, LogInIcon, MenuIcon, MonitorSmartphoneIcon,
  QrCodeIcon, ShieldCheckIcon, ShoppingBagIcon, SparklesIcon, TerminalIcon, UserPlusIcon, WaypointsIcon, XIcon, ZapIcon,
} from '@lucide/vue'
import { cfg } from '@base/api'
import { vReveal } from '@base/home/reveal'
import TopActions from '../components/TopActions.vue'
import { activePreset } from '../theme'
import { createCyberMesh, type MeshStats } from '../home/mesh'

const { t, locale } = useI18n()
const isZh = computed(() => String(locale.value).startsWith('zh'))

const name = computed(() => cfg.value.site.name)
const desc = computed(() => cfg.value.site.description || t('home.tagline'))
const badgeText = computed(() => String(cfg.value.theme.config.hero_badge || '').trim() || t('home.badge'))
const canRegister = computed(() => !cfg.value.register.closed)
const startTo = computed(() => (canRegister.value ? '/register' : '/login'))
const year = new Date().getFullYear()

const mobileMenu = ref(false)
const activePreview = ref<'mesh' | 'subs' | 'clients'>('mesh')
const activeStep = ref(0)
const tilt = ref({ x: 0, y: 0 })

const previewTabs = computed(() => [
  { id: 'mesh' as const, label: isZh.value ? '智能节点路由' : 'Smart Mesh', icon: WaypointsIcon },
  { id: 'subs' as const, label: isZh.value ? '多订阅隔离' : 'Multi-Sub', icon: LayersIcon },
  { id: 'clients' as const, label: isZh.value ? '全平台导入' : 'One-Click', icon: MonitorSmartphoneIcon },
])

const previewNodes = [
  { region: 'Tokyo · JP', proto: 'REALITY', ping: '24ms', load: 32 },
  { region: 'Singapore · SG', proto: 'Hysteria2', ping: '31ms', load: 45 },
  { region: 'Hong Kong · HK', proto: 'AnyTLS', ping: '16ms', load: 28 },
  { region: 'Frankfurt · DE', proto: 'TUIC v5', ping: '118ms', load: 21 },
]

const features = [
  { key: 'global', icon: GlobeIcon, span: 'lg:col-span-2', accent: 'from-cyan-500 to-blue-500' },
  { key: 'secure', icon: ShieldCheckIcon, span: 'lg:col-span-1', accent: 'from-emerald-500 to-teal-500' },
  { key: 'protocol', icon: WaypointsIcon, span: 'lg:col-span-1', accent: 'from-violet-500 to-fuchsia-500' },
  { key: 'multi', icon: LayersIcon, span: 'lg:col-span-2', accent: 'from-blue-500 to-indigo-500' },
  { key: 'client', icon: MonitorSmartphoneIcon, span: 'lg:col-span-1', accent: 'from-amber-500 to-orange-500' },
  { key: 'traffic', icon: ActivityIcon, span: 'lg:col-span-2', accent: 'from-rose-500 to-violet-500' },
] as const

const steps = [
  { key: 'register', icon: UserPlusIcon },
  { key: 'plan', icon: ShoppingBagIcon },
  { key: 'import', icon: QrCodeIcon },
] as const

const protocols = ['VLESS', 'REALITY', 'Hysteria2', 'TUIC', 'AnyTLS', 'Trojan', 'VMess', 'Shadowsocks']
const clients = ['Clash Verge', 'Mihomo', 'Stash', 'Shadowrocket', 'sing-box', 'Surge', 'Loon', 'Hiddify', 'v2rayNG']

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const canvas = ref<HTMLCanvasElement>()
const meshStats = ref<MeshStats>({ nodes: 48, links: 96, pulses: 12 })
let mesh: ReturnType<typeof createCyberMesh> | null = null

function onStageMove(e: PointerEvent) {
  if (reduced) return
  const el = e.currentTarget as HTMLElement
  const r = el.getBoundingClientRect()
  const nx = (e.clientX - r.left) / r.width - 0.5
  const ny = (e.clientY - r.top) / r.height - 0.5
  tilt.value = { x: ny * -5, y: nx * 6 }
}
function onStageLeave() {
  tilt.value = { x: 0, y: 0 }
}
function spot(e: PointerEvent) {
  const el = e.currentTarget as HTMLElement
  const r = el.getBoundingClientRect()
  el.style.setProperty('--mx', `${e.clientX - r.left}px`)
  el.style.setProperty('--my', `${e.clientY - r.top}px`)
}

onMounted(() => {
  if (canvas.value) {
    mesh = createCyberMesh(canvas.value, {
      reducedMotion: reduced,
      accent: () => activePreset.value.primary,
      accent2: () => activePreset.value.secondary,
      onStats: (s) => (meshStats.value = s),
    })
  }
})
onBeforeUnmount(() => mesh?.destroy())
</script>

<template>
  <div class="min-h-svh bg-background text-foreground">
    <!-- 顶部粘性悬浮科技导航栏（与登录后导航体系保持一致） -->
    <header class="fixed inset-x-0 top-0 z-40 px-3 pt-3 sm:px-6">
      <div class="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 rounded-2xl border border-white/12 bg-slate-950/70 px-4 text-slate-100 shadow-xl backdrop-blur-xl sm:px-5">
        <RouterLink to="/" class="flex min-w-0 items-center gap-2.5">
          <img v-if="cfg.site.logo" :src="cfg.site.logo" alt="" class="h-8 w-auto rounded-lg" />
          <span
            v-else
            class="grid size-8 shrink-0 place-items-center rounded-xl text-white shadow-lg"
            style="background: linear-gradient(135deg, var(--pro-accent), var(--pro-accent-2)); box-shadow: 0 0 20px var(--pro-glow)"
          >
            <SparklesIcon class="size-4" />
          </span>
          <span class="truncate text-base font-semibold tracking-tight">{{ name }}</span>
        </RouterLink>

        <nav class="hidden items-center gap-1 md:flex">
          <a href="#preview" class="rounded-lg px-3 py-1.5 text-sm text-slate-300 transition hover:bg-white/10 hover:text-white">
            {{ isZh ? '核心体验' : 'Preview' }}
          </a>
          <a href="#features" class="rounded-lg px-3 py-1.5 text-sm text-slate-300 transition hover:bg-white/10 hover:text-white">
            {{ isZh ? '架构优势' : 'Features' }}
          </a>
          <a href="#steps" class="rounded-lg px-3 py-1.5 text-sm text-slate-300 transition hover:bg-white/10 hover:text-white">
            {{ isZh ? '快速上手' : 'Get Started' }}
          </a>
        </nav>

        <div class="flex items-center gap-1.5">
          <TopActions class="rounded-xl bg-white/[0.05] ring-1 ring-white/10" />
          <RouterLink
            to="/login"
            class="hidden h-8.5 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-slate-200 transition hover:bg-white/10 sm:inline-flex"
          >
            <LogInIcon class="size-4" />{{ t('auth.login') }}
          </RouterLink>
          <RouterLink v-if="canRegister" to="/register" class="neo-btn hidden h-8.5 rounded-lg px-3.5 text-sm sm:inline-flex">
            {{ t('auth.register') }}
          </RouterLink>
          <button
            type="button"
            class="inline-flex size-8.5 items-center justify-center rounded-lg border border-white/12 bg-white/[0.05] text-slate-200 md:hidden"
            :aria-label="isZh ? '菜单' : 'Menu'"
            @click="mobileMenu = !mobileMenu"
          >
            <XIcon v-if="mobileMenu" class="size-4" />
            <MenuIcon v-else class="size-4" />
          </button>
        </div>
      </div>

      <!-- 移动端下拉导航抽屉 -->
      <div
        v-if="mobileMenu"
        class="mx-auto mt-2 max-w-7xl rounded-2xl border border-white/12 bg-slate-950/92 p-3 text-slate-100 shadow-2xl backdrop-blur-xl md:hidden"
      >
        <div class="grid gap-1 text-sm">
          <a href="#preview" class="rounded-xl px-3 py-2.5 hover:bg-white/10" @click="mobileMenu = false">{{ isZh ? '核心体验' : 'Preview' }}</a>
          <a href="#features" class="rounded-xl px-3 py-2.5 hover:bg-white/10" @click="mobileMenu = false">{{ isZh ? '架构优势' : 'Features' }}</a>
          <a href="#steps" class="rounded-xl px-3 py-2.5 hover:bg-white/10" @click="mobileMenu = false">{{ isZh ? '快速上手' : 'Get Started' }}</a>
        </div>
        <div class="mt-3 grid grid-cols-2 gap-2 border-t border-white/10 pt-3">
          <RouterLink to="/login" class="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] text-sm font-medium" @click="mobileMenu = false">
            <LogInIcon class="size-4" />{{ t('auth.login') }}
          </RouterLink>
          <RouterLink v-if="canRegister" to="/register" class="neo-btn h-10 rounded-xl text-sm" @click="mobileMenu = false">
            {{ t('auth.register') }}
          </RouterLink>
        </div>
      </div>
    </header>

    <!-- 全新量子拓扑首屏（居中聚光 + 3D 悬浮交互控制台） -->
    <section class="dark relative isolate overflow-hidden bg-[#030712] pt-28 pb-20 text-slate-100 sm:pt-36 sm:pb-28">
      <canvas ref="canvas" class="pointer-events-none absolute inset-0 -z-10 size-full" />
      <div class="neo-aurora pointer-events-none absolute inset-0 -z-10" />
      <div class="neo-vignette pointer-events-none absolute inset-0 -z-10" />

      <div class="relative z-10 mx-auto max-w-6xl px-4 sm:px-8">
        <!-- 居中主视觉 -->
        <div class="mx-auto max-w-3xl text-center">
          <div class="neo-in inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-1.5 text-xs font-medium text-cyan-100 backdrop-blur-md">
            <span class="relative flex size-2">
              <span class="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span class="relative inline-flex size-2 rounded-full bg-emerald-400" />
            </span>
            <span>{{ badgeText }}</span>
            <span class="hidden border-s border-white/15 ps-2 font-mono text-[10px] text-cyan-300/80 sm:inline">
              {{ meshStats.nodes }} NODES · {{ meshStats.links }} LINKS
            </span>
          </div>

          <h1 class="neo-in neo-headline mt-6 text-4xl leading-[1.12] font-extrabold tracking-tight sm:text-6xl lg:text-7xl" style="--d: 80ms">
            {{ name }}
          </h1>

          <p class="neo-in mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-300/85 sm:text-lg" style="--d: 160ms">
            {{ desc }}
          </p>

          <div class="neo-in mt-9 flex flex-wrap items-center justify-center gap-3.5" style="--d: 240ms">
            <RouterLink :to="startTo" class="neo-btn group h-12 rounded-xl px-7 text-base">
              {{ t('home.start') }}
              <ArrowRightIcon class="size-4 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100" />
            </RouterLink>
            <RouterLink
              to="/login"
              class="inline-flex h-12 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-7 text-base font-medium text-slate-100 backdrop-blur-md transition hover:border-cyan-400/45 hover:bg-white/10"
            >
              <LogInIcon class="size-4" />{{ t('home.login') }}
            </RouterLink>
          </div>
        </div>

        <!-- 3D 视差悬浮全息交互控制台预览舱 -->
        <div
          id="preview"
          class="neo-in mx-auto mt-14 max-w-4xl scroll-mt-24 [perspective:1200px]"
          style="--d: 320ms"
          @pointermove="onStageMove"
          @pointerleave="onStageLeave"
        >
          <div
            class="neo-deck relative overflow-hidden rounded-3xl border border-white/14 bg-slate-950/78 shadow-2xl backdrop-blur-2xl transition-transform duration-300 ease-out"
            :style="{ transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)` }"
          >
            <!-- 顶部窗栏与交互 Tab -->
            <div class="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-white/[0.03] px-4 py-3 sm:px-6">
              <div class="flex items-center gap-2">
                <span class="size-2.5 rounded-full bg-rose-400/80" />
                <span class="size-2.5 rounded-full bg-amber-400/80" />
                <span class="size-2.5 rounded-full bg-emerald-400/80" />
                <span class="ms-2 hidden items-center gap-1.5 font-mono text-[11px] text-slate-400 sm:inline-flex">
                  <TerminalIcon class="size-3.5 text-cyan-400" />{{ name }} · LIVE MATRIX
                </span>
              </div>

              <div class="flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-black/40 p-1">
                <button
                  v-for="tb in previewTabs"
                  :key="tb.id"
                  type="button"
                  :class="[
                    'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-all',
                    activePreview === tb.id ? 'bg-primary text-white shadow' : 'text-slate-400 hover:text-slate-100',
                  ]"
                  @click="activePreview = tb.id"
                >
                  <component :is="tb.icon" class="size-3.5" />
                  <span>{{ tb.label }}</span>
                </button>
              </div>
            </div>

            <!-- 交互预览内容区 -->
            <div class="p-4 sm:p-6">
              <!-- Tab 1: 智能节点路由 -->
              <div v-if="activePreview === 'mesh'" class="grid gap-4 md:grid-cols-[1.2fr_1fr]">
                <div class="space-y-2.5">
                  <div
                    v-for="nd in previewNodes"
                    :key="nd.region"
                    class="flex items-center gap-3 rounded-xl border border-white/8 bg-white/[0.03] px-3.5 py-2.5 transition hover:border-cyan-400/35 hover:bg-white/[0.06]"
                  >
                    <span class="relative flex size-2 shrink-0">
                      <span class="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                      <span class="relative inline-flex size-2 rounded-full bg-emerald-400" />
                    </span>
                    <div class="min-w-0 flex-1">
                      <div class="truncate text-sm font-medium text-slate-100">{{ nd.region }}</div>
                      <div class="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          class="h-full rounded-full"
                          :style="{ width: `${nd.load}%`, background: 'linear-gradient(90deg, var(--pro-accent), var(--pro-accent-2))' }"
                        />
                      </div>
                    </div>
                    <span class="rounded-md border border-cyan-400/25 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] text-cyan-200">{{ nd.proto }}</span>
                    <span class="w-12 text-end font-mono text-xs text-emerald-400 tabular-nums">{{ nd.ping }}</span>
                  </div>
                </div>

                <div class="flex flex-col justify-between rounded-2xl border border-white/10 bg-gradient-to-br from-cyan-500/12 via-slate-900/70 to-indigo-500/12 p-4">
                  <div>
                    <div class="font-mono text-[10px] tracking-widest text-cyan-300/80 uppercase">TELEMETRY STATUS</div>
                    <div class="mt-2 font-mono text-3xl font-bold text-white tabular-nums">99.98<span class="text-lg text-cyan-400">%</span></div>
                    <p class="mt-1 text-xs text-slate-400">{{ isZh ? '全链路实时加密与智能动态路由调度' : 'Encrypted low-latency global routing' }}</p>
                  </div>
                  <div class="mt-4 grid grid-cols-2 gap-2 text-center font-mono">
                    <div class="rounded-xl border border-white/10 bg-black/30 p-2.5">
                      <div class="text-base font-bold text-cyan-300 tabular-nums">{{ meshStats.pulses }}</div>
                      <div class="text-[10px] text-slate-400">ACTIVE FLOWS</div>
                    </div>
                    <div class="rounded-xl border border-white/10 bg-black/30 p-2.5">
                      <div class="text-base font-bold text-emerald-400">TLS 1.3</div>
                      <div class="text-[10px] text-slate-400">ZERO TRUST</div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Tab 2: 多订阅隔离 -->
              <div v-else-if="activePreview === 'subs'" class="grid gap-3.5 sm:grid-cols-2">
                <div class="rounded-2xl border border-cyan-400/30 bg-cyan-500/8 p-4">
                  <div class="flex items-center justify-between">
                    <span class="font-semibold text-white">{{ isZh ? '主订阅 · 个人高速' : 'Primary · Personal' }}</span>
                    <span class="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] text-emerald-300">{{ isZh ? '运行中' : 'ACTIVE' }}</span>
                  </div>
                  <div class="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
                    <div class="h-full w-2/5 rounded-full" style="background: linear-gradient(90deg, var(--pro-accent), var(--pro-accent-2))" />
                  </div>
                  <div class="mt-2 flex justify-between font-mono text-xs text-slate-300">
                    <span>200 GB / 500 GB</span>
                    <span class="text-cyan-300">40%</span>
                  </div>
                </div>
                <div class="rounded-2xl border border-indigo-400/30 bg-indigo-500/8 p-4">
                  <div class="flex items-center justify-between">
                    <span class="font-semibold text-white">{{ isZh ? '扩展订阅 · 团队专线' : 'Extra · Team Dedicated' }}</span>
                    <span class="rounded-full bg-indigo-500/20 px-2 py-0.5 text-[10px] text-indigo-200">{{ isZh ? '独立配额' : 'ISOLATED' }}</span>
                  </div>
                  <div class="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
                    <div class="h-full w-1/4 rounded-full bg-gradient-to-r from-violet-400 to-fuchsia-400" />
                  </div>
                  <div class="mt-2 flex justify-between font-mono text-xs text-slate-300">
                    <span>125 GB / 500 GB</span>
                    <span class="text-indigo-300">25%</span>
                  </div>
                </div>
              </div>

              <!-- Tab 3: 全平台一键导入 -->
              <div v-else class="grid gap-2.5 sm:grid-cols-3">
                <div
                  v-for="c in clients.slice(0, 6)"
                  :key="c"
                  class="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-3 text-sm text-slate-200"
                >
                  <CheckCircle2Icon class="size-4 shrink-0 text-emerald-400" />
                  <span class="truncate font-medium">{{ c }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        <!-- 居中对齐的精致协议支持矩阵（与预览舱同宽，无生硬通栏割裂） -->
        <div class="neo-in mx-auto mt-10 max-w-4xl text-center" style="--d: 400ms">
          <div class="mb-3 font-mono text-[10px] tracking-[0.26em] text-slate-400/80 uppercase">
            {{ isZh ? '原生支持的传输协议' : 'SUPPORTED PROTOCOLS' }}
          </div>
          <div class="flex flex-wrap items-center justify-center gap-2">
            <span
              v-for="p in protocols"
              :key="p"
              class="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1 font-mono text-[11px] tracking-wider text-slate-200/85 backdrop-blur-md transition hover:border-cyan-400/40 hover:bg-cyan-500/10 hover:text-cyan-100"
            >
              <ZapIcon class="size-3 text-cyan-400" />{{ p }}
            </span>
          </div>
        </div>
      </div>
    </section>

    <!-- 非对称 Bento 特性矩阵 -->
    <section id="features" class="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-8 sm:py-28">
      <div v-reveal class="mx-auto max-w-2xl text-center">
        <span class="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 font-mono text-[11px] tracking-[0.2em] text-primary uppercase">
          {{ t('home.featuresEyebrow') }}
        </span>
        <h2 class="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">{{ t('home.featuresTitle') }}</h2>
        <p class="mt-3 text-muted-foreground">{{ t('home.featuresDesc') }}</p>
      </div>

      <div class="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div v-for="(f, i) in features" :key="f.key" v-reveal="i * 60" :class="f.span">
          <div
            class="pro-card-interactive pro-glass group flex h-full flex-col justify-between rounded-2xl border border-border/80 p-6"
            @pointermove="spot"
          >
            <div class="pro-card-spotlight pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
            <div class="relative flex items-start justify-between gap-4">
              <div :class="['grid size-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white shadow-lg', f.accent]">
                <component :is="f.icon" class="size-5" />
              </div>
              <span class="font-mono text-xs text-muted-foreground/50">0{{ i + 1 }}</span>
            </div>
            <div class="relative mt-6">
              <h3 class="text-lg font-semibold">{{ t(`home.features.${f.key}.title`) }}</h3>
              <p class="mt-2 text-sm leading-relaxed text-muted-foreground">{{ t(`home.features.${f.key}.desc`) }}</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 交互式三步快速接入 -->
    <section id="steps" class="border-y border-border/70 bg-muted/25 scroll-mt-20">
      <div class="mx-auto max-w-7xl px-4 py-20 sm:px-8 sm:py-24">
        <div v-reveal class="mx-auto max-w-2xl text-center">
          <div class="font-mono text-xs tracking-[0.26em] text-primary uppercase">{{ t('home.stepsEyebrow') }}</div>
          <h2 class="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">{{ t('home.stepsTitle') }}</h2>
        </div>

        <div class="mt-12 grid gap-4 md:grid-cols-3">
          <button
            v-for="(s, i) in steps"
            :key="s.key"
            v-reveal="i * 100"
            type="button"
            :class="[
              'pro-glass relative rounded-2xl border p-6 text-start transition-all duration-300',
              activeStep === i ? 'border-primary/60 shadow-lg ring-1 ring-primary/30' : 'border-border/80 hover:border-primary/35',
            ]"
            @mouseenter="activeStep = i"
            @click="activeStep = i"
          >
            <div class="flex items-center justify-between">
              <div
                :class="[
                  'grid size-12 place-items-center rounded-xl transition-all',
                  activeStep === i ? 'text-white shadow-md' : 'bg-primary/10 text-primary',
                ]"
                :style="activeStep === i ? { background: 'linear-gradient(135deg, var(--pro-accent), var(--pro-accent-2))' } : undefined"
              >
                <component :is="s.icon" class="size-5" />
              </div>
              <span class="font-mono text-2xl font-bold text-primary/30">0{{ i + 1 }}</span>
            </div>
            <h3 class="mt-5 text-lg font-semibold">{{ t(`home.steps.${s.key}.title`) }}</h3>
            <p class="mt-2 text-sm leading-relaxed text-muted-foreground">{{ t(`home.steps.${s.key}.desc`) }}</p>
          </button>
        </div>
      </div>
    </section>

    <!-- 全息流光结尾 CTA -->
    <section class="mx-auto max-w-7xl px-4 py-20 sm:px-8 sm:py-24">
      <div v-reveal class="neo-cta dark relative isolate overflow-hidden rounded-3xl px-6 py-14 text-center sm:px-12 sm:py-16">
        <div class="pro-bg-grid pointer-events-none absolute inset-0 -z-10 opacity-60" />
        <h2 class="text-2xl font-bold tracking-tight text-slate-50 sm:text-4xl">{{ t('home.ctaTitle') }}</h2>
        <p class="mx-auto mt-4 max-w-xl text-sm text-slate-300/80 sm:text-base">{{ t('home.ctaDesc') }}</p>
        <div class="mt-8 flex flex-wrap justify-center gap-3">
          <RouterLink :to="startTo" class="neo-btn group h-12 rounded-xl px-8 text-base">
            {{ t('home.start') }}
            <ArrowRightIcon class="size-4 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100" />
          </RouterLink>
        </div>
      </div>
    </section>

    <footer class="border-t border-border/70">
      <div class="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:px-8">
        <span>© {{ year }} {{ name }} · {{ t('home.rights') }}</span>
        <div class="flex items-center gap-5">
          <a v-if="cfg.site.terms_url" :href="cfg.site.terms_url" target="_blank" rel="noopener" class="hover:text-foreground">{{ t('auth.terms') }}</a>
          <RouterLink to="/login" class="hover:text-foreground">{{ t('auth.login') }}</RouterLink>
          <RouterLink v-if="canRegister" to="/register" class="hover:text-foreground">{{ t('auth.register') }}</RouterLink>
        </div>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.neo-aurora {
  background:
    radial-gradient(58% 45% at 50% 0%, color-mix(in srgb, var(--pro-accent) 26%, transparent), transparent 72%),
    radial-gradient(45% 42% at 12% 35%, color-mix(in srgb, var(--pro-accent-2) 18%, transparent), transparent 70%),
    radial-gradient(45% 42% at 88% 35%, color-mix(in srgb, var(--pro-accent) 16%, transparent), transparent 70%);
}
.neo-vignette {
  background: linear-gradient(to bottom, transparent 60%, var(--background) 100%);
}
.neo-headline {
  background: linear-gradient(100deg, #ffffff 15%, var(--pro-accent) 55%, var(--pro-accent-2) 95%);
  background-size: 180% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: neo-shine 6s ease-in-out infinite alternate;
}
.neo-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  font-weight: 600;
  color: #fff;
  background: linear-gradient(135deg, var(--pro-accent), var(--pro-accent-2));
  box-shadow: 0 0 0 1px rgb(255 255 255 / 0.22) inset, 0 10px 32px -8px var(--pro-glow);
  transition: box-shadow 0.25s, transform 0.18s, filter 0.2s;
}
.neo-btn:hover {
  filter: brightness(1.08);
  box-shadow: 0 0 0 1px rgb(255 255 255 / 0.4) inset, 0 14px 40px -6px var(--pro-glow);
}
.neo-btn:active {
  transform: translateY(1px);
}
.neo-deck::before {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  border-radius: inherit;
  padding: 1px;
  background: linear-gradient(135deg, color-mix(in srgb, var(--pro-accent) 55%, transparent), transparent 40%, color-mix(in srgb, var(--pro-accent-2) 45%, transparent));
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
}
.neo-in {
  animation: neo-in 0.8s cubic-bezier(0.2, 0.75, 0.2, 1) both;
  animation-delay: var(--d, 0ms);
}
.neo-cta {
  background: #050b1a;
}
.neo-cta::before {
  content: '';
  position: absolute;
  inset: -60%;
  z-index: -2;
  background: conic-gradient(from 0deg, transparent 0 60%, var(--pro-accent) 76%, var(--pro-accent-2) 86%, transparent 96%);
  animation: neo-spin 7s linear infinite;
}
.neo-cta::after {
  content: '';
  position: absolute;
  inset: 1px;
  z-index: -1;
  border-radius: calc(1.5rem - 1px);
  background:
    radial-gradient(60% 80% at 50% 0%, color-mix(in srgb, var(--pro-accent) 24%, transparent), transparent 70%),
    #050b1a;
}

@keyframes neo-shine {
  to { background-position: 100% 0; }
}
@keyframes neo-in {
  from { opacity: 0; transform: translateY(16px); }
}
@keyframes neo-spin {
  to { transform: rotate(1turn); }
}
:global(.home-reveal) {
  opacity: 0;
  transform: translateY(24px);
  transition: opacity 0.75s cubic-bezier(0.2, 0.7, 0.2, 1), transform 0.75s cubic-bezier(0.2, 0.7, 0.2, 1);
}
:global(.home-reveal.is-in) {
  opacity: 1;
  transform: none;
}
@media (prefers-reduced-motion: reduce) {
  .neo-headline, .neo-in, .neo-cta::before { animation: none; }
  :global(.home-reveal) { opacity: 1; transform: none; transition: none; }
}
</style>
