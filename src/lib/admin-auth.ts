import { shallowRef } from 'vue'

interface AdminAccount {
  id: number
  username: string
  role: 'admin'
}

interface Captcha {
  id: string
  image: string
}

export const adminAccount = shallowRef<AdminAccount | null>(null)
let sessionCheck: Promise<boolean> | undefined

function adminRequest(path: string, payload?: object) {
  return fetch('/api/admin/' + path, {
    credentials: 'same-origin',
    ...(payload === undefined ? {} : {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  })
}

async function responseError(response: Response, fallback: string) {
  const body = await response.json().catch(() => null)
  return new Error(typeof body?.message === 'string' ? body.message : fallback)
}

export async function apiData<T>(path: string, method = 'GET', payload?: object): Promise<T> {
  const send = () => fetch('/api/admin/' + path, {
    method, credentials: 'same-origin',
    ...(payload === undefined ? {} : {
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
    }),
  })
  let result = await send()
  if (result.status === 401 && await checkAdminSession()) result = await send()
  if (!result.ok) throw await responseError(result, result.status === 404 && path.startsWith('demo')
    ? '当前环境尚未启用此业务接口' : '后台接口请求失败')
  return result.status === 204 ? undefined as T : result.json()
}

export function checkAdminSession() {
  if (!sessionCheck) {
    sessionCheck = (async () => {
      let me = await adminRequest('me')
      if (me.status === 401) {
        const refreshed = await adminRequest('refresh', {})
        if (refreshed.ok) me = await adminRequest('me')
        else if (refreshed.status !== 401) throw await responseError(refreshed, '无法检查登录状态')
      }
      if (me.status === 401 || me.status === 403) {
        adminAccount.value = null
        return false
      }
      if (!me.ok) throw await responseError(me, '无法检查登录状态')
      adminAccount.value = await me.json()
      return true
    })().finally(() => { sessionCheck = undefined })
  }
  return sessionCheck
}

export async function loadAdminCaptcha(): Promise<Captcha> {
  const response = await adminRequest('captcha')
  if (!response.ok) throw await responseError(response, '无法加载图片验证码')
  return response.json()
}

export async function loginAdmin(username: string, password: string, captchaId: string, captchaCode: string) {
  const response = await adminRequest('login', { username, password, captcha_id: captchaId, captcha_code: captchaCode })
  if (!response.ok) throw await responseError(response, '登录失败')
}

export async function logoutAdmin() {
  const response = await adminRequest('logout', {})
  if (!response.ok) throw await responseError(response, '退出登录失败')
  adminAccount.value = null
}
