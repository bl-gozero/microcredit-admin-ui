import { defineComponent } from 'vue'

type ChartConfig = Record<string, { label: string; color: string }>
export type { ChartConfig }

export const TrendChart = defineComponent({
  props: {
    data: { type: Array<Record<string, string | number | null | undefined>>, required: true },
    config: { type: Object as () => ChartConfig, required: true },
    keys: { type: Array<string>, required: true },
    category: { type: String, default: 'date' },
    mode: { type: String, default: 'line' },
    min: { type: Number, default: 0 },
    max: Number,
  },
  setup(props) {
    return () => {
      const width = 640
      const height = 200
      const left = 56
      const plotWidth = width - left - 10
      const baseline = 172
      const isValue = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
      const values = props.data.flatMap(row => props.keys.map(key => row[key])).filter(isValue)
      const maximum = Math.max(props.min + 1, props.max ?? Math.max(props.min + 1, ...values))
      const step = plotWidth / Math.max(props.data.length, 1)
      const x = (index: number) => left + (index + 0.5) * step
      const y = (value: number) => baseline - (value - props.min) * (baseline - 12) / (maximum - props.min)
      const labelStep = Math.max(1, Math.ceil(props.data.length / 7))
      const barWidth = step * 0.78 / props.keys.length

      return (
        <figure class="w-full">
          <svg viewBox={`0 0 ${width} ${height}`} class="h-auto max-h-64 w-full" role="img" aria-label={props.keys.map(key => props.config[key].label).join('、')}>
            {!values.length && <text x={width/2} y={height/2} text-anchor="middle" fill="var(--muted-foreground)" font-size="13">所选日期暂无统计数据</text>}
            {values.length > 0 && [0, 1, 2, 3, 4].map(index => {
              const value = props.min + (maximum - props.min) * index / 4
              return <g key={index}>
                <line x1={left} x2={width - 10} y1={y(value)} y2={y(value)} stroke="var(--border)" />
                <text x={left - 7} y={y(value) + 4} text-anchor="end" fill="var(--muted-foreground)" font-size="11">{Math.round(value).toLocaleString()}</text>
              </g>
            })}
            {props.keys.map((key, seriesIndex) => {
              const color = props.config[key].color
              const segments: {first:number;last:number;points:string[]}[]=[]
              props.data.forEach((row,index)=>{
                const value=row[key]
                if(!isValue(value)) return
                let segment=segments.at(-1)
                if(!segment||segment.last!==index-1){
                  segment={first:index,last:index,points:[]}
                  segments.push(segment)
                }
                segment.last=index
                segment.points.push(`${x(index)},${y(value)}`)
              })
              return <g key={key}>
                {props.mode!=='bar' && segments.map(segment=><g key={segment.first}>
                  {props.mode==='area' && segment.points.length>1 && <polygon points={`${x(segment.first)},${baseline} ${segment.points.join(' ')} ${x(segment.last)},${baseline}`} fill={color} opacity={0.14} />}
                  <polyline points={segment.points.join(' ')} fill="none" stroke={color} stroke-width="2" />
                </g>)}
                {props.data.map((row, index) => {
                  const value = row[key]
                  if(!isValue(value)) return null
                  const label = `${row[props.category]} · ${props.config[key].label}：${value.toLocaleString()}`
                  const visiblePoint=segments.some(segment=>segment.first===index&&segment.last===index)
                  return props.mode === 'bar'
                    ? <rect key={index} x={x(index) + (seriesIndex - props.keys.length / 2) * barWidth} y={Math.min(baseline-1,y(value))} width={barWidth} height={Math.max(1, baseline - y(value))} rx="2" fill={color}><title>{label}</title></rect>
                    : <circle key={index} cx={x(index)} cy={y(value)} r={visiblePoint?3:5} fill={visiblePoint?color:'transparent'}><title>{label}</title></circle>
                })}
              </g>
            })}
            {props.data.map((row, index) => index % labelStep === 0
              ? <text key={index} x={x(index)} y={baseline + 19} text-anchor="middle" fill="var(--muted-foreground)" font-size="11">{row[props.category]}</text>
              : null)}
          </svg>
          <figcaption class="flex flex-wrap justify-center gap-3 text-xs text-muted-foreground">
            {props.keys.map(key => <span key={key} class="inline-flex items-center gap-1.5"><span class="size-2 rounded-sm" style={{ backgroundColor: props.config[key].color }} />{props.config[key].label}</span>)}
          </figcaption>
        </figure>
      )
    }
  },
})
