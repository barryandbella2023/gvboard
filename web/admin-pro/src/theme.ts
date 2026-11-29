import { computed, ref, watchEffect } from 'vue'
import { useColorMode } from '@vueuse/core'
import { store } from '@base/api'

export interface AdminAccentPreset {
  id: string
  label: string
  primary: string
  secondary: string
  glow: string
  swatch: string
}

export const adminPresets: AdminAccentPreset[] = [
  {
    id: 'cyber',
    label: '赛博青蓝',
    primary: '#06b6d4',
    secondary: '#3b82f6',
    glow: 'rgba(6, 182, 212, 0.36)',
    swatch: 'linear-gradient(135deg, #06b6d4, #3b82f6)',
  },
  {
    id: 'indigo',
    label: '星际电蓝',
    primary: '#3b82f6',
    secondary: '#6366f1',
    glow: 'rgba(99, 102, 241, 0.38)',
    swatch: 'linear-gradient(135deg, #3b82f6, #6366f1)',
  },
  {
    id: 'nebula',
    label: '星云紫晶',
    primary: '#8b5cf6',
    secondary: '#ec4899',
    glow: 'rgba(139, 92, 246, 0.38)',
    swatch: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
  },
  {
    id: 'matrix',
    label: '矩阵翠绿',
    primary: '#10b981',
    secondary: '#06b6d4',
    glow: 'rgba(16, 185, 129, 0.36)',
    swatch: 'linear-gradient(135deg, #10b981, #06b6d4)',
  },
  {
    id: 'quantum',
    label: '量子熔金',
    primary: '#f59e0b',
    secondary: '#f97316',
    glow: 'rgba(245, 158, 11, 0.36)',
    swatch: 'linear-gradient(135deg, #f59e0b, #f97316)',
  },
]

const legacyMap: Record<string, string> = {
  default: 'cyber',
  darkblue: 'indigo',
  black: 'nebula',
  green: 'matrix',
}

const serverColor = ref('cyber')
export const adminAccent = ref(store.get('pro_admin_accent') || '')

export function setAdminAccent(id: string) {
  adminAccent.value = id
  store.set('pro_admin_accent', id)
}

export const activeAdminPreset = computed<AdminAccentPreset>(() => {
  const raw = adminAccent.value || serverColor.value || 'cyber'
  const mapped = legacyMap[raw] || raw
  const found = adminPresets.find((p) => p.id === mapped)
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
  return adminPresets[0]
})

let initialized = false

export function applyThemeColor(name: string) {
  serverColor.value = name || 'cyber'
  if (initialized) return
  initialized = true
  watchEffect(() => {
    const root = document.documentElement
    root.classList.add('pro-admin')
    const p = activeAdminPreset.value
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

export const colorMode = useColorMode({ storageKey: 'gv-admin-pro-color-mode', initialValue: 'dark' })
