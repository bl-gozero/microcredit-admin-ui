import { defineComponent, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElAlert, ElButton, ElCard, ElInput } from 'element-plus'
import { Landmark, LockKeyhole, RefreshCw, UserRound } from 'lucide-vue-next'
import { loadAdminCaptcha, loginAdmin } from '@/lib/admin-auth'

export default defineComponent({
  name: 'AdminLoginView',
  setup() {
    const route = useRoute()
    const router = useRouter()
    const username = ref('')
    const password = ref('')
    const code = ref('')
    const captcha = ref<{ id: string; image: string }>()
    const loadingCaptcha = ref(false)
    const submitting = ref(false)
    const error = ref(route.query.unavailable === '1' ? '暂时无法检查登录状态，请重试。' : '')
    const captchaError = ref('')

    async function refreshCaptcha() {
      if (loadingCaptcha.value) return
      loadingCaptcha.value = true
      captcha.value = undefined
      code.value = ''
      captchaError.value = ''
      try {
        captcha.value = await loadAdminCaptcha()
      } catch {
        captchaError.value = '验证码加载失败，请重试。'
      } finally {
        loadingCaptcha.value = false
      }
    }

    async function submit(event: SubmitEvent) {
      event.preventDefault()
      if (submitting.value || !captcha.value) return
      if (!username.value.trim() || !password.value || !/^\d{6}$/.test(code.value)) {
        error.value = '请输入用户名、密码和 6 位图片验证码。'
        return
      }
      error.value = ''
      submitting.value = true
      try {
        await loginAdmin(username.value.trim(), password.value, captcha.value.id, code.value)
        const target = route.query.next
        const internal = typeof target === 'string' && /^\/(?![\/\\])/.test(target)
          && router.resolve(target).name !== 'admin-login'
        await router.replace(internal ? target : '/')
      } catch (failure) {
        error.value = failure instanceof Error ? failure.message : '登录失败，请重试。'
        await refreshCaptcha()
      } finally {
        submitting.value = false
      }
    }

    onMounted(() => { void refreshCaptcha() })

    return () => (
      <main class="flex min-h-dvh items-center justify-center bg-background px-4 py-10">
        <ElCard shadow="never" class="w-full max-w-md rounded-2xl! bg-card [--el-card-padding:1.75rem] sm:[--el-card-padding:2rem]">
          <div class="mb-7 flex items-center gap-3">
            <span class="grid size-11 shrink-0 place-items-center rounded-xl border border-primary/15 bg-sidebar-primary text-primary">
              <Landmark class="size-5" aria-hidden="true" />
            </span>
            <div>
              <p class="text-sm font-semibold text-primary">LoanAdmin</p>
              <h1 class="text-xl font-semibold tracking-tight">管理员登录</h1>
            </div>
          </div>
          <form class="flex flex-col gap-4" onSubmit={submit}>
            {error.value ? <ElAlert role="alert" type="error" title={error.value} closable={false} showIcon /> : null}
            <div class="grid gap-1.5">
              <label for="admin-username" class="text-sm font-medium">用户名</label>
              <ElInput id="admin-username" size="large" autocomplete="username" maxlength={32}
                modelValue={username.value} {...{ 'onUpdate:modelValue': (value: string) => { username.value = value } }}
                v-slots={{ prefix: () => <UserRound class="size-4" aria-hidden="true" /> }} />
            </div>
            <div class="grid gap-1.5">
              <label for="admin-password" class="text-sm font-medium">密码</label>
              <ElInput id="admin-password" size="large" type="password" autocomplete="current-password" showPassword
                modelValue={password.value} {...{ 'onUpdate:modelValue': (value: string) => { password.value = value } }}
                v-slots={{ prefix: () => <LockKeyhole class="size-4" aria-hidden="true" /> }} />
            </div>
            <div class="grid gap-1.5">
              <label for="admin-captcha" class="text-sm font-medium">图片验证码</label>
              <div class="flex min-w-0 gap-2">
                <ElInput id="admin-captcha" class="min-w-0 flex-1" size="large" inputmode="numeric" autocomplete="off" maxlength={6}
                  placeholder="6 位数字" modelValue={code.value}
                  {...{ 'onUpdate:modelValue': (value: string) => { code.value = value.replace(/\D/g, '').slice(0, 6) } }} />
                <button type="button" aria-label="更换验证码" title="更换验证码"
                  class="flex h-10 w-36 shrink-0 items-center justify-center gap-1 overflow-hidden rounded-lg border bg-background text-xs text-muted-foreground hover:border-primary disabled:opacity-60"
                  disabled={loadingCaptcha.value || submitting.value} onClick={() => { void refreshCaptcha() }}>
                  {captcha.value
                    ? <img class="size-full object-contain" src={'data:image/png;base64,' + captcha.value.image} alt="六位数字验证码，点击更换" width="164" height="52" />
                    : <><RefreshCw class="size-3.5" aria-hidden="true" />{loadingCaptcha.value ? '加载中' : '重新加载'}</>}
                </button>
              </div>
              {captchaError.value ? <p role="status" class="text-xs text-destructive">{captchaError.value}</p> : null}
            </div>
            <ElButton type="primary" size="large" nativeType="submit" class="mt-2 w-full" loading={submitting.value}
              disabled={!captcha.value || loadingCaptcha.value}>登录</ElButton>
          </form>
        </ElCard>
      </main>
    )
  },
})
