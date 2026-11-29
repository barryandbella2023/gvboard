<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RefreshCwIcon, CheckIcon, SettingsIcon, Loader2Icon, InfoIcon, SparklesIcon, MonitorIcon, LayoutDashboardIcon } from '@lucide/vue'
import { Button } from '@gv/shared/ui/button'
import { Input } from '@gv/shared/ui/input'
import { Textarea } from '@gv/shared/ui/textarea'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@gv/shared/ui/card'
import { Skeleton } from '@gv/shared/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@gv/shared/ui/tabs'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@gv/shared/ui/dialog'
import FormItem from '@base/components/common/FormItem.vue'
import SelectBox from '@base/components/common/SelectBox.vue'
import { admin } from '@base/api'
import { errText, message, run } from '@base/ui'
import type { AdminThemeView, ThemeView } from '@base/types'
import PageHeader from '../components/common/PageHeader.vue'
import StatusBadge from '../components/common/StatusBadge.vue'

const tab = ref<'user' | 'admin'>('user')
const themes = ref<ThemeView[]>([])
const active = ref('')
const adminThemes = ref<AdminThemeView[]>([])
const adminActive = ref('default')
const switchingAdmin = ref('')
const loading = ref(true)

async function load() {
  loading.value = true
  try {
    const r = await admin.get<{ themes: ThemeView[]; active: string; admin_themes?: AdminThemeView[]; admin_active?: string }>('/themes')
    themes.value = r.themes || []
    active.value = r.active
    adminThemes.value = r.admin_themes || []
    adminActive.value = r.admin_active || 'default'
  } catch (e) {
    message.error(errText(e))
  } finally {
    loading.value = false
  }
}

async function activate(t: ThemeView) {
  if (await run(() => admin.put('/themes/active', { id: t.id }), `已切换用户端主题为 ${t.name}`)) active.value = t.id
}

async function activateAdmin(t: AdminThemeView) {
  switchingAdmin.value = t.id
  const ok = await run(() => admin.put('/themes/admin-active', { id: t.id }), `已切换管理端主题为 ${t.name}，正在刷新界面...`)
  switchingAdmin.value = ''
  if (ok) {
    adminActive.value = t.id
    setTimeout(() => location.reload(), 450)
  }
}

const editing = ref<ThemeView | null>(null)
const show = ref(false)
const saving = ref(false)
const values = ref<Record<string, string>>({})

async function openConfig(t: ThemeView) {
  await run(async () => {
    const r = await admin.get<Record<string, unknown>>(`/themes/${t.id}/config`)
    values.value = Object.fromEntries(t.configs.map((f) => [f.field_name, r?.[f.field_name] === undefined || r[f.field_name] === null ? '' : String(r[f.field_name])]))
    editing.value = t
    show.value = true
  })
}

async function saveConfig() {
  if (!editing.value) return
  saving.value = true
  const ok = await run(() => admin.put(`/themes/${editing.value!.id}/config`, values.value), '主题配置已保存')
  saving.value = false
  if (ok) show.value = false
}

const options = (o?: Record<string, string>) => Object.entries(o || {}).map(([value, label]) => ({ value, label }))

onMounted(load)
</script>

