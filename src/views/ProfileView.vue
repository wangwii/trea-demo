<template>
  <div class="profile-container">
    <div class="profile-card">
      <h2 class="profile-title">完善个人信息</h2>
      <el-form ref="profileForm" :model="profileForm" label-width="80px">
        <el-form-item label="昵称" prop="nickname">
          <el-input 
            v-model="profileForm.nickname" 
            placeholder="请输入您的昵称（可选）" 
            maxlength="20"
            show-word-limit
          ></el-input>
        </el-form-item>
        
        <el-form-item>
          <div class="form-actions">
            <el-button type="primary" @click="saveProfile" :loading="isSaving">保存</el-button>
            <el-button @click="skipProfile">返回首页</el-button>
          </div>
        </el-form-item>
      </el-form>
      
      <!-- 登录提示 -->
      <div v-if="!isLoggedIn" class="login-tip">
        <el-alert
          title="登录提示"
          type="info"
          description="登录后可以同步您的个人信息"
          :closable="false"
          center
        >
          <template #action>
            <el-button type="text" size="small" @click="handleLogin">去登录</el-button>
          </template>
        </el-alert>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const authStore = useAuthStore()
const profileForm = reactive({
  nickname: ''
})
const isSaving = ref(false)

// 使用computed获取登录状态
const isLoggedIn = computed(() => authStore.isLoggedIn)

const saveProfile = async () => {
  isSaving.value = true
  try {
    // 只在登录状态下更新用户昵称
    if (isLoggedIn.value && profileForm.nickname.trim()) {
      authStore.updateUserInfo({ nickname: profileForm.nickname.trim() })
    }
    
    // 跳转到首页
    router.push('/')
  } catch (error) {
    console.error('保存信息失败:', error)
  } finally {
    isSaving.value = false
  }
}

const skipProfile = () => {
  // 直接跳转到首页
  router.push('/')
}

const handleLogin = () => {
  router.push('/login')
}

onMounted(() => {
  // 初始化表单数据，允许匿名用户访问
  profileForm.nickname = authStore.userInfo?.nickname || ''
})
</script>

<style scoped>
.profile-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background-color: #f5f7fa;
  padding: 24px;
}

.profile-card {
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  padding: 32px;
  width: 100%;
  max-width: 600px;
}

.profile-title {
  font-size: 24px;
  color: #333;
  margin-bottom: 24px;
  text-align: center;
}

.avatar-tip {
  color: #909399;
  font-size: 12px;
  margin: 8px 0 0 0;
}

.rss-section {
  margin-top: 16px;
}

.rss-input-group {
  display: flex;
  align-items: center;
  margin-bottom: 16px;
}

.rss-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.rss-item {
  margin: 0;
}

.rss-item-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.rss-url {
  flex: 1;
  font-size: 14px;
  color: #606266;
  word-break: break-all;
}

.no-rss {
  color: #909399;
  font-size: 14px;
  text-align: center;
  padding: 20px;
  background-color: #f5f7fa;
  border-radius: 8px;
}

.form-actions {
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-top: 24px;
}

@media (max-width: 768px) {
  .profile-container {
    padding: 16px;
  }
  
  .profile-card {
    padding: 24px;
  }
  
  .profile-title {
    font-size: 20px;
  }
  
  .rss-input-group {
    flex-direction: column;
    align-items: stretch;
  }
  
  .rss-input-group .el-input {
    margin-right: 0;
    margin-bottom: 12px;
  }
  
  .form-actions {
    flex-direction: column;
  }
  
  .form-actions .el-button {
    width: 100%;
  }
}
</style>