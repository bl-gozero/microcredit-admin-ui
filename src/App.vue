<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { ApiError, request } from './api'
import Dashboard from './Dashboard.vue'
import ModuleWorkspace from './ModuleWorkspace.vue'
import UserManagement from './UserManagement.vue'
import { groups, iconPaths, modules } from './modules'

const view = ref<'loading' | 'login' | 'workspace'>('loading')
const busy = ref(false)
const error = ref('')
const username = ref('admin')
const password = ref('')
const admin = ref('')
const managementBusy = ref(false)
const drawerOpen = ref(false)
const heading = ref<HTMLElement>()
const menuButton = ref<HTMLButtonElement>()
const route = ref(readRoute())

function readRoute() {
  const [id, subpage] = window.location.hash.slice(1).replace(/^\//, '').split('/')
  const module = modules.find(entry => entry.id === id) ?? modules[0]
  const candidate = Number(subpage ?? 0)
  const tab = Number.isInteger(candidate) && candidate >= 0 && candidate < module.tabs.length ? candidate : 0
  return { module, tab }
}

const breadcrumb = computed(() => route.value.module.tabs[route.value.tab])

function syncRoute() {
  route.value = readRoute()
  document.title = route.value.module.title + ' · 运营管理后台'
  drawerOpen.value = false
  managementBusy.value = false
}

function closeDrawer() {
  drawerOpen.value = false
  menuButton.value?.focus()
}

function navigateTab(tab: number) {
  window.location.hash = '/' + route.value.module.id + (tab ? '/' + tab : '')
}

async function navigateLink() {
  drawerOpen.value = false
  await nextTick()
  heading.value?.focus()
}

function showLogin() {
  view.value = 'login'
  admin.value = ''
  drawerOpen.value = false
  managementBusy.value = false
  document.title = '登录 · 运营管理后台'
}

function showWorkspace(user: { username: string }) {
  admin.value = user.username
  syncRoute()
  view.value = 'workspace'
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

function restore() {
  return run(async () => {
    try {
      showWorkspace(await request<{ username: string }>('me'))
    } catch (err) {
      if (!(err instanceof ApiError) || ![401, 403].includes(err.status)) throw err
      showLogin()
    }
  })
}

function login() {
  return run(async () => {
    await request('login', 'POST', { username: username.value, password: password.value })
    password.value = ''
    window.history.replaceState(null, '', '#/overview')
    showWorkspace(await request<{ username: string }>('me'))
  })
}

function logout() {
  return run(async () => {
    await request('logout', 'POST', {})
    window.history.replaceState(null, '', '#/overview')
    showLogin()
  })
}

onMounted(() => {
  window.addEventListener('hashchange', syncRoute)
  void restore()
})
onUnmounted(() => window.removeEventListener('hashchange', syncRoute))
</script>

<template>
  <main v-if="view !== 'workspace'" class="compact">
    <h1>运营管理后台</h1>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <template v-if="view === 'loading'">
      <button v-if="error" @click="restore">重试</button>
      <p v-else role="status">正在检查登录状态</p>
    </template>
    <form v-else class="login" @submit.prevent="login">
      <label>用户名 <input v-model="username" required autocomplete="username"></label>
      <label>密码 <input v-model="password" type="password" required autocomplete="current-password"></label>
      <button class="primary" :disabled="busy">登录</button>
    </form>
  </main>
  <div v-else class="shell" @keydown.esc="drawerOpen && closeDrawer()">
    <button v-if="drawerOpen" class="drawer-backdrop" aria-label="关闭导航" @click="closeDrawer"></button>
    <aside id="sidebar" class="sidebar" :class="{ 'drawer-open': drawerOpen }">
      <a class="brand" href="#/overview" @click="navigateLink">
        <span class="brand-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path :d="iconPaths.overview" /></svg></span>
        <span>运营管理后台</span>
      </a>
      <nav class="side-nav" aria-label="后台导航">
        <div v-for="group in groups" :key="group.label" class="nav-group">
          <div class="nav-label">{{ group.label }}</div>
          <a v-for="item in group.modules" :key="item.id" :href="'#/' + item.id"
            :aria-current="route.module.id === item.id ? 'page' : undefined" @click="navigateLink">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="iconPaths[item.icon]" /></svg>{{ item.title }}
          </a>
        </div>
      </nav>
    </aside>

    <header class="topbar">
      <button ref="menuButton" class="menu-button" type="button" :aria-expanded="drawerOpen" aria-controls="sidebar"
        :aria-label="drawerOpen ? '收起导航' : '展开导航'" @click="drawerOpen = !drawerOpen">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
      </button>
      <nav aria-label="当前位置" class="breadcrumb">
        <span>{{ route.module.title }}</span><span v-if="breadcrumb" class="crumb-separator" aria-hidden="true">/</span>
        <span v-if="breadcrumb" aria-current="page">{{ breadcrumb }}</span>
      </nav>
      <div class="admin-controls">
        <span class="admin-name"><span class="avatar" aria-hidden="true">{{ admin.charAt(0).toUpperCase() }}</span>{{ admin }}</span>
        <button :disabled="busy || managementBusy" @click="logout">退出登录</button>
      </div>
    </header>

    <main class="workspace">
      <h1 ref="heading" tabindex="-1">{{ route.module.title }}</h1>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <Dashboard v-if="route.module.id === 'overview'" @unauthorized="showLogin" />
      <section v-else-if="route.module.id === 'users'" class="workspace-panel users-panel">
        <UserManagement @unauthorized="showLogin" @busy="managementBusy = $event" />
      </section>
      <ModuleWorkspace v-else :key="route.module.id" :module="route.module" :tab="route.tab" @navigate="navigateTab" />
    </main>
  </div>
</template>

<style>
:root { font: 15px/1.55 system-ui, sans-serif; background: #eef2f7; color: #172540; }
body { margin: 0; }
h1 { margin: 0 0 18px; font-size: clamp(1.45rem, 4vw, 1.8rem); }
button, input, select { font: inherit; padding: 7px 12px; color: inherit; background: white; border: 1px solid #a4aec0; border-radius: 7px; }
button { cursor: pointer; }
button:disabled { cursor: default; opacity: .55; }
:focus-visible { outline: 2px solid #3d81da; outline-offset: 3px; }
.primary { color: white; background: #254f8c; border-color: #254f8c; }
.error { color: #a5293e; }
.compact { margin: 12vh auto 24px; width: min(380px, calc(100% - 32px)); padding: clamp(18px, 5vw, 32px); box-sizing: border-box; background: white; border-radius: 14px; }
.login { display: grid; gap: 14px; }
.login input { box-sizing: border-box; display: block; width: 100%; margin-top: 4px; }
.shell { --rail: 214px; --bar: 64px; min-height: 100vh; }
.sidebar { position: fixed; z-index: 3; inset: 0 auto 0 0; width: var(--rail); display: flex; flex-direction: column; background: #122641; color: #e9f1ff; }
.brand { min-height: var(--bar); box-sizing: border-box; display: flex; align-items: center; gap: 10px; padding: 12px 16px; font-size: 1.03rem; font-weight: 700; text-decoration: none; color: white; white-space: nowrap; border-bottom: 1px solid #ffffff1f; }
.brand-icon, .avatar { display: grid; place-items: center; flex: none; width: 30px; height: 30px; border-radius: 7px; background: #2866af; color: white; }
.brand-icon svg, .side-nav svg, .menu-button svg { width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
.side-nav { overflow-y: auto; scrollbar-color: #526784 transparent; padding: 12px 10px 20px; }
.nav-group + .nav-group { margin-top: 13px; }
.nav-label { padding: 6px 11px; color: #b4c4dc; font-size: .73rem; }
.side-nav a { display: flex; align-items: center; gap: 9px; padding: 6px 10px; margin: 1px 0; border-radius: 6px; text-decoration: none; color: #dbe8fb; font-size: .875rem; }
.side-nav a:hover { background: #203a5f; }
.side-nav a[aria-current] { color: white; background: #285ba0; font-weight: 600; }
.topbar { display: flex; align-items: center; gap: 12px; position: sticky; top: 0; z-index: 2; box-sizing: border-box; min-height: var(--bar); margin-left: var(--rail); padding: 10px clamp(14px, 3vw, 30px); background: white; border-bottom: 1px solid #dce5ed; }
.breadcrumb, .admin-controls, .admin-name { display: flex; align-items: center; gap: 9px; }
.breadcrumb { min-width: 0; color: #52637b; }
.breadcrumb span { white-space: nowrap; }
.crumb-separator { color: #7e8da2; }
.admin-controls { margin-left: auto; white-space: nowrap; }
.admin-controls button { padding: 6px 9px; }
.avatar { background: #e4edf9; color: #214d83; font-size: .8rem; font-weight: 700; }
.menu-button, .drawer-backdrop { display: none; }
.workspace { margin-left: var(--rail); padding: clamp(14px, 3vw, 30px); min-width: 0; }
.workspace-panel { background: white; box-sizing: border-box; border: 1px solid #dce5ed; border-radius: 10px; min-width: 0; }
.users-panel { padding: clamp(12px, 2vw, 22px); }
.section-tabs { display: flex; gap: 12px; padding: 0 16px; overflow-x: auto; border-bottom: 1px solid #dce5ed; }
.section-tabs button { padding: 13px 5px 10px; border: 0; border-bottom: 3px solid transparent; border-radius: 0; color: #52637b; white-space: nowrap; }
.section-tabs button:hover, .section-tabs button[aria-current] { color: #254f8c; }
.section-tabs button[aria-current] { border-bottom-color: #2866af; font-weight: 700; }
.workspace-content { padding: clamp(12px, 2vw, 22px); }
.workspace-content h2 { margin: 0 0 14px; font-size: 1.125rem; }
.module-table { overflow-x: auto; border: 1px solid #e0e8ef; border-radius: 8px; }
.module-table table { width: 100%; border-collapse: collapse; }
.module-table th { text-align: left; padding: 10px 12px; white-space: nowrap; background: #f5f8fb; border-bottom: 1px solid #e0e8ef; }
.empty-view { display: grid; justify-items: center; gap: 7px; min-width: 200px; padding: 44px 16px; color: #52637b; }
.empty-view svg { width: 36px; height: 36px; fill: none; stroke: #627e9f; stroke-width: 1.2; }
.empty-view strong { color: #263f5f; }
@media (max-width: 850px) {
  .sidebar { visibility: hidden; transform: translateX(-100%); }
  .sidebar.drawer-open { visibility: visible; transform: none; }
  .topbar, .workspace { margin-left: 0; }
  .menu-button { display: grid; place-items: center; padding: 7px; }
  .drawer-backdrop { display: block; padding: 0; border: 0; border-radius: 0; position: fixed; inset: 0; z-index: 3; background: #10213b80; }
  .sidebar { z-index: 4; }
}
@media (max-width: 460px) {
  .topbar { gap: 8px; }
  .breadcrumb { font-size: .82rem; overflow: hidden; }
  .breadcrumb span { overflow: hidden; text-overflow: ellipsis; }
  .admin-controls { font-size: .82rem; }
  .avatar { display: none; }
}
</style>
