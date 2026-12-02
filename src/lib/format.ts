export function money(n: number) {
  if (!Number.isFinite(n)) return '—'
  return n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function num(n: number) {
  if (!Number.isFinite(n)) return '—'
  return n.toLocaleString('zh-CN')
}

export function compactMoney(n: number) {
  if (!Number.isFinite(n)) return '—'
  if (n >= 100_000_000) return `${(n / 100_000_000).toFixed(2)} 亿`
  if (n >= 10_000) return `${(n / 10_000).toFixed(1)} 万`
  return num(n)
}
