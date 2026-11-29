import { computed, ref, watchEffect } from 'vue'
import { cfg, store } from '@base/api'

export interface AccentPreset {
  id: string
  label: string
  primary: string
  secondary: string
  glow: string
  swatch: string
}

/** 科技感强调色方案（兼容 default 原色名） */
export const presets: AccentPreset[] = [
  {
    id: 'cyber',
    label: '赛博青蓝',
    primary: '#06b6d4',
    secondary: '#3b82f6',
    glow: 'rgba(6, 182, 212, 0.38)',
    swatch: 'linear-gradient(135deg, #06b6d4, #3b82f6)',
  },
  {
    id: 'nebula',
    label: '星云紫晶',
    primary: '#8b5cf6',
    secondary: '#ec4899',
    glow: 'rgba(139, 92, 246, 0.40)',
    swatch: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
  },
  {
    id: 'matrix',
    label: '矩阵翠绿',
    primary: '#10b981',
    secondary: '#06b6d4',
    glow: 'rgba(16, 185, 129, 0.38)',
    swatch: 'linear-gradient(135deg, #10b981, #06b6d4)',
  },
  {
    id: 'quantum',
    label: '量子熔金',
    primary: '#f59e0b',
    secondary: '#ef4444',
    glow: 'rgba(245, 158, 11, 0.36)',
    swatch: 'linear-gradient(135deg, #f59e0b, #f97316)',
  },
  {
    id: 'aurora',
    label: '极光星红',
    primary: '#f43f5e',
    secondary: '#8b5cf6',
    glow: 'rgba(244, 63, 94, 0.38)',
    swatch: 'linear-gradient(135deg, #f43f5e, #8b5cf6)',
  },
]

const legacyAlias: Record<string, string> = {
  default: 'cyber',
  darkblue: 'cyber',
  green: 'matrix',
  black: 'nebula',
}

const media = window.matchMedia('(prefers-color-scheme: dark)')
const systemDark = ref(media.matches)
media.addEventListener?.('change', (e) => (systemDark.value = e.matches))

/** 用户手动选择的外观：auto / light / dark，未选择时取主题配置（默认 dark） */
export const appearance = ref(store.get('pro_appearance') || store.get('appearance') || '')

export function setAppearance(v: string) {
  appearance.value = v
  store.set('pro_appearance', v)
  store.set('appearance', v)
}

/** 用户手动选择的配色预览（优先于主题配置，为空则跟随站点管理员配置） */
export const userAccent = ref(store.get('pro_accent') || '')

export function setUserAccent(v: string) {
  userAccent.value = v
  store.set('pro_accent', v)
}

export const isDark = computed(() => {
  const mode = appearance.value || String(cfg.value.theme.config.dark_mode || 'dark')
  return mode === 'dark' || (mode === 'auto' && systemDark.value)
})

export const visualFx = computed(() => {
  const fx = String(cfg.value.theme.config.visual_fx || 'full')
  return fx === 'minimal' || fx === 'balanced' ? fx : 'full'
})

export const activePreset = computed<AccentPreset>(() => {
  const raw = userAccent.value || String(cfg.value.theme.config.theme_color || 'cyber')
  const mapped = legacyAlias[raw] || raw
  const found = presets.find((p) => p.id === mapped)
  if (found) return found
  if (raw.startsWith('#')) {
    return {
      id: raw,
      label: raw,
      primary: raw,
      secondary: '#3b82f6',
      glow: 'rgba(6, 182, 212, 0.35)',
      swatch: raw,
    }
  }
  return presets[0]
})

/** 把外观、科技配色与视觉特效同步到页面根节点 */
export function applyTheme() {
  watchEffect(() => {
    const root = document.documentElement
    root.classList.add('pro-theme')
    root.classList.toggle('dark', isDark.value)
    root.dataset.proFx = visualFx.value
    const p = activePreset.value
    root.style.setProperty('--primary', p.primary)
    root.style.setProperty('--ring', p.primary)
    root.style.setProperty('--sidebar-primary', p.primary)
    root.style.setProperty('--primary-foreground', '#ffffff')
    root.style.setProperty('--sidebar-primary-foreground', '#ffffff')
    root.style.setProperty('--pro-accent', p.primary)
    root.style.setProperty('--pro-accent-2', p.secondary)
    root.style.setProperty('--pro-glow', p.glow)
  })
}

/** 插入管理员配置的自定义 HTML（客服脚本等），其中的脚本需要重新创建才会执行。 */
export function injectCustomHTML(html: string) {
  if (!html) return
  const box = document.createElement('div')
  box.innerHTML = html
  for (const old of Array.from(box.querySelectorAll('script'))) {
    const s = document.createElement('script')
    for (const a of Array.from(old.attributes)) s.setAttribute(a.name, a.value)
    s.text = old.text
    old.replaceWith(s)
  }
  document.body.appendChild(box)
}
