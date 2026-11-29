<script setup lang="ts">
import { Toaster } from '@gv/shared/ui/sonner'
import ConfirmHost from '@base/components/common/ConfirmHost.vue'
import { colorMode } from './theme'
</script>

<template>
  <RouterView />
  <Toaster position="top-center" rich-colors close-button :theme="colorMode === 'dark' ? 'dark' : 'light'" />
  <ConfirmHost />
</template>
