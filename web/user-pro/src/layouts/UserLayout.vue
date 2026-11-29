<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import {
  LogOutIcon, UserIcon, SearchIcon, SparklesIcon, ChevronDownIcon, LayoutGridIcon,
  LayoutDashboardIcon, LayersIcon, ShoppingBagIcon, ReceiptTextIcon,
} from '@lucide/vue'
import { Avatar, AvatarFallback, AvatarImage } from '@gv/shared/ui/avatar'
import { Button } from '@gv/shared/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@gv/shared/ui/dropdown-menu'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@gv/shared/ui/sheet'
import { cfg, http, setToken } from '@base/api'
import { confirm } from '@base/ui'
import { nav, navGroups, pluginNavKey, type NavItem } from '@base/router'
import { clearSession, loadBiz, loadMe, loadPluginPages, loadSubs, me, money, pageTitle, pluginPages } from '@base/store'
import { pluginIcon } from '@base/pluginIcons'
import type { Session } from '@base/types'
import TopActions from '../components/TopActions.vue'
import CommandPalette from '../components/CommandPalette.vue'

const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()
const isZh = computed(() => String(locale.value).startsWith('zh'))

const cmdOpen = ref(false)
const moreSheet = ref(false)
const logoFailed = ref(false)

/** 全部导航项（内置 + 动态插件页面） */
const items = computed<NavItem[]>(() => [
  ...nav,
  ...(pluginPages.value || []).map((p) => ({
    path: `/plugin/${p.plugin}/${p.key}`,
    key: pluginNavKey(p.plugin, p.key),
    icon: pluginIcon(p.icon),
    group: navGroups.includes(p.group) ? p.group : 'more',
    title: pageTitle(p),
  })),
])

const active = computed(() =>
  route.params.plugin ? pluginNavKey(String(route.params.plugin), String(route.params.key)) : String(route.meta.nav || ''),
)
const current = computed(() => items.value.find((n) => n.key === active.value))
const label = (n: NavItem) => n.title || t(`nav.${n.key}`)

/** 桌面端顶部一级直达菜单（精选 5 大核心高频入口，保证 1024px+ 宽屏从容舒展不拥挤） */
const primaryKeys = ['dashboard', 'subscriptions', 'plans', 'orders', 'tickets']
const primaryNav = computed(() => primaryKeys.map((k) => items.value.find((n) => n.key === k)).filter(Boolean) as NavItem[])

/** 桌面端「更多」下拉菜单中的剩余页面与插件页 */
const secondaryNav = computed(() => items.value.filter((n) => !primaryKeys.includes(n.key) && n.key !== 'profile'))
const secondaryBuiltin = computed(() => secondaryNav.value.filter((n) => !n.key.startsWith('plugin:')))
const secondaryPlugins = computed(() => secondaryNav.value.filter((n) => n.key.startsWith('plugin:')))
const inSecondary = computed(() => secondaryNav.value.some((n) => n.key === active.value))

/** 移动端底部 4 个高频核心键 + 第 5 键「更多功能中心」 */
const dockKeys = ['dashboard', 'subscriptions', 'plans', 'orders']
const mobileDock = computed(() => [
  { path: '/dashboard', key: 'dashboard', icon: LayoutDashboardIcon, label: t('nav.dashboard') },
  { path: '/subscriptions', key: 'subscriptions', icon: LayersIcon, label: t('nav.subscriptions') },
  { path: '/plans', key: 'plans', icon: ShoppingBagIcon, label: t('nav.plans') },
  { path: '/orders', key: 'orders', icon: ReceiptTextIcon, label: t('nav.orders') },
])
const inMobileMore = computed(() => !!active.value && !dockKeys.includes(active.value))

/** 移动端底部九宫格功能中心：按分组展示全部功能（含插件页） */
const mobileGroups = computed(() =>
  navGroups.map((name) => ({ name, items: items.value.filter((n) => n.group === name) })).filter((g) => g.items.length),
)

function goMobile(path: string) {
  moreSheet.value = false
  router.push(path)
}

async function logout() {
  moreSheet.value = false
  await confirm(t('common.logoutConfirm'), async () => {
    try {
      const list = await http.get<Session[]>('/user/sessions')
      const cur = list.find((s) => s.current)
      if (cur) await http.del(`/user/sessions/${encodeURIComponent(cur.id)}`)
    } catch {
      /* 会话已失效时直接退出 */
    }
    setToken('')
    clearSession()
    router.replace('/login')
  })
}

onMounted(() => {
  loadMe().catch(() => {})
  loadBiz().catch(() => {})
  loadSubs().catch(() => {})
  loadPluginPages()
})
</script>

