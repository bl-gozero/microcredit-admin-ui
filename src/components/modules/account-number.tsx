import { defineComponent, ref } from 'vue'
import { Eye, EyeOff } from 'lucide-vue-next'
import { apiData } from '@/lib/admin-auth'

export const AccountNumber = defineComponent({
  props: { path: {type:String, required:true}, last4: {type:String, required:true}, canReveal:Boolean, alwaysShow:Boolean },
  setup(props) {
    const number = ref(''), error = ref(''), busy = ref(false)
    async function toggle() {
      if (number.value) { number.value = ''; return }
      if (!props.canReveal) { error.value = '当前账号没有查看完整收款账号的权限'; return }
      busy.value = true
      error.value = ''
      try {
        number.value = (await apiData<{number:string}>(props.path)).number
      } catch (cause) {
        error.value = cause instanceof Error ? cause.message : '无法查看完整账号'
      } finally {
        busy.value = false
      }
    }
    return () => <div>
      <div class="flex items-center gap-2">
        <span class="break-all font-mono text-sm tabular-nums">{number.value || '•••• ' + props.last4}</span>
        {(props.canReveal || props.alwaysShow) && <button type="button" class="shrink-0 rounded p-2 text-muted-foreground hover:bg-muted" disabled={busy.value} aria-label={number.value ? '隐藏完整账号' : '查看完整账号'} onClick={toggle}>
          {number.value ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>}
      </div>
      {error.value && <p role="alert" class="text-xs text-destructive">{error.value}</p>}
    </div>
  },
})
