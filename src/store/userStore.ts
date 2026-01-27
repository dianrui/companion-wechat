import type { MyDeviceItemDTO, UserProfileResponse } from '@/api/globals'
import { defineStore } from 'pinia'
import Apis from '@/api'

/**
 * 用户状态管理
 */
export const useUserStore = defineStore('user', {
  state: () => ({
    // access token
    token: uni.getStorageSync('authToken') || '',
    // 用户信息
    userInfo: null as UserProfileResponse | null,
    // 登录状态
    isLoggedIn: false,
    // loading
    loading: false,
    // 当前设备
    currentDevice: null as MyDeviceItemDTO | null,
    myDevices: [] as MyDeviceItemDTO[],
    touristMode: true,
  }),

  getters: {
    /** 是否已登录（仅判断 token 是否存在） */
    isUserLoggedIn: state => !!state.token,

    /** 是否已通过 token 校验（存在且未过期） */
    isAuthenticated: state => {
      if (!state.token) return false
      const expireAt = uni.getStorageSync('expireAt')
      if (!expireAt) return false
      return Date.now() < expireAt
    },

    /** 显示昵称（手机号兜底） */
    displayName: state => state.userInfo?.phone ?? '未登录用户',
  },

  actions: {
    /* ======================= 登录 ======================= */

    /**
     * 手机号登录
     */
    async phoneLogin(phoneCode: string) {
      try {
        this.loading = true

        const res = await Apis.miniAppAuthController.phoneLogin({
          data: { phoneCode },
        })

        const { accessToken, refreshToken, expiresIn } = res
        this.setToken(accessToken, refreshToken, expiresIn)
        this.touristMode = false
        await this.fetchUserInfo()
        return res
      }
      catch (error) {
        console.error('登录失败:', error)
        this.logout()
        throw error
      }
      finally {
        this.loading = false
      }
    },
    async login(phone: string, code: string) {
      try {
        this.loading = true
        const res = await Apis.authController.login({
          data: { contact: phone, code },
        })
        const { accessToken, refreshToken, expiresIn } = res
        this.setToken(accessToken, refreshToken, expiresIn)
        this.touristMode = false
        await this.fetchUserInfo()
        return res
      }
      catch (error) {
        console.error('登录失败:', error)
        this.logout()
        throw error
      }
      finally {
        this.loading = false
      }
    },
    /* ======================= 用户信息 ======================= */

    /**
     * 获取当前用户信息
     */
    async fetchUserInfo() {
      if (!this.token) {
        throw new Error('未登录，无法获取用户信息')
      }

      try {
        const res = await Apis.miniAppUserController.getCurrentUserProfile()
        this.setUserInfo(res)
      }
      catch (error) {
        console.error('获取用户信息失败:', error)
        this.logout()
        throw error
      }
    },

    /* ======================= Token 管理 ======================= */

    /**
     * 设置 token（expiresIn 单位：秒）
     */
    setToken(token: string, refreshToken: string, expiresIn: number) {
      const expireAt = Date.now() + expiresIn * 1000

      this.token = token
      this.isLoggedIn = !!token
      this.touristMode = !token

      uni.setStorageSync('authToken', token)
      uni.setStorageSync('refreshToken', refreshToken)
      uni.setStorageSync('expireAt', expireAt)
    },

    /**
     * 判断 token 是否过期
     */
    isTokenExpired() {
      const expireAt = uni.getStorageSync('expireAt')
      return expireAt ? Date.now() >= expireAt : true
    },

    /**
     * 刷新 token
     */
    async refreshToken() {
      const refreshToken = uni.getStorageSync('refreshToken')
      if (!refreshToken) {
        throw new Error('没有刷新令牌')
      }

      try {
        const res = await Apis.authController.refreshToken({
          data: { refreshToken },
        })

        const {
          accessToken,
          refreshToken: newRefreshToken,
          expiresIn,
        } = res.data

        this.setToken(accessToken, newRefreshToken, expiresIn)
        return res
      }
      catch (error) {
        console.error('刷新 token 失败:', error)
        this.logout()
        throw error
      }
    },

    /* ======================= 登录态检查 ======================= */

    /**
     * 启动时 / 路由守卫调用
     */
    async checkAuthStatus() {
      const token = uni.getStorageSync('authToken')
      if (!token) {
        this.touristMode = true
        return false
      }

      this.token = token
      this.isLoggedIn = true
      this.touristMode = false

      // token 过期 → 刷新
      if (this.isTokenExpired()) {
        try {
          await this.refreshToken()
        }
        catch {
          this.logout()
          return false
        }
      }

      try {
        await this.fetchUserInfo()
        return true
      }
      catch {
        this.logout()
        return false
      }
    },

    /* ======================= 其他 ======================= */

    setUserInfo(userInfo: UserProfileResponse) {
      this.userInfo = userInfo
      this.isLoggedIn = true
    },

    setCurrentDevice(device: MyDeviceItemDTO) {
      this.currentDevice = device
    },

    setMyDevices(devices: MyDeviceItemDTO[]) {
      this.myDevices = devices
    },
    /**
     * 登出
     */
    logout() {
      this.token = ''
      this.userInfo = null
      this.isLoggedIn = false
      this.touristMode = true
      this.currentDevice = null
      this.myDevices = []
      uni.removeStorageSync('authToken')
      uni.removeStorageSync('refreshToken')
      uni.removeStorageSync('expireAt')
    },
  },
})