<template>
  <div class="relative flex min-h-svh flex-col">
    <!-- 科技环境光效与网格层 -->
    <div class="pro-bg-aurora pointer-events-none fixed inset-0 -z-10" />
    <div class="pro-bg-grid pointer-events-none fixed inset-0 -z-10" />

    <!-- 顶部悬浮磨砂科技导航栏（与首页风格统一） -->
    <header class="sticky top-0 z-30 px-3 pt-2.5 sm:px-6 sm:pt-3">
      <div class="pro-glass mx-auto flex h-14 max-w-7xl items-center gap-2 rounded-2xl border border-border/80 px-3 shadow-lg sm:px-4">
        <!-- 品牌区 -->
        <RouterLink to="/dashboard" class="flex min-w-0 shrink-0 items-center gap-2.5 pe-1">
          <img v-if="cfg.site.logo && !logoFailed" :src="cfg.site.logo" alt="" class="size-8 shrink-0 rounded-lg object-contain" @error="logoFailed = true" />
          <div
            v-else
            class="flex size-8 shrink-0 items-center justify-center rounded-xl text-white shadow-md"
            style="background: linear-gradient(135deg, var(--pro-accent), var(--pro-accent-2)); box-shadow: 0 4px 16px -4px var(--pro-glow)"
          >
            <SparklesIcon class="size-4" />
          </div>
          <div class="hidden min-w-0 leading-tight sm:grid">
            <span class="max-w-36 truncate text-sm font-semibold tracking-tight">{{ cfg.site.name }}</span>
            <span class="font-mono text-[9px] tracking-[0.2em] text-primary/80 uppercase">PRO CONSOLE</span>
          </div>
          <!-- 窄屏显示当前页面名 -->
          <span class="truncate text-sm font-semibold sm:hidden">{{ current ? label(current) : cfg.site.name }}</span>
        </RouterLink>

        <!-- 桌面端顶部主导航 -->
        <nav class="mx-1 hidden min-w-0 flex-1 items-center gap-0.5 lg:flex xl:mx-2 xl:gap-1">
          <RouterLink
            v-for="n in primaryNav"
            :key="n.key"
            :to="n.path"
            :class="[
              'relative inline-flex h-9 shrink-0 items-center gap-1 rounded-xl px-2 text-xs font-medium transition-all duration-200 xl:gap-1.5 xl:px-3 xl:text-sm',
              active === n.key
                ? 'bg-primary/14 text-primary shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--pro-accent)_34%,transparent)]'
                : 'text-muted-foreground hover:bg-primary/8 hover:text-foreground',
            ]"
          >
            <component :is="n.icon" class="size-3.5 shrink-0 xl:size-4" />
            <span class="whitespace-nowrap">{{ label(n) }}</span>
            <span
              v-if="active === n.key"
              class="absolute inset-x-3 bottom-0 h-0.5 rounded-full"
              style="background: linear-gradient(90deg, var(--pro-accent), var(--pro-accent-2)); box-shadow: 0 0 8px var(--pro-glow)"
            />
          </RouterLink>

          <!-- 更多 / 财务与扩展下拉菜单 -->
          <DropdownMenu v-if="secondaryNav.length">
            <DropdownMenuTrigger as-child>
              <button
                type="button"
                :class="[
                  'relative inline-flex h-9 shrink-0 items-center gap-1 rounded-xl px-2 text-xs font-medium transition-all duration-200 xl:gap-1.5 xl:px-3 xl:text-sm',
                  inSecondary
                    ? 'bg-primary/14 text-primary shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--pro-accent)_34%,transparent)]'
                    : 'text-muted-foreground hover:bg-primary/8 hover:text-foreground',
                ]"
              >
                <LayoutGridIcon class="size-3.5 shrink-0 xl:size-4" />
                <span class="max-w-20 truncate xl:max-w-24">{{ inSecondary && current ? label(current) : (isZh ? '更多' : 'More') }}</span>
                <ChevronDownIcon class="size-3.5 opacity-70" />
                <span
                  v-if="inSecondary"
                  class="absolute inset-x-3 bottom-0 h-0.5 rounded-full"
                  style="background: linear-gradient(90deg, var(--pro-accent), var(--pro-accent-2)); box-shadow: 0 0 8px var(--pro-glow)"
                />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" class="w-56">
              <DropdownMenuLabel class="text-[11px] font-medium text-muted-foreground">
                {{ isZh ? '账户与功能' : 'Account & Tools' }}
              </DropdownMenuLabel>
              <DropdownMenuItem
                v-for="n in secondaryBuiltin"
                :key="n.key"
                :class="active === n.key ? 'bg-primary/12 font-medium text-primary' : ''"
                @click="router.push(n.path)"
              >
                <component :is="n.icon" class="size-4" />
                <span>{{ label(n) }}</span>
              </DropdownMenuItem>
              <template v-if="secondaryPlugins.length">
                <DropdownMenuSeparator />
                <DropdownMenuLabel class="text-[11px] font-medium text-muted-foreground">
                  {{ isZh ? '扩展应用' : 'Extensions' }}
                </DropdownMenuLabel>
                <DropdownMenuItem
                  v-for="n in secondaryPlugins"
                  :key="n.key"
                  :class="active === n.key ? 'bg-primary/12 font-medium text-primary' : ''"
                  @click="router.push(n.path)"
                >
                  <component :is="n.icon" class="size-4" />
                  <span>{{ label(n) }}</span>
                </DropdownMenuItem>
              </template>
            </DropdownMenuContent>
          </DropdownMenu>
        </nav>

        <!-- 右侧操作区 -->
        <div class="ms-auto flex shrink-0 items-center gap-1">
          <!-- Ctrl+K 快捷指令按钮 -->
          <button
            type="button"
            class="hidden h-8 items-center gap-1.5 rounded-xl border border-border/80 bg-muted/45 px-2 text-xs text-muted-foreground transition-all hover:border-primary/40 hover:bg-primary/8 hover:text-foreground 2xl:inline-flex"
            @click="cmdOpen = true"
          >
            <SearchIcon class="size-3.5 text-primary" />
            <span>{{ isZh ? '指令' : 'Jump' }}</span>
            <kbd class="ms-0.5 rounded border border-border/70 bg-background/80 px-1 py-0.2 font-mono text-[10px]">⌘K</kbd>
          </button>
          <Button
            variant="ghost"
            size="icon"
            class="size-8 rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-primary 2xl:hidden"
            :title="isZh ? '快捷指令 (Ctrl+K)' : 'Command Palette'"
            @click="cmdOpen = true"
          >
            <SearchIcon class="size-4" />
          </Button>

          <TopActions />

          <!-- 用户头像与余额下拉（桌面端） -->
          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <button
                type="button"
                class="hidden items-center gap-2 rounded-xl border border-border/70 bg-muted/35 py-1 ps-1 pe-2.5 transition-all hover:border-primary/40 hover:bg-primary/8 sm:inline-flex"
              >
                <Avatar class="size-7 rounded-lg ring-1 ring-primary/30">
                  <AvatarImage v-if="me?.avatar_url" :src="me.avatar_url" />
                  <AvatarFallback
                    class="rounded-lg text-[11px] font-semibold text-white"
                    style="background: linear-gradient(135deg, var(--pro-accent), var(--pro-accent-2))"
                  >
                    {{ (me?.email || '?').slice(0, 1).toUpperCase() }}
                  </AvatarFallback>
                </Avatar>
                <span class="hidden font-mono text-xs font-semibold text-primary tabular-nums xl:inline">{{ money(me?.balance) }}</span>
                <ChevronDownIcon class="size-3.5 text-muted-foreground" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" class="w-56">
              <DropdownMenuLabel class="space-y-0.5">
                <div class="truncate text-xs font-medium text-foreground">{{ me?.email }}</div>
                <div class="font-mono text-xs font-normal text-primary">{{ t('dashboard.balance') }}：{{ money(me?.balance) }}</div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem @click="router.push('/profile')"><UserIcon />{{ t('nav.profile') }}</DropdownMenuItem>
              <DropdownMenuItem variant="destructive" @click="logout"><LogOutIcon />{{ t('common.logout') }}</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>

    <!-- 主内容区域（宽敞居中，移动端底部预留安全区） -->
    <main class="flex-1 pb-24 lg:pb-10">
      <div class="mx-auto w-full max-w-7xl px-3.5 py-5 sm:px-6 sm:py-6">
        <RouterView v-slot="{ Component }">
          <Transition name="pro-page" mode="out-in">
            <component :is="Component" :key="route.path" />
          </Transition>
        </RouterView>
      </div>
    </main>

    <!-- 移动端/平板 底部固定悬浮 5 键科技 Dock（拇指热区一键直达，绝不迷路） -->
    <nav class="fixed inset-x-0 bottom-0 z-30 px-2.5 pb-[calc(0.5rem+env(safe-area-inset-bottom))] lg:hidden">
      <div class="pro-glass mx-auto grid max-w-lg grid-cols-5 gap-1 rounded-2xl border border-border/85 p-1.5 shadow-2xl">
        <RouterLink
          v-for="d in mobileDock"
          :key="d.key"
          :to="d.path"
          :class="[
            'relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition-all',
            active === d.key
              ? 'bg-primary/14 text-primary shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--pro-accent)_32%,transparent)]'
              : 'text-muted-foreground hover:text-foreground',
          ]"
        >
          <component :is="d.icon" class="size-4.5" />
          <span class="max-w-full truncate px-1">{{ d.label }}</span>
        </RouterLink>

        <button
          type="button"
          :class="[
            'relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition-all',
            inMobileMore || moreSheet
              ? 'bg-primary/14 text-primary shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--pro-accent)_32%,transparent)]'
              : 'text-muted-foreground hover:text-foreground',
          ]"
          @click="moreSheet = true"
        >
          <LayoutGridIcon class="size-4.5" />
          <span class="max-w-full truncate px-1">{{ isZh ? '更多' : 'More' }}</span>
        </button>
      </div>
    </nav>

    <!-- 移动端「更多」App 级底部九宫格功能中心抽屉 -->
    <Sheet v-model:open="moreSheet">
      <SheetContent side="bottom" class="max-h-[84svh] overflow-y-auto rounded-t-3xl border-t border-primary/25 px-5 pt-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        <SheetHeader class="mb-4 text-start">
          <SheetTitle class="flex items-center gap-2 text-base">
            <LayoutGridIcon class="size-4 text-primary" />
            <span>{{ isZh ? '全部功能导航' : 'All Navigation' }}</span>
          </SheetTitle>
        </SheetHeader>

        <!-- 账户速览卡 -->
        <div class="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-primary/25 bg-primary/8 p-3.5">
          <div class="flex min-w-0 items-center gap-3">
            <Avatar class="size-10 rounded-xl ring-1 ring-primary/35">
              <AvatarImage v-if="me?.avatar_url" :src="me.avatar_url" />
              <AvatarFallback
                class="rounded-xl text-sm font-semibold text-white"
                style="background: linear-gradient(135deg, var(--pro-accent), var(--pro-accent-2))"
              >
                {{ (me?.email || '?').slice(0, 1).toUpperCase() }}
              </AvatarFallback>
            </Avatar>
            <div class="min-w-0">
              <div class="truncate text-sm font-medium">{{ me?.email }}</div>
              <div class="font-mono text-xs font-semibold text-primary tabular-nums">{{ t('dashboard.balance') }}：{{ money(me?.balance) }}</div>
            </div>
          </div>
          <Button size="sm" variant="outline" class="shrink-0 rounded-xl" @click="goMobile('/profile')">
            <UserIcon class="size-3.5" />{{ t('nav.profile') }}
          </Button>
        </div>

        <!-- 分组九宫格导航 -->
        <div class="space-y-4">
          <div v-for="g in mobileGroups" :key="g.name">
            <div v-if="t(`nav.groups.${g.name}`)" class="mb-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              {{ t(`nav.groups.${g.name}`) }}
            </div>
            <div class="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
              <button
                v-for="n in g.items"
                :key="n.key"
                type="button"
                :class="[
                  'flex flex-col items-center gap-2 rounded-2xl border px-2 py-3 text-center transition-all',
                  active === n.key
                    ? 'border-primary/50 bg-primary/14 text-primary shadow-sm'
                    : 'border-border/70 bg-muted/35 text-foreground/90 hover:border-primary/35 hover:bg-primary/8',
                ]"
                @click="goMobile(n.path)"
              >
                <span
                  :class="[
                    'flex size-9 items-center justify-center rounded-xl',
                    active === n.key ? 'bg-primary text-white shadow' : 'bg-background/80 text-primary',
                  ]"
                >
                  <component :is="n.icon" class="size-4.5" />
                </span>
                <span class="line-clamp-1 text-xs font-medium">{{ label(n) }}</span>
              </button>
            </div>
          </div>
        </div>

        <!-- 底部退出登录 -->
        <div class="mt-5 border-t border-border/70 pt-4">
          <Button variant="outline" class="w-full justify-center gap-2 rounded-xl border-destructive/35 text-destructive hover:bg-destructive/10 hover:text-destructive" @click="logout">
            <LogOutIcon class="size-4" />{{ t('common.logout') }}
          </Button>
        </div>
      </SheetContent>
    </Sheet>

    <CommandPalette v-model:open="cmdOpen" :items="items" :label-of="label" />
  </div>
</template>
