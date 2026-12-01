<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ApiError, request } from './api'
import UserManagement from './UserManagement.vue'

const view = ref<'loading' | 'login' | 'users'>('loading')
const busy = ref(false)
const error = ref('')
const username = ref('admin')
const password = ref('')
const managementBusy = ref(false)

function showLogin() {
  view.value = 'login'
  managementBusy.value = false
}

async function run(action: () => Promise<void>) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    await action()
  } catch (err) {
    if (err instanceof ApiError && [401, 403].includes(err.status)) showLogin()
    error.value = err instanceof Error ? err.message : '请求失败，请重试'
  } finally {
    busy.value = false
  }
}

async function restore() {
  await run(async () => {
    try {
      await request('me')
    } catch (err) {
      if (!(err instanceof ApiError) || ![401, 403].includes(err.status)) throw err
      showLogin()
      return
    }
    view.value = 'users'
  })
}

function login() {
  return run(async () => {
    await request('login', 'POST', { username: username.value, password: password.value })
    password.value = ''
    view.value = 'users'
  })
}

function logout() {
  return run(async () => {
    await request('logout', 'POST', {})
    showLogin()
  })
}

onMounted(restore)
</script>

<template>
  <main :class="{ compact: view !== 'users' }">
    <header>
      <h1>{{ view === 'users' ? '用户管理' : '管理后台' }}</h1>
      <button v-if="view === 'users'" :disabled="busy || managementBusy" @click="logout">退出登录</button>
    </header>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <template v-if="view === 'loading'">
      <button v-if="error" @click="restore">重试</button>
      <p v-else role="status">正在检查登录状态</p>
    </template>
    <form v-else-if="view === 'login'" class="login" @submit.prevent="login">
      <label>用户名 <input v-model="username" required autocomplete="username"></label>
      <label>密码 <input v-model="password" type="password" required autocomplete="current-password"></label>
      <button class="primary" :disabled="busy">登录</button>
    </form>
    <UserManagement v-else @unauthorized="showLogin" @busy="managementBusy = $event" />
  </main>
</template>

<style>
:root { font: 16px/1.5 system-ui, sans-serif; background: #eef2f6; color: #172540; }
main { max-width: 1280px; margin: 4vh auto; padding: clamp(16px, 4vw, 36px); background: white; border-radius: 14px; }
main.compact { max-width: 380px; margin-top: 12vh; }
header { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
header { justify-content: space-between; }
h1 { margin: 0 0 16px; font-size: 28px; }
button, input { font: inherit; padding: 7px 12px; color: inherit; background: white; border: 1px solid #a4aec0; border-radius: 7px; }
button { cursor: pointer; }
button:disabled { cursor: default; opacity: .55; }
.primary { color: white; background: #254f8c; border-color: #254f8c; }
.login { display: grid; gap: 14px; }
.login input { box-sizing: border-box; display: block; width: 100%; margin-top: 4px; }
.error { color: #a5293e; }
</style>
