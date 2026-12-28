import { shallowRef } from 'vue'
import { adminTimeZone, setAdminTimeZone } from './admin-time'
import { apiURL } from './api-url'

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
export type PageGrant = { read: boolean; write: boolean }
export const pageGrants = shallowRef<Record<string, PageGrant>>({})
export const pageKey = (path:string) => '/'+(path.split('/')[1]??'')
export const canAccessPage = (path:string) => adminAccount.value?.username==='admin' || pageGrants.value[pageKey(path)]?.read===true
export const canViewPage=(path:string)=>canAccessPage(path)||(path==='/settings'&&canAccessPage('/payment-settings'))
export const canOperatePage = (path=window.location.pathname) => adminAccount.value?.username==='admin' || pageGrants.value[pageKey(path)]?.write===true
let sessionCheck: Promise<boolean> | undefined

function adminRequest(path: string, payload?: object) {
  return fetch(apiURL('admin/' + path), {
    credentials: 'include',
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
  const send = () => fetch(apiURL('admin/' + path), {
    method, credentials: 'include',
    ...(payload instanceof Blob ? { body: payload } : payload === undefined ? {} : {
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
        pageGrants.value = {}
        return false
      }
      if (!me.ok) throw await responseError(me, '无法检查登录状态')
      adminAccount.value = await me.json()
      if(adminAccount.value?.username!=='admin'){
        pageGrants.value = {}
        const grants=await adminRequest('my-pages')
        if(!grants.ok)throw await responseError(grants,'无法读取页面权限')
        pageGrants.value=await grants.json()
      }
      try {
        const currentZone = adminTimeZone.value
        const display = await adminRequest('settings/display-time')
        if (display.ok) {
          const { timeZone } = await display.json()
          if (adminTimeZone.value === currentZone) setAdminTimeZone(timeZone)
        }
      } catch { /* Keep the current display preference until the next session check. */ }
      return true
    })().finally(() => { sessionCheck = undefined })
  }
  return sessionCheck
}

export async function loadVerificationPhoto(id: string, kind: string) {
  const send = () => fetch(apiURL('admin/demo/verification/' + encodeURIComponent(id) + '/photos/' + encodeURIComponent(kind) + '?direct=1'),
    { credentials: 'include', cache: 'no-store' })
  let result = await send()
  if (result.status === 401 && await checkAdminSession()) result = await send()
  if (result.status === 403) throw new Error('没有查看证件照片的权限')
  if (result.status === 404) throw new Error('该照片当前不可用')
  if (result.ok && result.headers.get('Content-Type')?.includes('application/json')) {
    const { url } = await result.json()
    if (typeof url === 'string' && url.startsWith('https://')) return url
    result = await fetch(apiURL('admin/demo/verification/' + encodeURIComponent(id) + '/photos/' + encodeURIComponent(kind)),
      { credentials: 'include', cache: 'no-store' })
  }
  if (!result.ok || !result.headers.get('Content-Type')?.startsWith('image/')) throw new Error('照片加载失败')
  return result.blob()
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
  pageGrants.value = {}
}
