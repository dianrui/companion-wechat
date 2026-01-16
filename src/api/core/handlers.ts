/*
 * @Author: weisheng
 * @Date: 2025-04-17 15:58:11
 * @LastEditTime: 2025-06-15 21:47:22
 * @LastEditors: weisheng
 * @Description: Alova response and error handlers
 * @FilePath: /wot-starter/src/api/core/handlers.ts
 */
import type { Method } from 'alova'
import router from '@/router'

// Custom error class for API errors
export class ApiError extends Error {
  code: number
  data?: any

  constructor(message: string, code: number, data?: any) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.data = data
  }
}

// Define a type for the expected API response structure
interface ApiResponse {
  code: number
  message?: string
  data?: any
  isSuccess?: boolean
  total?: number
  more?: boolean
}

// Handle successful responses
export async function handleAlovaResponse(
  response: UniApp.RequestSuccessCallbackResult | UniApp.UploadFileSuccessCallbackResult | UniApp.DownloadSuccessData,
) {
  const globalToast = useGlobalToast()
  // Extract status code and data from UniApp response
  const { statusCode, data } = response as UniNamespace.RequestSuccessCallbackResult

  // 处理401/403错误（如果不是在handleAlovaResponse中处理的）
  if ((statusCode === 401 || statusCode === 403)) {
    // 如果是未授权错误，清除用户信息并跳转到登录页
    // globalToast.error({ msg: '登录已过期，请重新登录！', duration: 500 })
    const timer = setTimeout(() => {
      clearTimeout(timer)
      // router.replaceAll({ name: 'login' })
    }, 500)

    throw new ApiError('登录已过期，请重新登录！', statusCode, data)
  }

  // Handle HTTP error status codes
  if (statusCode >= 400) {
    globalToast.error(`Request failed with status: ${statusCode}`)
    throw new ApiError(`Request failed with status: ${statusCode}`, statusCode, data)
  }

  // The data is already parsed by UniApp adapter
  const json = data as ApiResponse
  // Log response in development
  if (import.meta.env.MODE === 'development') {
    console.log('[Alova Response]', json)
  }

  // todo 刷新token
  if (json.code === 401 || json.code === 403) {
    // If the API returns a 401 or 403 error, clear user info and redirect to login
    // globalToast.error({ msg: '登录已过期，请重新登录！', duration: 1500 })
    const timer = setTimeout(() => {
      clearTimeout(timer)
      // router.replaceAll({ name: 'login' })
    }, 500)
    console.error('登录已过期，请重新登录！', json)
    throw new ApiError('登录已过期，请重新登录！', json.code, json.data)
  }
  if (json.code >= 400) {
    throw new ApiError(json.message || '请求失败', json.code, json.data)
  }
  // Return data for successful responses
  return json.data
}

// Handle request errors
export function handleAlovaError(error: any, method: Method) {
  const globalToast = useGlobalToast()
  // Log error in development
  if (import.meta.env.MODE === 'development') {
    console.error('[Alova Error]', error, method)
  }

  const requestUrl = String((method as any)?.url || '')
  const requestUrlNoQuery = requestUrl.split('?')[0]
  const suppressToastForThisRequest =
    requestUrlNoQuery.includes('/v1/miniapp/devices/bind')
    || requestUrlNoQuery.includes('/v1/miniapp/devices/unbind')
    || requestUrlNoQuery.includes('miniapp/devices/bind')
    || requestUrlNoQuery.includes('miniapp/devices/unbind')

  // 处理401/403错误（如果不是在handleAlovaResponse中处理的）
  if (error instanceof ApiError && (error.code === 401 || error.code === 403)) {
    // 如果是未授权错误，清除用户信息并跳转到登录页
    globalToast.error({ msg: '登录已过期，请重新登录！', duration: 1500 })
    const timer = setTimeout(() => {
      clearTimeout(timer)
      // router.replaceAll({ name: 'login' })
    }, 1500)
    throw new ApiError('登录已过期，请重新登录！', error.code, error.data)
  }

  // 某些接口后端可能返回非 0 code 但业务已落库（例如绑定/解绑的幂等场景）。
  // 这类接口的提示由调用方基于“刷新后的真实状态”决定，避免先弹全局失败提示造成误导。
  if (suppressToastForThisRequest) {
    throw error
  }

  // Handle different types of errors
  if (error.name === 'NetworkError') {
    globalToast.error('网络错误，请检查您的网络连接')
  }
  else if (error.name === 'TimeoutError') {
    globalToast.error('请求超时，请重试')
  }
  else if (error instanceof ApiError) {
    globalToast.error(error.message || '请求失败')
  }
  else {
    globalToast.error('发生意外错误')
  }

  throw error
}
