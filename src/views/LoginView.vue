<template>
  <div class="login-container">
    <div class="login-card">
      <h2 class="login-title">欢迎登录</h2>
      <div class="login-content">
        <div class="login-methods">
          <el-radio-group v-model="loginMethod" size="large" @change="onLoginMethodChange">
            <el-radio-button label="wechat">
              <el-icon class="icon"><ChatRound /></el-icon>
              <span>微信</span>
            </el-radio-button>
            <el-radio-button label="feishu">
              <el-icon class="icon"><Message /></el-icon>
              <span>飞书</span>
            </el-radio-button>
            <el-radio-button label="dingtalk">
              <el-icon class="icon"><Connection /></el-icon>
              <span>钉钉</span>
            </el-radio-button>
          </el-radio-group>
        </div>
        
        <div class="qr-code-section">
          <div class="qr-code-container">
            <img v-if="qrCodeUrl" :src="qrCodeUrl" alt="登录二维码" class="qr-code-img" />
            <div v-else class="loading">加载中...</div>
          </div>
          <p class="qr-code-tip">{{ getLoginTip() }}</p>
        </div>
        
        <div class="platform-info">
          <div class="platform-logo">
            <el-icon class="icon" v-if="loginMethod === 'wechat'"><ChatRound /></el-icon>
            <el-icon class="icon" v-else-if="loginMethod === 'feishu'"><Message /></el-icon>
            <el-icon class="icon" v-else-if="loginMethod === 'dingtalk'"><Connection /></el-icon>
          </div>
          <p class="platform-name">{{ getPlatformName() }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ChatRound, Message, Connection } from '@element-plus/icons-vue'
import { useAuthStore } from '../stores/auth'
import { wechatService } from '../services/wechat'
import { feishuService } from '../services/feishu'
import { dingtalkService } from '../services/dingtalk'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const qrCodeUrl = ref<string>('')
const loginMethod = ref<'wechat' | 'feishu' | 'dingtalk'>('wechat')
let checkLoginInterval: number | null = null

const getPlatformName = () => {
  const names = {
    wechat: '微信登录',
    feishu: '飞书登录',
    dingtalk: '钉钉登录'
  }
  return names[loginMethod.value]
}

const getLoginTip = () => {
  const tips = {
    wechat: '请使用微信扫码登录',
    feishu: '请使用飞书扫码登录',
    dingtalk: '请使用钉钉扫码登录'
  }
  return tips[loginMethod.value]
}

const generateQrCode = () => {
  const redirectUri = `${window.location.origin}/login`
  let loginUrl = ''
  
  switch (loginMethod.value) {
    case 'wechat':
      loginUrl = wechatService.getLoginUrl(redirectUri)
      break
    case 'feishu':
      loginUrl = feishuService.getLoginUrl(redirectUri)
      break
    case 'dingtalk':
      loginUrl = dingtalkService.getLoginUrl(redirectUri)
      break
  }
  
  qrCodeUrl.value = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(loginUrl)}`
}

const handleCallback = async () => {
  const code = route.query.code as string
  if (code) {
    try {
      let tokenData: any
      let userInfo: any
      
      switch (loginMethod.value) {
        case 'wechat':
          tokenData = await wechatService.getAccessToken(code)
          userInfo = await wechatService.getUserInfo(tokenData.access_token, tokenData.openid)
          break
        case 'feishu':
          tokenData = await feishuService.getAccessToken(code)
          const feishuUserInfo = await feishuService.getUserInfo(tokenData.data.access_token)
          userInfo = {
            nickname: feishuUserInfo.data.user.name,
            headimgurl: feishuUserInfo.data.user.avatar_url,
            openid: feishuUserInfo.data.user.open_id
          }
          break
        case 'dingtalk':
          tokenData = await dingtalkService.getAccessToken(code)
          const dingtalkUserInfo = await dingtalkService.getUserInfo(tokenData.access_token)
          userInfo = {
            nickname: dingtalkUserInfo.nick,
            headimgurl: dingtalkUserInfo.avatarUrl,
            openid: dingtalkUserInfo.openid
          }
          break
      }
      
      authStore.login(tokenData.access_token || tokenData.data.access_token, userInfo)
      
      // 登录成功后跳转到之前的页面或首页
      const redirect = route.query.redirect as string || '/'
      router.push(redirect)
    } catch (error) {
      console.error(`${getPlatformName()}失败:`, error)
    }
  }
}

const checkLoginStatus = () => {
  if (authStore.isLoggedIn) {
    router.push('/')
  }
}

const onLoginMethodChange = () => {
  generateQrCode()
}

onMounted(() => {
  checkLoginStatus()
  handleCallback()
  generateQrCode()
  
  checkLoginInterval = window.setInterval(() => {
    checkLoginStatus()
  }, 2000)
})

onUnmounted(() => {
  if (checkLoginInterval) {
    clearInterval(checkLoginInterval)
  }
})
</script>

<style scoped>
.login-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.login-card {
  background: white;
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  padding: 32px;
  width: 90%;
  max-width: 400px;
  text-align: center;
}

.login-title {
  font-size: 24px;
  color: #333;
  margin-bottom: 24px;
}

.login-content {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.login-methods {
  margin-bottom: 12px;
}

.login-methods .icon {
  margin-right: 4px;
  font-size: 16px;
  color: inherit;
}

.qr-code-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.qr-code-container {
  width: 200px;
  height: 200px;
  display: flex;
  justify-content: center;
  align-items: center;
  background: white;
  border: 2px solid #f0f0f0;
  border-radius: 8px;
}

.qr-code-img {
  width: 180px;
  height: 180px;
}

.loading {
  color: #666;
  font-size: 14px;
}

.qr-code-tip {
  color: #666;
  font-size: 14px;
  margin: 0;
}

.platform-info {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.platform-logo {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: #07c160;
  display: flex;
  justify-content: center;
  align-items: center;
}

.platform-logo .icon {
  font-size: 32px;
  color: white;
}

.platform-name {
  font-size: 16px;
  color: #333;
  margin: 0;
}

@media (max-width: 768px) {
  .login-card {
    padding: 24px;
    margin: 0 16px;
  }
  
  .login-title {
    font-size: 20px;
  }
  
  .login-methods {
    margin-bottom: 8px;
  }
  
  .qr-code-container {
    width: 160px;
    height: 160px;
  }
  
  .qr-code-img {
    width: 140px;
    height: 140px;
  }
}
</style>
