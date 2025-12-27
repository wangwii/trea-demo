<template>
  <div class="app-container">
    <router-view />
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useAuthStore } from './stores/auth'

const authStore = useAuthStore()

onMounted(() => {
  authStore.checkLoginStatus()
})
</script>

<style scoped>
.app-container {
  width: 100%;
  min-height: 100vh;
  background-color: #f5f7fa;
}
</style>
