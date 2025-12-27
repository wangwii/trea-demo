import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useAuthStore = defineStore('auth', () => {
  const userInfo = ref<any>(null)
  const token = ref<string>('')
  const rssUrls = ref<string[]>([])

  const isLoggedIn = computed(() => !!token.value)

  const login = (newToken: string, newUserInfo: any) => {
    token.value = newToken
    userInfo.value = newUserInfo
    localStorage.setItem('token', newToken)
    localStorage.setItem('userInfo', JSON.stringify(newUserInfo))
    // 登录时加载RSS源
    loadRssUrls()
  }

  const logout = () => {
    token.value = ''
    userInfo.value = null
    rssUrls.value = []
    localStorage.removeItem('token')
    localStorage.removeItem('userInfo')
    localStorage.removeItem('rssUrls')
  }

  const checkLoginStatus = () => {
    const savedToken = localStorage.getItem('token')
    const savedUserInfo = localStorage.getItem('userInfo')
    if (savedToken && savedUserInfo) {
      token.value = savedToken
      userInfo.value = JSON.parse(savedUserInfo)
      // 检查登录状态时加载RSS源
      loadRssUrls()
    }
  }

  const loadRssUrls = () => {
    const savedRssUrls = localStorage.getItem('rssUrls')
    if (savedRssUrls) {
      rssUrls.value = JSON.parse(savedRssUrls)
    }
  }

  const saveRssUrls = (urls: string[]) => {
    rssUrls.value = urls
    localStorage.setItem('rssUrls', JSON.stringify(urls))
  }

  const addRssUrl = (url: string) => {
    if (!rssUrls.value.includes(url)) {
      rssUrls.value.push(url)
      saveRssUrls(rssUrls.value)
    }
  }

  const removeRssUrl = (index: number) => {
    rssUrls.value.splice(index, 1)
    saveRssUrls(rssUrls.value)
  }

  const updateUserInfo = (newUserInfo: any) => {
    userInfo.value = {
      ...userInfo.value,
      ...newUserInfo
    }
    localStorage.setItem('userInfo', JSON.stringify(userInfo.value))
  }

  return {
    userInfo,
    token,
    rssUrls,
    isLoggedIn,
    login,
    logout,
    checkLoginStatus,
    saveRssUrls,
    addRssUrl,
    removeRssUrl,
    updateUserInfo,
    loadRssUrls
  }
})
