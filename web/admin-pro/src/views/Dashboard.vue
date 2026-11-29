<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import {
  SettingsIcon, ReceiptIcon, PackageIcon, UsersIcon, WifiIcon, WalletIcon, UserPlusIcon, CalendarIcon, HistoryIcon,
  HandCoinsIcon, MessageSquareIcon, TriangleAlertIcon, ChevronRightIcon, CoinsIcon, RefreshCwIcon, TrendingUpIcon,
  TrendingDownIcon, ActivityIcon, ArrowUpRightIcon, ServerIcon,
} from '@lucide/vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart, BarChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, LegendComponent } from 'echarts/components'
import VChart from 'vue-echarts'
import { formatBytes, formatMoney, formatTime } from '@gv/shared'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@gv/shared/ui/card'
import { Alert, AlertDescription, AlertTitle } from '@gv/shared/ui/alert'
import { Tabs, TabsList, TabsTrigger } from '@gv/shared/ui/tabs'
import { Skeleton } from '@gv/shared/ui/skeleton'
import { Button } from '@gv/shared/ui/button'
import { admin } from '@base/api'
import { errText, message } from '@base/ui'
import { activeAdminPreset, colorMode } from '../theme'

use([CanvasRenderer, LineChart, BarChart, GridComponent, TooltipComponent, LegendComponent])

interface Overview {
  online_user: number
  online_subscription: number
  day_income: number
  month_income: number
  last_month_income: number
  day_register_total: number
  month_register_total: number
  ticket_pending_total: number
  commission_pending_total: number
  commission_month_payout: number
  commission_last_month_payout: number
}
interface DayStat {
  record_at: number
  register_count: number
  paid_count: number
  paid_total: number
  commission_count: number
  commission_total: number
}
interface Rank {
  server_id?: number
  server_type?: string
  server_name?: string
  user_id?: number
  email?: string
  u: number
  d: number
  total: number
}
interface Status {
  schedule: boolean
  queue: boolean
  real_ip?: { total: number; suspect: number; warning: boolean; samples: string[] } | null
}

const ov = ref<Overview | null>(null)
const days = ref<DayStat[]>([])
const status = ref<Status | null>(null)
const day = ref<'today' | 'yesterday'>('today')
const rangeDays = ref<'7' | '14' | '31'>('31')
const chartView = ref<'all' | 'finance' | 'growth'>('all')
const serverRank = ref<Rank[]>([])
const userRank = ref<Rank[]>([])
const loading = ref(true)
const refreshing = ref(false)
const rankLoading = ref(false)

async function loadRank() {
  rankLoading.value = true
  try {
    const [s, u] = await Promise.all([
      admin.get<Rank[]>('/stat/server-rank', { day: day.value }),
      admin.get<Rank[]>('/stat/user-rank', { day: day.value }),
    ])
    serverRank.value = s || []
    userRank.value = u || []
  } catch (e) {
    message.error(errText(e))
  } finally {
    rankLoading.value = false
  }
}

async function loadAll(silent = false) {
  if (!silent) loading.value = true
  else refreshing.value = true
  try {
    const [o, d, st] = await Promise.all([
      admin.get<Overview>('/stat/overview'),
      admin.get<DayStat[]>('/stat/orders'),
      admin.get<Status>('/system/status'),
    ])
    ov.value = o
    days.value = d || []
    status.value = st
  } catch (e) {
    message.error(errText(e))
  } finally {
    loading.value = false
    refreshing.value = false
  }
  loadRank()
}

onMounted(() => loadAll(false))
watch(day, loadRank)

const shortcuts = [
  { to: '/config', title: '系统设置', desc: '站点、安全与订阅', icon: SettingsIcon },
  { to: '/servers', title: '节点管理', desc: '协议、状态与倍率', icon: ServerIcon },
  { to: '/orders', title: '订单管理', desc: '流水、补单与核销', icon: ReceiptIcon },
  { to: '/plans', title: '订阅套餐', desc: '定价与库存配置', icon: PackageIcon },
  { to: '/users', title: '用户管理', desc: '检索与订阅调整', icon: UsersIcon },
]

function pctDelta(curr: number, prev: number): { text: string; up: boolean } | null {
  if (!prev) return null
  const delta = ((curr - prev) / prev) * 100
  return { text: `${delta >= 0 ? '+' : ''}${delta.toFixed(1)}%`, up: delta >= 0 }
}

