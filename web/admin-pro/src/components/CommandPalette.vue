<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type Component } from 'vue'
import { useRouter } from 'vue-router'
import { SearchIcon, MoonIcon, SunIcon, SparklesIcon, CornerDownLeftIcon, ArrowRightIcon, ExternalLinkIcon } from '@lucide/vue'
import { Dialog, DialogContent, DialogTitle } from '@gv/shared/ui/dialog'
import type { MenuItem } from '@base/router'
import { adminPresets, colorMode, setAdminAccent } from '../theme'

const props = defineProps<{
  open: boolean
  items: MenuItem[]
  icons: Record<string, Component>
}>()
const emit = defineEmits<{ 'update:open': [v: boolean] }>()

const router = useRouter()
const query = ref('')
const activeIdx = ref(0)
const inputEl = ref<HTMLInputElement>()

interface Entry {
  id: string
  title: string
  subtitle?: string
  group: string
  icon: Component
  swatch?: string
  run: () => void
}

const allEntries = computed<Entry[]>(() => {
  const navEntries: Entry[] = props.items.map((m) => ({
    id: `nav:${m.path}`,
    title: m.title,
    subtitle: m.path,
    group: m.group || '核心',
    icon: props.icons[m.path] || SparklesIcon,
    run: () => router.push(m.path),
  }))

  const quick: Entry[] = [
    {
      id: 'quick:dark',
      title: colorMode.value === 'dark' ? '切换至钛白浅色模式' : '切换至深空暗色模式',
      group: '快捷操作',
      icon: colorMode.value === 'dark' ? SunIcon : MoonIcon,
      run: () => {
        colorMode.value = colorMode.value === 'dark' ? 'light' : 'dark'
      },
    },
    {
      id: 'quick:user-site',
      title: '新窗口打开用户端前台',
      subtitle: '/',
      group: '快捷操作',
      icon: ExternalLinkIcon,
      run: () => window.open('/', '_blank', 'noopener'),
    },
    ...adminPresets.map((p) => ({
      id: `accent:${p.id}`,
      title: `切换科技配色：${p.label}`,
      group: '主题配色',
      icon: SparklesIcon,
      swatch: p.swatch,
      run: () => setAdminAccent(p.id),
    })),
  ]

  return [...navEntries, ...quick]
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

function execute(e?: Entry) {
  if (!e) return
  emit('update:open', false)
  e.run()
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
      <DialogTitle class="sr-only">管理端快捷指令台</DialogTitle>
      <div class="flex items-center gap-2.5 border-b border-border/70 px-4 py-3">
        <SearchIcon class="size-4 shrink-0 text-primary" />
        <input
          ref="inputEl"
          v-model="query"
          type="text"
          placeholder="搜索管理页面、功能分组或切换主题配色..."
          class="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
        <kbd class="hidden rounded border border-border/70 bg-muted/70 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline">ESC</kbd>
      </div>
      <div class="max-h-80 overflow-y-auto p-2">
        <div v-if="!filtered.length" class="py-10 text-center text-sm text-muted-foreground">未找到匹配指令</div>
        <button
          v-for="(item, idx) in filtered"
          :key="item.id"
          type="button"
          :class="[
            'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors',
            idx === activeIdx ? 'bg-primary/15 text-foreground' : 'text-foreground/85 hover:bg-accent/60',
          ]"
          @mouseenter="activeIdx = idx"
          @click="execute(item)"
        >
          <span v-if="item.swatch" class="flex size-7 shrink-0 items-center justify-center rounded-md border border-border/60 bg-background/60">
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
        <span class="inline-flex items-center gap-1.5"><CornerDownLeftIcon class="size-3" />回车跳转</span>
        <span class="font-mono">Ctrl / ⌘ + K</span>
      </div>
    </DialogContent>
  </Dialog>
</template>
