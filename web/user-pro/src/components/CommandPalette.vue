<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type Component } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { SearchIcon, CopyIcon, MoonIcon, SunIcon, SparklesIcon, CornerDownLeftIcon, ArrowRightIcon } from '@lucide/vue'
import { Dialog, DialogContent, DialogTitle } from '@gv/shared/ui/dialog'
import { clientOnly, subs } from '@base/store'
import { copy } from '@base/ui'
import type { NavItem } from '@base/router'
import { isDark, presets, setAppearance, setUserAccent } from '../theme'

const props = defineProps<{
  open: boolean
  items: NavItem[]
  labelOf: (n: NavItem) => string
}>()
const emit = defineEmits<{ 'update:open': [v: boolean] }>()

const { t, locale } = useI18n()
const router = useRouter()
const query = ref('')
const activeIdx = ref(0)
const inputEl = ref<HTMLInputElement>()
const isZh = computed(() => String(locale.value).startsWith('zh'))

interface ActionEntry {
  id: string
  title: string
  subtitle?: string
  group: string
  icon: Component
  swatch?: string
  run: () => void
}

const primarySub = computed(() => subs.value.find((s) => s.is_primary) || subs.value[0])

const allEntries = computed<ActionEntry[]>(() => {
  const navEntries: ActionEntry[] = props.items.map((n) => ({
    id: `nav:${n.key}`,
    title: props.labelOf(n),
    subtitle: n.path,
    group: t(`nav.groups.${n.group}`) || (isZh.value ? '导航' : 'Navigation'),
    icon: n.icon,
    run: () => router.push(n.path),
  }))

  const quickEntries: ActionEntry[] = []
  if (!clientOnly.value && primarySub.value?.subscribe_url) {
    quickEntries.push({
      id: 'quick:copy-sub',
      title: t('sub.copyLink'),
      subtitle: primarySub.value.plan?.name || primarySub.value.name || '',
      group: isZh.value ? '快捷操作' : 'Quick Actions',
      icon: CopyIcon,
      run: () => copy(primarySub.value!.subscribe_url),
    })
  }
  quickEntries.push({
    id: 'quick:toggle-dark',
    title: isDark.value ? (isZh.value ? '切换至钛白浅色模式' : 'Switch to Light Mode') : (isZh.value ? '切换至深空暗色模式' : 'Switch to Dark Mode'),
    group: isZh.value ? '快捷操作' : 'Quick Actions',
    icon: isDark.value ? SunIcon : MoonIcon,
    run: () => setAppearance(isDark.value ? 'light' : 'dark'),
  })
  for (const p of presets) {
    quickEntries.push({
      id: `accent:${p.id}`,
      title: `${isZh.value ? '切换配色：' : 'Accent: '}${p.label}`,
      group: isZh.value ? '主题配色' : 'Accent Colors',
      icon: SparklesIcon,
      swatch: p.swatch,
      run: () => setUserAccent(p.id),
    })
  }
  return [...navEntries, ...quickEntries]
})

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return allEntries.value
  return allEntries.value.filter(
    (e) =>
      e.title.toLowerCase().includes(q) ||
      (e.subtitle && e.subtitle.toLowerCase().includes(q)) ||
      e.group.toLowerCase().includes(q),
  )
})

watch(
  () => props.open,
  async (v) => {
    if (v) {
      query.value = ''
      activeIdx.value = 0
      await nextTick()
      inputEl.value?.focus()
    }
  },
)

watch(filtered, () => {
  activeIdx.value = 0
})

function execute(entry?: ActionEntry) {
  if (!entry) return
  emit('update:open', false)
  entry.run()
}

function onKey(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    emit('update:open', !props.open)
    return
  }
  if (!props.open) return
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    if (filtered.value.length) activeIdx.value = (activeIdx.value + 1) % filtered.value.length
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    if (filtered.value.length) activeIdx.value = (activeIdx.value - 1 + filtered.value.length) % filtered.value.length
  } else if (e.key === 'Enter') {
    e.preventDefault()
    execute(filtered.value[activeIdx.value])
  }
}

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent :show-close-button="false" class="gap-0 overflow-hidden border-primary/25 bg-popover/95 p-0 sm:max-w-lg">
      <DialogTitle class="sr-only">{{ isZh ? '快捷指令面板' : 'Command Palette' }}</DialogTitle>
      <div class="flex items-center gap-2.5 border-b border-border/70 px-4 py-3">
        <SearchIcon class="size-4 shrink-0 text-primary" />
        <input
          ref="inputEl"
          v-model="query"
          type="text"
          :placeholder="isZh ? '搜索页面、插件、复制订阅或切换配色...' : 'Search pages, actions, themes...'"
          class="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
        <kbd class="hidden rounded border border-border/70 bg-muted/70 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline">ESC</kbd>
      </div>
      <div class="max-h-80 overflow-y-auto p-2">
        <div v-if="!filtered.length" class="py-10 text-center text-sm text-muted-foreground">
          {{ isZh ? '未找到匹配项' : 'No matching commands' }}
        </div>
        <button
          v-for="(item, idx) in filtered"
          :key="item.id"
          type="button"
          :class="[
            'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-start text-sm transition-colors',
            idx === activeIdx ? 'bg-primary/15 text-foreground' : 'text-foreground/85 hover:bg-accent/60',
          ]"
          @mouseenter="activeIdx = idx"
          @click="execute(item)"
        >
          <span
            v-if="item.swatch"
            class="flex size-7 shrink-0 items-center justify-center rounded-md border border-border/60 bg-background/60"
          >
            <span class="size-3.5 rounded-full" :style="{ background: item.swatch }" />
          </span>
          <span
            v-else
            :class="[
              'flex size-7 shrink-0 items-center justify-center rounded-md transition-colors',
              idx === activeIdx ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/80 text-muted-foreground',
            ]"
          >
            <component :is="item.icon" class="size-3.5" />
          </span>
          <div class="min-w-0 flex-1">
            <div class="truncate font-medium">{{ item.title }}</div>
            <div v-if="item.subtitle" class="truncate font-mono text-[11px] text-muted-foreground">{{ item.subtitle }}</div>
          </div>
          <span class="shrink-0 rounded bg-muted/70 px-1.5 py-0.5 text-[10px] text-muted-foreground">{{ item.group }}</span>
          <ArrowRightIcon v-if="idx === activeIdx" class="size-3.5 shrink-0 text-primary" />
        </button>
      </div>
      <div class="flex items-center justify-between border-t border-border/70 bg-muted/30 px-4 py-2 text-[11px] text-muted-foreground">
        <span class="inline-flex items-center gap-1.5">
          <CornerDownLeftIcon class="size-3" />{{ isZh ? '回车执行' : 'Enter to select' }}
        </span>
        <span class="font-mono">Ctrl / ⌘ + K</span>
      </div>
    </DialogContent>
  </Dialog>
</template>