const stats = computed(() => {
  const o = ov.value
  if (!o) return []
  return [
    { label: '在线人数', value: String(o.online_user), sub: `在线订阅 ${o.online_subscription}`, icon: WifiIcon, to: '/servers', grad: 'from-cyan-500 to-blue-500' },
    { label: '今日收入', value: formatMoney(o.day_income), sub: '已支付订单金额', icon: WalletIcon, to: '/orders', grad: 'from-emerald-500 to-teal-500' },
    { label: '实时注册', value: String(o.day_register_total), sub: '今日新增用户', icon: UserPlusIcon, to: '/users', grad: 'from-violet-500 to-purple-500' },
    {
      label: '本月收入',
      value: formatMoney(o.month_income),
      sub: `上月 ${formatMoney(o.last_month_income)}`,
      delta: pctDelta(o.month_income, o.last_month_income),
      icon: CalendarIcon,
      to: '/orders',
      grad: 'from-blue-500 to-indigo-500',
    },
    { label: '上月收入', value: formatMoney(o.last_month_income), sub: '上个自然月结算', icon: HistoryIcon, to: '/orders', grad: 'from-slate-500 to-slate-600' },
    { label: '本月新增用户', value: String(o.month_register_total), sub: '本自然月累计注册', icon: UsersIcon, to: '/users', grad: 'from-fuchsia-500 to-pink-500' },
    {
      label: '本月佣金支出',
      value: formatMoney(o.commission_month_payout),
      sub: '已确认发放佣金',
      delta: pctDelta(o.commission_month_payout, o.commission_last_month_payout),
      icon: CoinsIcon,
      to: '/orders',
      grad: 'from-amber-500 to-orange-500',
    },
    { label: '上月佣金支出', value: formatMoney(o.commission_last_month_payout), sub: '上个自然月发放', icon: HandCoinsIcon, to: '/orders', grad: 'from-rose-500 to-red-500' },
  ]
})

const slicedDays = computed(() => {
  const n = Number(rangeDays.value)
  return days.value.slice(-n)
})

const chart = computed(() => {
  const dark = colorMode.value === 'dark'
  const axisColor = dark ? '#94a3b8' : '#64748b'
  const lineColor = dark ? 'rgba(148,163,184,0.14)' : 'rgba(15,23,42,0.08)'
  const accent = activeAdminPreset.value.primary
  const accent2 = activeAdminPreset.value.secondary

  const showFinance = chartView.value === 'all' || chartView.value === 'finance'
  const showGrowth = chartView.value === 'all' || chartView.value === 'growth'

  const series: Record<string, unknown>[] = []
  if (showFinance) {
    series.push(
      {
        name: '收款金额',
        type: 'line',
        smooth: 0.4,
        symbol: 'circle',
        symbolSize: 6,
        showSymbol: false,
        lineStyle: { width: 2.5, color: accent },
        itemStyle: { color: accent },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: `${accent}44` },
              { offset: 1, color: `${accent}00` },
            ],
          },
        },
        data: slicedDays.value.map((d) => d.paid_total / 100),
      },
      {
        name: '佣金金额',
        type: 'line',
        smooth: 0.4,
        symbol: 'circle',
        symbolSize: 6,
        showSymbol: false,
        lineStyle: { width: 2, color: '#f59e0b' },
        itemStyle: { color: '#f59e0b' },
        data: slicedDays.value.map((d) => d.commission_total / 100),
      },
    )
  }
  if (showGrowth) {
    series.push(
      {
        name: '注册人数',
        type: 'bar',
        yAxisIndex: showFinance ? 1 : 0,
        barMaxWidth: 10,
        itemStyle: { borderRadius: [4, 4, 0, 0], color: '#10b981' },
        data: slicedDays.value.map((d) => d.register_count),
      },
      {
        name: '付款订单',
        type: 'bar',
        yAxisIndex: showFinance ? 1 : 0,
        barMaxWidth: 10,
        itemStyle: { borderRadius: [4, 4, 0, 0], color: accent2 },
        data: slicedDays.value.map((d) => d.paid_count),
      },
    )
  }

  const yAxis =
    showFinance && showGrowth
      ? [
          { type: 'value', name: '金额', nameTextStyle: { color: axisColor }, axisLabel: { color: axisColor }, splitLine: { lineStyle: { color: lineColor, type: 'dashed' } } },
          { type: 'value', name: '数量', minInterval: 1, nameTextStyle: { color: axisColor }, axisLabel: { color: axisColor }, splitLine: { show: false } },
        ]
      : [
          {
            type: 'value',
            name: showFinance ? '金额' : '数量',
            minInterval: showFinance ? undefined : 1,
            nameTextStyle: { color: axisColor },
            axisLabel: { color: axisColor },
            splitLine: { lineStyle: { color: lineColor, type: 'dashed' } },
          },
        ]

  return {
    tooltip: {
      trigger: 'axis',
      backgroundColor: dark ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255, 255, 255, 0.95)',
      borderColor: dark ? 'rgba(56, 189, 248, 0.25)' : 'rgba(15, 23, 42, 0.1)',
      textStyle: { color: dark ? '#f8fafc' : '#0f172a', fontSize: 12 },
    },
    legend: { top: 0, left: 'center', icon: 'roundRect', itemWidth: 12, itemHeight: 7, textStyle: { color: axisColor, fontSize: 12 } },
    grid: { left: 10, right: 10, top: 46, bottom: 8, containLabel: true },
    xAxis: {
      type: 'category',
      data: slicedDays.value.map((d) => formatTime(d.record_at, false).slice(5)),
      axisLine: { lineStyle: { color: lineColor } },
      axisLabel: { color: axisColor, fontSize: 11 },
      axisTick: { show: false },
    },
    yAxis,
    series,
  }
})

