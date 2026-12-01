<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ApiError, request } from './api'

interface Overview {
  total: number
  daily: number
  weekly: number
  monthly: number
  verified: number
  restricted: number
  period: number
  trend: { date: string; count: number }[]
}

const emit = defineEmits<{ unauthorized: [] }>()
const stats = ref<Overview>()
const busy = ref(false)
const error = ref('')
const period = ref('7')
const from = ref('')
const to = ref('')
const options = [
  ['today', '今日'], ['yesterday', '昨日'], ['7', '最近七天'], ['30', '最近三十天'],
  ['month', '本月'], ['previous', '上月'], ['custom', '自定义日期'],
]
const cards: [keyof Omit<Overview, 'trend' | 'period'>, string, string][] = [
  ['total', '用户总数', '累计注册'], ['daily', '今日新增', '北京时间'],
  ['weekly', '本周新增', '周一至今'], ['monthly', '本月新增', '月初至今'],
  ['verified', '已实名认证', '当前账户'], ['restricted', '受限账户', '含已禁用'],
]
const sources = [
  { title: '贷款数据', fields: ['贷款申请总数', '今日申请', '待审核', '审核通过', '审核未通过', '已放款'] },
  { title: '资金数据', fields: ['累计放款金额', '今日放款', '本月放款', '累计回款金额', '今日回款', '待回收本金', '当前贷款余额'] },
  { title: '风险数据', fields: ['当前逾期笔数', '当前逾期金额', '逾期率', '审核异常', '风险预警'] },
]
const number = new Intl.NumberFormat('zh-CN')
const calendar = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' })
const largest = computed(() => Math.max(1, ...(stats.value?.trend.map(item => item.count) ?? [])))

function selectPeriod(value: string) {
  period.value = value
  if (value === 'custom') return
  const today = new Date(calendar.format(new Date()) + 'T00:00:00Z')
  const start = new Date(today)
  const end = new Date(today)
  if (value === 'yesterday') {
    start.setUTCDate(start.getUTCDate() - 1)
    end.setUTCDate(end.getUTCDate() - 1)
  } else if (value === 'month') {
    start.setUTCDate(1)
  } else if (value === 'previous') {
    end.setUTCDate(0)
    start.setTime(end.getTime())
    start.setUTCDate(1)
  } else if (value === '7' || value === '30') {
    start.setUTCDate(start.getUTCDate() - Number(value) + 1)
  }
  from.value = start.toISOString().slice(0, 10)
  to.value = end.toISOString().slice(0, 10)
  void load()
}

async function load() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    stats.value = await request<Overview>('overview?' + new URLSearchParams({ from: from.value, to: to.value }))
  } catch (err) {
    if (err instanceof ApiError && [401, 403].includes(err.status)) emit('unauthorized')
    error.value = err instanceof Error ? err.message : '数据加载失败'
  } finally {
    busy.value = false
  }
}

onMounted(() => selectPeriod('7'))
</script>