<template>
  <div>
    <PageHeader title="主题中心" description="统一管理用户端与管理端的内置与外部主题外观">
      <Button variant="outline" size="sm" :disabled="loading" @click="load">
        <RefreshCwIcon :class="['size-3.5', loading ? 'animate-spin' : '']" />刷新列表
      </Button>
    </PageHeader>

    <div class="mb-5 flex items-start gap-2.5 rounded-xl border border-primary/25 bg-primary/8 px-4 py-3 text-xs leading-relaxed text-foreground/90 backdrop-blur">
      <InfoIcon class="mt-0.5 size-4 shrink-0 text-primary" />
      <span>不分离部署模式下，用户端与管理端主题切换后立即生效。外部用户端主题放入服务器主题目录（server.theme_dir）后无需重启即可识别。</span>
    </div>

    <Tabs v-model="tab" class="space-y-5">
      <TabsList class="border border-border/70 bg-muted/50">
        <TabsTrigger value="user" class="gap-1.5">
          <MonitorIcon class="size-3.5" />用户端主题
          <span class="rounded-full bg-primary/15 px-1.5 font-mono text-[10px] text-primary">{{ themes.length }}</span>
        </TabsTrigger>
        <TabsTrigger value="admin" class="gap-1.5">
          <LayoutDashboardIcon class="size-3.5" />管理端主题
          <span class="rounded-full bg-primary/15 px-1.5 font-mono text-[10px] text-primary">{{ adminThemes.length }}</span>
        </TabsTrigger>
      </TabsList>

      <TabsContent value="user">
        <div class="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          <template v-if="loading && !themes.length">
            <Skeleton v-for="i in 3" :key="i" class="h-80 rounded-2xl" />
          </template>
          <Card
            v-for="t in themes"
            :key="t.id"
            class="pro-card-interactive gap-0 overflow-hidden py-0"
            :class="t.id === active ? 'border-primary/60 ring-2 ring-primary/40' : ''"
          >
            <div class="relative aspect-video overflow-hidden bg-muted/60">
              <img v-if="t.images" :src="t.images" :alt="t.name" class="size-full object-cover transition-transform duration-500 hover:scale-105" />
              <div v-else class="flex size-full items-center justify-center text-sm text-muted-foreground">暂无预览图</div>
              <div class="absolute right-3 top-3 flex gap-1.5">
                <StatusBadge v-if="t.id === active" tone="primary" dot>运行中</StatusBadge>
                <StatusBadge v-if="t.builtin" tone="info">内置</StatusBadge>
              </div>
            </div>
            <CardHeader class="pt-4">
              <CardTitle class="flex items-center gap-2 text-base">
                <SparklesIcon v-if="t.id === 'gvboard-pro'" class="size-4 text-primary" />
                <span>{{ t.name }}</span>
              </CardTitle>
              <CardDescription class="line-clamp-2 min-h-10 text-xs leading-relaxed">{{ t.description || '无描述' }}</CardDescription>
            </CardHeader>
            <CardContent class="pb-4 font-mono text-[11px] text-muted-foreground">
              ID: {{ t.id }} · v{{ t.version || '-' }} · {{ t.configs.length }} 项配置
            </CardContent>
            <CardFooter class="gap-2 border-t border-border/60 py-3">
              <Button size="sm" :variant="t.id === active ? 'secondary' : 'default'" :disabled="t.id === active" @click="activate(t)">
                <CheckIcon />{{ t.id === active ? '当前主题' : '激活主题' }}
              </Button>
              <Button size="sm" variant="outline" :disabled="!t.configs.length" @click="openConfig(t)">
                <SettingsIcon />主题设置
              </Button>
            </CardFooter>
          </Card>
        </div>
      </TabsContent>

      <TabsContent value="admin">
        <div class="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          <Card
            v-for="t in adminThemes"
            :key="t.id"
            class="pro-card-interactive gap-0 overflow-hidden py-0"
            :class="t.id === adminActive ? 'border-primary/60 ring-2 ring-primary/40' : ''"
          >
            <div class="relative aspect-video overflow-hidden bg-muted/60">
              <img v-if="t.images" :src="t.images" :alt="t.name" class="size-full object-cover transition-transform duration-500 hover:scale-105" />
              <div v-else class="flex size-full items-center justify-center text-sm text-muted-foreground">暂无预览图</div>
              <div class="absolute right-3 top-3 flex gap-1.5">
                <StatusBadge v-if="t.id === adminActive" tone="primary" dot>运行中</StatusBadge>
                <StatusBadge v-if="t.builtin" tone="info">内置</StatusBadge>
              </div>
            </div>
            <CardHeader class="pt-4">
              <CardTitle class="flex items-center gap-2 text-base">
                <SparklesIcon v-if="t.id === 'gvboard-pro'" class="size-4 text-primary" />
                <span>{{ t.name }}</span>
              </CardTitle>
              <CardDescription class="line-clamp-2 min-h-10 text-xs leading-relaxed">{{ t.description || '无描述' }}</CardDescription>
            </CardHeader>
            <CardContent class="pb-4 font-mono text-[11px] text-muted-foreground">ID: {{ t.id }} · v{{ t.version || '-' }}</CardContent>
            <CardFooter class="gap-2 border-t border-border/60 py-3">
              <Button
                size="sm"
                :variant="t.id === adminActive ? 'secondary' : 'default'"
                :disabled="t.id === adminActive || switchingAdmin === t.id"
                @click="activateAdmin(t)"
              >
                <Loader2Icon v-if="switchingAdmin === t.id" class="animate-spin" />
                <CheckIcon v-else />{{ t.id === adminActive ? '当前主题' : '激活管理端主题' }}
              </Button>
            </CardFooter>
          </Card>
        </div>
      </TabsContent>
    </Tabs>

    <Dialog v-model:open="show">
      <DialogContent class="max-h-[90svh] overflow-y-auto sm:max-w-xl">
        <DialogHeader><DialogTitle>配置 {{ editing?.name }} 主题</DialogTitle></DialogHeader>
        <div v-if="editing" class="grid gap-4">
          <FormItem v-for="f in editing.configs" :key="f.field_name" :label="f.label">
            <SelectBox
              v-if="f.field_type === 'select'"
              :model-value="values[f.field_name]"
              :options="options(f.select_options)"
              @update:model-value="(v) => (values[f.field_name] = String(v ?? ''))"
            />
            <Textarea v-else-if="f.field_type === 'textarea'" v-model="values[f.field_name]" rows="4" :placeholder="f.placeholder" />
            <Input v-else v-model="values[f.field_name]" :placeholder="f.placeholder" />
          </FormItem>
        </div>
        <DialogFooter>
          <Button variant="outline" @click="show = false">取消</Button>
          <Button :disabled="saving" @click="saveConfig"><Loader2Icon v-if="saving" class="animate-spin" />保存配置</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