const maxOf = (rows: Rank[], f: (r: Rank) => number) => Math.max(1, ...rows.map(f))
const serverMax = computed(() => maxOf(serverRank.value, (r) => r.u + r.d))
const userMax = computed(() => maxOf(userRank.value, (r) => r.total))
const dayText = computed(() => (day.value === 'today' ? '今日' : '昨日'))

function rankBadge(i: number) {
  if (i === 0) return 'bg-amber-500/20 text-amber-500 border-amber-500/40'
  if (i === 1) return 'bg-slate-400/20 text-slate-400 border-slate-400/40'
  if (i === 2) return 'bg-orange-500/20 text-orange-500 border-orange-500/40'
  return 'bg-muted/70 text-muted-foreground border-border/60'
}

function onSpot(e: PointerEvent) {
  const el = e.currentTarget as HTMLElement
  const r = el.getBoundingClientRect()
  el.style.setProperty('--mx', `${e.clientX - r.left}px`)
  el.style.setProperty('--my', `${e.clientY - r.top}px`)
}
</script>

<template>
  <div class="grid gap-5">
    <!-- 顶部指挥舱遥测标题栏 -->
    <section class="pro-glass relative overflow-hidden rounded-2xl border border-primary/20 p-5">
      <div
        class="pointer-events-none absolute -right-12 -top-12 size-44 rounded-full opacity-20 blur-3xl"
        style="background: linear-gradient(135deg, var(--pro-accent), var(--pro-accent-2))"
      />
      <div class="relative flex flex-wrap items-center justify-between gap-4">
        <div>
          <div class="mb-1 inline-flex items-center gap-2 font-mono text-[11px] tracking-widest text-primary uppercase">
            <ActivityIcon class="size-3.5" />REALTIME TELEMETRY OVERVIEW
          </div>
          <h1 class="text-xl font-bold tracking-tight sm:text-2xl">运营指挥大屏</h1>
          <p class="mt-0.5 text-xs text-muted-foreground">实时汇聚在线连接、营收趋势、工单待办与节点流量负载</p>
        </div>
        <div class="flex items-center gap-2">
          <Button variant="outline" size="sm" class="border-primary/30 bg-background/60" :disabled="refreshing" @click="loadAll(true)">
            <RefreshCwIcon :class="['size-3.5', refreshing ? 'animate-spin' : '']" />
            刷新大屏
          </Button>
        </div>
      </div>
    </section>

    <Alert v-if="status && (!status.schedule || !status.queue)" variant="destructive" class="rounded-xl">
      <TriangleAlertIcon />
      <AlertTitle>后台服务异常</AlertTitle>
      <AlertDescription>
        {{ !status.schedule ? '定时任务未运行。' : '' }}{{ !status.queue ? '队列处理器未运行，邮件、通知等任务不会执行。' : '' }}请检查 worker 进程。
      </AlertDescription>
    </Alert>

    <Alert v-if="status?.real_ip?.warning" class="rounded-xl border-amber-500/40 bg-amber-500/10">
      <TriangleAlertIcon class="text-amber-500" />
      <AlertTitle>可能没有正确识别用户真实 IP</AlertTitle>
      <AlertDescription>
        <p>
          最近 {{ status.real_ip.total }} 个请求中有 {{ status.real_ip.suspect }} 个前面还有一层未被信任的代理（通常是 CDN），
          这些请求被记成了代理的 IP，例如：{{ status.real_ip.samples.join('、') }}。IP 注册限制、IP 登录限制、订阅风控与日志都会受影响。
        </p>
        <p class="mt-1">
          请到 <RouterLink :to="{ path: '/config', query: { tab: 'safe' } }" class="font-medium text-primary hover:underline">系统设置 → 安全 → 可信代理IP段</RouterLink>
          填写 CDN 的回源 IP 段，保存后立即生效。
        </p>
      </AlertDescription>
    </Alert>

    <!-- 待办事项高亮胶囊 -->
    <div v-if="ov && (ov.ticket_pending_total || ov.commission_pending_total)" class="grid gap-3 sm:grid-cols-2">
      <RouterLink
        v-if="ov.ticket_pending_total"
        to="/tickets"
        class="pro-card-interactive flex items-center gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm backdrop-blur"
      >
        <span class="flex size-8 items-center justify-center rounded-lg bg-amber-500/20 text-amber-500">
          <MessageSquareIcon class="size-4" />
        </span>
        <span>有 <b class="font-mono text-base text-amber-500">{{ ov.ticket_pending_total }}</b> 条工单等待处理</span>
        <ChevronRightIcon class="ml-auto size-4 text-muted-foreground" />
      </RouterLink>
      <RouterLink
        v-if="ov.commission_pending_total"
        to="/orders"
        class="pro-card-interactive flex items-center gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm backdrop-blur"
      >
        <span class="flex size-8 items-center justify-center rounded-lg bg-amber-500/20 text-amber-500">
          <CoinsIcon class="size-4" />
        </span>
        <span>有 <b class="font-mono text-base text-amber-500">{{ ov.commission_pending_total }}</b> 笔佣金等待确认</span>
        <ChevronRightIcon class="ml-auto size-4 text-muted-foreground" />
      </RouterLink>
    </div>

    <!-- 快捷运维入口 -->
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      <RouterLink
        v-for="s in shortcuts"
        :key="s.to"
        :to="s.to"
        class="pro-card-interactive pro-glass group flex items-center gap-3 rounded-xl border border-border/80 px-3.5 py-3"
        @pointermove="onSpot"
      >
        <div class="pro-card-spotlight pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        <span class="relative flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary ring-1 ring-primary/25">
          <component :is="s.icon" class="size-4" />
        </span>
        <div class="relative min-w-0 flex-1">
          <div class="truncate text-sm font-semibold">{{ s.title }}</div>
          <div class="truncate text-[11px] text-muted-foreground">{{ s.desc }}</div>
        </div>
        <ChevronRightIcon class="relative size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
      </RouterLink>
    </div>

    <!-- 8 项核心 KPI 指标舱 -->
    <div class="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
      <template v-if="loading">
        <Skeleton v-for="i in 8" :key="i" class="h-28 rounded-2xl" />
      </template>
      <RouterLink v-for="s in stats" v-else :key="s.label" :to="s.to" class="block">
        <Card class="pro-card-interactive group h-full gap-0 py-4" @pointermove="onSpot">
          <div class="pro-card-spotlight pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
          <CardContent class="relative flex items-start gap-3 px-4">
            <span :class="['flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md', s.grad]">
              <component :is="s.icon" class="size-5" />
            </span>
            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-1 text-xs text-muted-foreground">
                <span class="truncate">{{ s.label }}</span>
                <ArrowUpRightIcon class="size-3 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
              </div>
              <div class="mt-1 truncate font-mono text-xl font-bold tabular-nums sm:text-2xl">{{ s.value }}</div>
              <div class="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                <span class="truncate">{{ s.sub }}</span>
                <span
                  v-if="s.delta"
                  :class="[
                    'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.2 font-mono text-[10px] font-medium',
                    s.delta.up ? 'bg-emerald-500/15 text-emerald-500' : 'bg-rose-500/15 text-rose-500',
                  ]"
                >
                  <TrendingUpIcon v-if="s.delta.up" class="size-2.5" />
                  <TrendingDownIcon v-else class="size-2.5" />
                  {{ s.delta.text }}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </RouterLink>
    </div>

    <!-- 收入与增长趋势大屏 -->
    <Card class="overflow-hidden">
      <div class="h-0.5 w-full" style="background: linear-gradient(90deg, var(--pro-accent), var(--pro-accent-2))" />
      <CardHeader class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle class="text-base">收入与增长趋势</CardTitle>
          <CardDescription>最近 {{ rangeDays }} 天的收款、佣金、新增注册与付款订单统计</CardDescription>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <Tabs v-model="chartView">
            <TabsList class="h-8 bg-muted/60">
              <TabsTrigger value="all" class="px-2.5 text-xs">全部</TabsTrigger>
              <TabsTrigger value="finance" class="px-2.5 text-xs">财务</TabsTrigger>
              <TabsTrigger value="growth" class="px-2.5 text-xs">增长</TabsTrigger>
            </TabsList>
          </Tabs>
          <Tabs v-model="rangeDays">
            <TabsList class="h-8 bg-muted/60">
              <TabsTrigger value="7" class="px-2.5 font-mono text-xs">7D</TabsTrigger>
              <TabsTrigger value="14" class="px-2.5 font-mono text-xs">14D</TabsTrigger>
              <TabsTrigger value="31" class="px-2.5 font-mono text-xs">31D</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </CardHeader>
      <CardContent>
        <div v-if="days.length" class="h-80"><VChart :option="chart" autoresize /></div>
        <div v-else class="flex h-44 items-center justify-center text-sm text-muted-foreground">暂无统计数据（每日统计任务在次日生成）</div>
      </CardContent>
    </Card>

    <!-- 流量排行 -->
    <div class="flex items-center justify-between">
      <div class="flex items-center gap-2">
        <span class="h-4 w-1 rounded-full bg-primary" />
        <h2 class="text-base font-semibold">节点与用户流量排行</h2>
      </div>
      <Tabs v-model="day">
        <TabsList class="bg-muted/60">
          <TabsTrigger value="today">今日</TabsTrigger>
          <TabsTrigger value="yesterday">昨日</TabsTrigger>
        </TabsList>
      </Tabs>
    </div>

    <div class="grid gap-4 lg:grid-cols-2" :class="rankLoading ? 'opacity-60' : ''">
      <Card>
        <CardHeader><CardTitle class="text-sm">{{ dayText }}节点流量排行</CardTitle></CardHeader>
        <CardContent class="grid gap-3.5">
          <div v-for="(r, i) in serverRank" :key="`${r.server_type}-${r.server_id}`" class="grid gap-1.5">
            <div class="flex items-center gap-2 text-sm">
              <span :class="['flex size-5 shrink-0 items-center justify-center rounded-md border font-mono text-[11px] font-bold', rankBadge(i)]">
                {{ i + 1 }}
              </span>
              <span class="truncate font-medium">{{ r.server_name || `${r.server_type}#${r.server_id}` }}</span>
              <span class="rounded-md border border-border/60 bg-muted/60 px-1.5 py-0.2 font-mono text-[10px] text-muted-foreground uppercase">{{ r.server_type }}</span>
              <span class="ml-auto shrink-0 font-mono text-xs font-medium text-primary tabular-nums">{{ formatBytes(r.u + r.d) }}</span>
            </div>
            <div class="ml-7 h-1.5 overflow-hidden rounded-full bg-muted/70">
              <div
                class="h-full rounded-full transition-all duration-500"
                :style="{
                  width: `${((r.u + r.d) / serverMax) * 100}%`,
                  background: 'linear-gradient(90deg, var(--pro-accent), var(--pro-accent-2))',
                }"
              />
            </div>
          </div>
          <div v-if="!serverRank.length" class="py-10 text-center text-sm text-muted-foreground">暂无节点流量数据</div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle class="text-sm">{{ dayText }}用户流量排行</CardTitle></CardHeader>
        <CardContent class="grid gap-3.5">
          <div v-for="(r, i) in userRank" :key="r.user_id" class="grid gap-1.5">
            <div class="flex items-center gap-2 text-sm">
              <span :class="['flex size-5 shrink-0 items-center justify-center rounded-md border font-mono text-[11px] font-bold', rankBadge(i)]">
                {{ i + 1 }}
              </span>
              <RouterLink :to="{ path: '/users', query: { id: r.user_id } }" class="truncate font-medium transition-colors hover:text-primary hover:underline">
                {{ r.email }}
              </RouterLink>
              <span class="ml-auto shrink-0 font-mono text-xs font-medium text-emerald-500 tabular-nums">{{ r.total.toFixed(2) }} GB</span>
            </div>
            <div class="ml-7 h-1.5 overflow-hidden rounded-full bg-muted/70">
              <div
                class="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                :style="{ width: `${(r.total / userMax) * 100}%` }"
              />
            </div>
          </div>
          <div v-if="!userRank.length" class="py-10 text-center text-sm text-muted-foreground">暂无用户流量数据</div>
        </CardContent>
      </Card>
    </div>
  </div>
</template>
