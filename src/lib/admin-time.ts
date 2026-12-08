import { computed, ref } from 'vue'

export const reportTimeZone = 'Asia/Shanghai'
export const adminTimeZone = ref(reportTimeZone)
export const adminTimeZoneLabel = computed(() => adminTimeZone.value === reportTimeZone
  ? '北京时间（Asia/Shanghai）' : adminTimeZone.value)

const preferredZones = [reportTimeZone, 'UTC', 'Asia/Karachi', 'Asia/Manila', 'Asia/Jakarta',
  'America/Mexico_City', 'Africa/Lagos', 'America/New_York', 'Europe/London']
const intl = Intl as typeof Intl & { supportedValuesOf?: (key: 'timeZone') => string[] }
export const zoneOptions = [...new Set([...preferredZones, ...(intl.supportedValuesOf?.('timeZone') ?? [])])]

const formatter = computed(() => new Intl.DateTimeFormat('sv-SE', {
  timeZone: adminTimeZone.value, hourCycle: 'h23',
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit',
}))
const dateOnly = /^\d{4}-\d{2}-\d{2}$/
const legacyUTC = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?$/
const explicitZone = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/i

export function setAdminTimeZone(value: unknown) {
  if (typeof value !== 'string' || !value) return
  try {
    new Intl.DateTimeFormat('en', { timeZone: value })
    adminTimeZone.value = value
  } catch {
    adminTimeZone.value = reportTimeZone
  }
}

export function parseAPITime(value: string): number {
  const normalized = legacyUTC.test(value) ? value.replace(' ', 'T') + 'Z' : value
  if (!explicitZone.test(normalized)) return NaN
  return Date.parse(normalized.replace(/(\.\d{3})\d+/, '$1'))
}

export function formatAdminTime(value?: string | null): string {
  if (!value) return '—'
  if (dateOnly.test(value)) return value
  const epoch = parseAPITime(value)
  return Number.isFinite(epoch) ? formatter.value.format(epoch).replace(',', '') : '—'
}

export function formatAdminUnixSeconds(value: number): string {
  return Number.isSafeInteger(value) && value > 0 ? formatter.value.format(value * 1000).replace(',', '') : '—'
}

export function isFormattedAdminTime(value: unknown): boolean {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value)
}
