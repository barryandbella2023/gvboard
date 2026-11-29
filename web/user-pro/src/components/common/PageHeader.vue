<script setup lang="ts">
defineProps<{ title: string; description?: string }>()
</script>

<template>
  <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div class="min-w-0">
      <div class="flex items-center gap-2.5">
        <span
          class="h-5 w-1 shrink-0 rounded-full"
          style="background: linear-gradient(180deg, var(--pro-accent), var(--pro-accent-2)); box-shadow: 0 0 12px var(--pro-glow)"
        />
        <h1 class="truncate text-xl font-semibold tracking-tight sm:text-2xl">{{ title }}</h1>
      </div>
      <p v-if="description" class="mt-1.5 ps-3.5 text-sm text-muted-foreground">{{ description }}</p>
    </div>
    <div v-if="$slots.default" class="flex flex-wrap items-center gap-2">
      <slot />
    </div>
  </div>
</template>
