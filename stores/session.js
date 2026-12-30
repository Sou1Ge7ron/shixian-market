import { defineStore } from 'pinia'
import { demoMode, request } from '../shared/api'
import { openLogin } from '../shared/navigation'

const profileKey = demoMode ? 'shixian_demo_profile' : 'shixian_cloud_profile'

export const useSessionStore = defineStore('session', {
  state: () => ({ user: null, marketVersion: 0 }),
  actions: {
    restore() {
      const valid = demoMode || Number(uni.getStorageSync('uni_id_token_expired')) > Date.now()
      this.user = valid ? uni.getStorageSync(profileKey) || null : null
    },
    async authenticate(action, args) {
      const result = await request(action, args)
      if (!demoMode) {
        uni.setStorageSync('uni_id_token', result.token)
        uni.setStorageSync('uni_id_token_expired', result.tokenExpired)
      }
      uni.setStorageSync(profileKey, result.user)
      this.user = result.user
    },
    clear() {
      uni.removeStorageSync(profileKey)
      if (!demoMode) {
        uni.removeStorageSync('uni_id_token')
        uni.removeStorageSync('uni_id_token_expired')
      }
      this.user = null
    },
    async logout() {
      if (!demoMode) {
        try {
          await this.call('logout')
        } finally {
          this.clear()
        }
      } else {
        this.clear()
      }
    },
    signedIn() {
      if (!demoMode && this.user && Number(uni.getStorageSync('uni_id_token_expired')) <= Date.now()) this.clear()
      return Boolean(this.user)
    },
    async call(action, args) {
      try {
        return await request(action, args, this.user)
      } catch (error) {
        if (error.code === 'LOGIN_REQUIRED' || error.errCode === 'uni-id-token-expired' ||
          error.errCode === 'uni-id-check-token-failed') this.clear()
        throw error
      }
    },
    requireLogin(next) {
      if (this.signedIn()) return true
      openLogin(next)
      return false
    },
    markMarketChanged() {
      this.marketVersion += 1
    }
  }
})

