<script setup lang="ts">
import { computed } from 'vue'
import type { Module } from './modules'

const props = defineProps<{ module: Module; tab: number }>()
const emit = defineEmits<{ navigate: [number] }>()
const title = computed(() => props.module.tabs[props.tab])
const columns = computed(() => props.module.columns?.[title.value] ?? [])
</script>

<template>
  <section class="workspace-panel">
    <nav class="section-tabs" :aria-label="module.title + '子页面'">
      <button v-for="(name, index) in module.tabs" :key="name" type="button"
        :aria-current="index === tab ? 'page' : undefined" @click="emit('navigate', index)">{{ name }}</button>
    </nav>
    <div class="workspace-content">
      <h2>{{ title }}</h2>
      <div class="module-table">
        <table :aria-label="title">
          <thead><tr><th v-for="column in columns" :key="column" scope="col">{{ column }}</th></tr></thead>
          <tbody><tr><td :colspan="columns.length"><div class="empty-view">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v16H4z M8 9h8 M8 13h8 M8 17h4" /></svg>
            <strong>业务接口待接入</strong>
            <span>接入后将在此显示{{ title }}数据。</span>
          </div></td></tr></tbody>
        </table>
      </div>
    </div>
  </section>
</template>