<template>
  <p v-if="error" class="error" role="alert">{{ error }} <button @click="load">重试</button></p>
  <div class="metrics" aria-label="用户数据" :aria-busy="busy">
    <article v-for="[key, label, caption] in cards" :key="key" class="workspace-panel metric">
      <h2>{{ label }}</h2><strong>{{ stats ? number.format(stats[key]) : '—' }}</strong><small>{{ caption }}</small>
    </article>
  </div>
  <section class="workspace-panel chart-panel" aria-labelledby="growth-title">
    <div class="chart-header">
      <div><h2 id="growth-title">用户增长趋势</h2><p v-if="stats">期间新增 {{ number.format(stats.period) }} 人</p></div>
      <label class="date-selector">统计周期
        <select :value="period" :disabled="busy" @change="selectPeriod(($event.target as HTMLSelectElement).value)">
          <option v-for="[value, label] in options" :key="value" :value="value">{{ label }}</option>
        </select>
      </label>
    </div>
    <form v-if="period === 'custom'" class="date-form" @submit.prevent="load">
      <label>开始日期 <input v-model="from" type="date" required></label>
      <label>结束日期 <input v-model="to" type="date" :min="from" required></label>
      <button class="primary" :disabled="busy">应用</button>
    </form>
    <div v-if="stats" class="chart-scroll">
      <div class="chart" :style="{ minWidth: Math.max(0, stats.trend.length * 24) + 'px' }" role="group" aria-label="每日注册人数">
        <div v-for="(item, index) in stats.trend" :key="item.date" class="chart-day" :aria-label="item.date + '注册' + item.count + '人'" :title="item.date + ' · ' + item.count + ' 人'">
          <span class="column"><span :style="{ height: (item.count / largest) * 100 + '%' }"></span></span>
          <small>{{ stats.trend.length <= 10 || index % Math.ceil(stats.trend.length / 8) === 0 ? item.date.slice(5) : '' }}</small>
        </div>
      </div>
    </div>
    <p v-else-if="busy" role="status">正在读取统计数据</p>
    <details v-if="stats" class="chart-values">
      <summary>查看每日数据</summary>
      <table aria-label="每日注册统计"><thead><tr><th>日期</th><th>新增人数</th></tr></thead>
        <tbody><tr v-for="item in stats.trend" :key="item.date"><td>{{ item.date }}</td><td>{{ item.count }}</td></tr></tbody>
      </table>
    </details>
  </section>
  <div class="sources">
    <section v-for="source in sources" :key="source.title" class="workspace-panel source">
      <h2>{{ source.title }}</h2><p>业务接口待接入</p>
      <dl><template v-for="field in source.fields" :key="field"><dt>{{ field }}</dt><dd>—</dd></template></dl>
    </section>
  </div>
</template>

<style scoped>
.metrics, .sources { display: grid; gap: 14px; }
.metrics { grid-template-columns: repeat(6, minmax(0,1fr)); }
.metric, .source, .chart-panel { padding: 20px; }
.metric h2, .source h2, .chart-header h2 { margin: 0 0 7px; font-size: 1rem; }
.metric strong { display: block; font-size: 1.85rem; font-variant-numeric: tabular-nums; }
.metric small, .chart-header p, .source p { color: #52637b; }
.chart-panel, .sources { margin-top: 18px; }
.chart-header, .date-form { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 12px; }
.chart-header p, .source p { margin: 0 0 12px; font-size: .875rem; }
.date-selector, .date-form label { display: flex; align-items: center; gap: 7px; font-size: .875rem; }
.date-form { justify-content: flex-end; margin-block: 10px; }
.chart-scroll { overflow-x: auto; }
.chart { display: flex; gap: 4px; height: 180px; padding: 14px 4px 0; }
.chart-day { flex: 1; min-width: 0; display: grid; grid-template-rows: 1fr 20px; text-align: center; }
.column { display: flex; justify-content: center; align-items: flex-end; border-bottom: 1px solid #dce5ed; }
.column span { width: 65%; max-width: 44px; background: #2b64aa; border-radius: 4px 4px 0 0; }
.chart-day small { white-space: nowrap; color: #52637b; font-size: .72rem; }
.chart-values { max-height: 250px; overflow: auto; margin-top: 10px; }
.chart-values summary { cursor: pointer; color: #254f8c; }
.chart-values table { margin-top: 10px; width: min(100%, 380px); text-align: left; }
.sources { grid-template-columns: repeat(3, minmax(0,1fr)); }
dl { display: grid; grid-template-columns: 1fr auto; gap: 7px; margin: 0; font-size: .875rem; }
dd { margin: 0; color: #52637b; }
@media (max-width: 1100px) { .metrics { grid-template-columns: repeat(3,minmax(0,1fr)); } }
@media (max-width: 670px) { .metrics { grid-template-columns: repeat(2,minmax(0,1fr)); } .sources { grid-template-columns: 1fr; } }
</style>
