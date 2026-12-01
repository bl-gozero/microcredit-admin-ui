export type UserStatus = 'active' | 'disabled' | 'restricted' | 'closing' | 'closed'

export interface UserProfile {
  realName: string
  phone: string
  email: string
  country: string
  region: string
}

export interface User extends UserProfile {
  id: number
  username: string
  status: UserStatus
  createdAt: string
  verificationStatus: string
  loanStatus: string
  lastLoginAt: string | null
  lastLoginIp: string
  lastLoginDevice: string
}

export interface UserAction {
  id: number
  admin: string
  action: 'profile' | 'status'
  before: Record<string, string>
  after: Record<string, string>
  reason: string
  at: string
}

export interface UserPage {
  items: User[]
  total: number
  page: number
  pageSize: number
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

export async function request<T = void>(path: string, method = 'GET', data?: object): Promise<T> {
  let response: Response
  try {
    response = await fetch('/api/admin/' + path, {
      method,
      headers: data ? { 'Content-Type': 'application/json' } : undefined,
      body: data ? JSON.stringify(data) : undefined,
    })
  } catch {
    throw new Error('无法连接服务，请重试')
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new ApiError(response.status, body?.message || '请求失败，请重试')
  }
  return response.status === 204 ? undefined as T : response.json()
}
