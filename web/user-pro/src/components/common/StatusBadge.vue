<script setup lang="ts">
import { computed } from 'vue'

export type Tone = 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info'

const props = withDefaults(defineProps<{ tone?: Tone; dot?: boolean }>(), { tone: 'default', dot: false })

const cls: Record<Tone, string> = {
  default: 'border-border/70 bg-muted/70 text-muted-foreground',
  primary: 'border-primary/30 bg-primary/12 text-primary',
  success: 'border-emerald-500/30 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400',
  warning: 'border-amber-500/35 bg-amber-500/15 text-amber-700 dark:text-amber-300',
  danger: 'border-destructive/35 bg-destructive/12 text-destructive',
  info: 'border-sky-500/30 bg-sky-500/12 text-sky-600 dark:text-sky-400',
}
const dotCls: Record<Tone, string> = {
  default: 'bg-muted-foreground',
  primary: 'bg-primary',
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  danger: 'bg-destructive',
  info: 'bg-sky-500',
}
const pulse = computed(() => props.dot && (props.tone === 'success' || props.tone === 'primary'))
const klass = computed(() => cls[props.tone])
</script>

<template>
  <span :class="['inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium', klass]">
    <span v-if="dot" class="relative flex size-1.5">
      <span v-if="pulse" :class="['absolute inline-flex size-full animate-ping rounded-full opacity-75', dotCls[tone]]" />
      <span :class="['relative inline-flex size-1.5 rounded-full', dotCls[tone]]" />
    </span>
    <slot />
  </span>
</template>
