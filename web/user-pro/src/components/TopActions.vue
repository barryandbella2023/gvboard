<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { LanguagesIcon, MoonIcon, SunIcon, MonitorIcon, CheckIcon, SparklesIcon, RotateCcwIcon } from '@lucide/vue'
import { Button } from '@gv/shared/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@gv/shared/ui/dropdown-menu'
import { locales, setLocale } from '@base/i18n'
import { activePreset, appearance, isDark, presets, setAppearance, setUserAccent, userAccent } from '../theme'

const { t, locale } = useI18n()
const isZh = computed(() => String(locale.value).startsWith('zh'))
const current = computed(() => locales.find((l) => l.value === locale.value)?.label || '')
const modes = computed(() => [
  { key: 'dark', label: t('common.dark'), icon: MoonIcon },
  { key: 'light', label: t('common.light'), icon: SunIcon },
  { key: 'auto', label: t('common.auto'), icon: MonitorIcon },
])
</script>

<template>
  <div class="flex items-center gap-1">
    <DropdownMenu>
      <DropdownMenuTrigger as-child>
        <Button variant="ghost" size="icon" class="size-8 rounded-lg hover:bg-primary/10 hover:text-primary" :title="isZh ? '科技配色' : 'Accent'">
          <span class="size-3.5 rounded-full ring-2 ring-background shadow-sm" :style="{ background: activePreset.swatch }" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" class="w-44">
        <DropdownMenuLabel class="flex items-center gap-1.5 text-xs text-muted-foreground">
          <SparklesIcon class="size-3.5 text-primary" />
          {{ isZh ? '科技配色预览' : 'Accent Theme' }}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem v-for="p in presets" :key="p.id" @click="setUserAccent(p.id)">
          <span class="size-3.5 rounded-full shrink-0" :style="{ background: p.swatch }" />
          <span class="flex-1">{{ p.label }}</span>
          <CheckIcon v-if="activePreset.id === p.id" class="size-3.5 text-primary" />
        </DropdownMenuItem>
        <template v-if="userAccent">
          <DropdownMenuSeparator />
          <DropdownMenuItem @click="setUserAccent('')">
            <RotateCcwIcon class="size-3.5" />
            <span>{{ isZh ? '恢复站点默认' : 'Reset Default' }}</span>
          </DropdownMenuItem>
        </template>
      </DropdownMenuContent>
    </DropdownMenu>

    <DropdownMenu>
      <DropdownMenuTrigger as-child>
        <Button variant="ghost" size="sm" class="h-8 gap-1.5 rounded-lg px-2 hover:bg-primary/10 hover:text-primary">
          <LanguagesIcon class="size-4" />
          <span class="hidden text-xs 2xl:inline">{{ current }}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem v-for="l in locales" :key="l.value" @click="setLocale(l.value)">
          <CheckIcon :class="l.value === locale ? 'text-primary' : 'invisible'" />
          {{ l.label }}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>

    <DropdownMenu>
      <DropdownMenuTrigger as-child>
        <Button variant="ghost" size="icon" class="size-8 rounded-lg hover:bg-primary/10 hover:text-primary" :title="t('common.appearance')">
          <MoonIcon v-if="isDark" class="size-4" />
          <SunIcon v-else class="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem v-for="m in modes" :key="m.key" @click="setAppearance(m.key)">
          <component :is="m.icon" class="size-4" />
          {{ m.label }}
          <CheckIcon v-if="(appearance || 'dark') === m.key" class="ms-auto size-3.5 text-primary" />
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </div>
</template>
