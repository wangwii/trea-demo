<template>
  <div class="home-container">
    <header class="home-header">
      <div class="header-content">
        <h1 class="app-title">RSS订阅中心</h1>
        <div class="user-info">
          <template v-if="isLoggedIn">
            <el-avatar :src="userInfo?.headimgurl || ''" size="small"></el-avatar>
            <span class="user-name">{{ userInfo?.nickname || '用户' }}</span>
            <el-button type="text" @click="handleLogout" size="small">退出登录</el-button>
          </template>
          <template v-else>
            <el-button type="primary" @click="handleLogin" size="small">登录</el-button>
          </template>
        </div>
      </div>
    </header>
    
    <main class="home-main">
      <!-- 内容刷新按钮 -->
      <div class="content-refresh">
        <el-button 
          type="primary" 
          @click="refreshContent" 
          :loading="isLoading"
          size="small"
        >
          <el-icon v-if="!isLoading"><Refresh /></el-icon>
          <span>{{ isLoading ? '刷新中...' : '刷新内容' }}</span>
        </el-button>
        
        <!-- 语音输入按钮 -->
        <el-button 
          :type="isListening ? 'success' : 'info'" 
          @click="toggleVoiceInput"
          :loading="isListening"
          size="small"
          :title="isListening ? '停止语音输入' : '开始语音输入'"
        >
          <el-icon><Microphone /></el-icon>
          <span>{{ isListening ? '识别中...' : '语音输入' }}</span>
        </el-button>
        
        <span class="last-refresh" v-if="lastRefreshTime">上次刷新: {{ lastRefreshTime }}</span>
      </div>
      
      <!-- 内容列表区域 -->
      <div class="content-layout">
        <div class="content-main">
          <!-- 无订阅源时显示引导提示 -->
          <div v-if="rssItems.length === 0" class="no-rss-guide">
            <div class="guide-icon">
              <el-icon class="icon"><Document /></el-icon>
            </div>
            <h3 class="guide-title">暂无RSS订阅源</h3>
            <p class="guide-text">开始添加您的第一个RSS订阅源，获取最新资讯</p>
            <el-button 
              type="primary" 
              @click="goToRssManage"
              size="large"
              class="guide-btn"
            >
              添加第一个订阅源
            </el-button>
            <p class="guide-help">登录后可以同步您的订阅源</p>
          </div>
          
          <!-- 内容加载中 -->
          <div v-else-if="isLoading" class="loading-content">
            <el-skeleton :rows="10" animated>
              <template #template>
                <el-skeleton-item variant="h3" style="margin-bottom: 16px;"></el-skeleton-item>
                <el-skeleton-item variant="paragraph" :rows="3"></el-skeleton-item>
                <el-divider></el-divider>
              </template>
            </el-skeleton>
          </div>
          
          <!-- 无内容时提示 -->
          <div v-else-if="rssContent.length === 0" class="no-content-guide">
            <div class="guide-icon">
              <el-icon class="icon"><DocumentChecked /></el-icon>
            </div>
            <h3 class="guide-title">暂无内容</h3>
            <p class="guide-text">已添加订阅源，但尚未获取到内容</p>
            <el-button 
              type="primary" 
              @click="refreshContent" 
              size="medium"
              class="guide-btn"
            >
              手动刷新
            </el-button>
          </div>
          
          <!-- 内容列表 -->
          <div v-else class="content-list">
            <el-card 
              v-for="item in rssContent" 
              :key="item.id"
              shadow="hover"
              class="content-item"
            >
              <div class="content-item-header">
                <h3 class="content-title">
                  {{ item.title }}
                  <span class="content-source" :title="item.sourceUrl">
                    <el-tag size="small" type="info">{{ item.source }}</el-tag>
                  </span>
                </h3>
              </div>
              <div class="content-meta">
                <el-icon class="meta-icon"><Calendar /></el-icon>
                <span class="content-date">{{ formatDate(item.pubDate) }}</span>
              </div>
              <div 
                class="content-body" 
                v-html="item.content"
              ></div>
              <div class="content-footer">
                <el-button 
                  type="text" 
                  @click="openLink(item.link)"
                  size="small"
                >
                  <el-icon><Link /></el-icon>
                  查看原文
                </el-button>
              </div>
            </el-card>
          </div>
        </div>
        
        <!-- 订阅源列表侧边栏 -->
        <aside class="sources-sidebar">
          <div class="sidebar-header">
            <h3 class="sidebar-title">我的订阅源</h3>
            <el-button 
              type="primary" 
              @click="goToRssManage"
              size="small"
              class="manage-btn"
            >
              <el-icon><Plus /></el-icon>
              管理
            </el-button>
          </div>
          <div class="sidebar-content">
            <div class="sources-list">
              <div 
                v-for="(item, index) in rssItems" 
                :key="index"
                class="source-item"
              >
                <div class="source-info">
                  <div class="source-title">{{ item.title }}</div>
                  <div class="source-url">{{ item.url }}</div>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import {
  Plus,
  Document,
  Refresh,
  DocumentChecked,
  Calendar,
  Link,
  Microphone
} from '@element-plus/icons-vue'
import { useAuthStore } from '../stores/auth'
import { fetchAllRssContent } from '../services/rssContent'
import type { RssContentItem } from '../services/rssContent'

// 定义RSS项接口
interface RssItem {
  url: string
  title: string
}

// 添加SpeechRecognition类型定义
interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList
}

interface SpeechRecognitionResultList {
  readonly length: number
  item(index: number): SpeechRecognitionResult
  [index: number]: SpeechRecognitionResult
}

interface SpeechRecognitionResult {
  readonly length: number
  isFinal: boolean
  item(index: number): SpeechRecognitionAlternative
  [index: number]: SpeechRecognitionAlternative
}

interface SpeechRecognitionAlternative {
  transcript: string
  confidence: number
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string
  message: string
}

interface SpeechRecognitionConstructor {
  new(): SpeechRecognition
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean
  interimResults: boolean
  lang: string
  maxAlternatives: number
  onaudiostart: ((this: SpeechRecognition, ev: Event) => any) | null
  onaudioend: ((this: SpeechRecognition, ev: Event) => any) | null
  onend: ((this: SpeechRecognition, ev: Event) => any) | null
  onerror: ((this: SpeechRecognition, ev: SpeechRecognitionErrorEvent) => any) | null
  onnomatch: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => any) | null
  onresult: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => any) | null
  onsoundstart: ((this: SpeechRecognition, ev: Event) => any) | null
  onsoundend: ((this: SpeechRecognition, ev: Event) => any) | null
  onspeechstart: ((this: SpeechRecognition, ev: Event) => any) | null
  onspeechend: ((this: SpeechRecognition, ev: Event) => any) | null
  onstart: ((this: SpeechRecognition, ev: Event) => any) | null
  start(): void
  stop(): void
  abort(): void
}

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor
    webkitSpeechRecognition?: SpeechRecognitionConstructor
  }
}

const router = useRouter()
const authStore = useAuthStore()
const rssItems = ref<RssItem[]>([])
const rssContent = ref<RssContentItem[]>([])
const isLoading = ref(false)
const lastRefreshTime = ref<string>('')

// 语音输入相关状态
const isListening = ref(false)
const voiceInputResult = ref<string>('')
let speechRecognition: SpeechRecognition | null = null

// 初始化语音识别
const initSpeechRecognition = () => {
  // 检查浏览器支持
  if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (SpeechRecognition) {
      speechRecognition = new SpeechRecognition()
      
      // 配置语音识别
      if (speechRecognition) {
        speechRecognition.continuous = false
        speechRecognition.interimResults = false
        speechRecognition.lang = 'zh-CN'
        
        // 处理识别结果
        speechRecognition.onresult = (event) => {
          const results = event.results
          if (results && results.length > 0) {
            const firstResult = results[0]
            if (firstResult && firstResult.length > 0) {
              const firstAlternative = firstResult[0]
              if (firstAlternative) {
                const transcript = firstAlternative.transcript
                voiceInputResult.value = transcript
                isListening.value = false
                
                // 处理语音输入结果，这里可以根据实际需求扩展
                console.log('语音识别结果:', transcript)
                // 示例：如果说"刷新内容"，则执行刷新操作
                if (transcript.includes('刷新') || transcript.includes('更新')) {
                  refreshContent()
                }
              }
            }
          }
        }
        
        // 处理错误
        speechRecognition.onerror = (event) => {
          console.error('语音识别错误:', event.error)
          isListening.value = false
        }
        
        // 处理结束事件
        speechRecognition.onend = () => {
          isListening.value = false
        }
      }
    }
  } else {
    console.error('浏览器不支持语音识别API')
  }
}

// 切换语音输入状态
const toggleVoiceInput = () => {
  if (!speechRecognition) {
    initSpeechRecognition()
    if (!speechRecognition) return
  }
  
  if (isListening.value) {
    // 停止语音识别
    speechRecognition.stop()
    isListening.value = false
  } else {
    // 开始语音识别
    speechRecognition.start()
    isListening.value = true
    voiceInputResult.value = ''
  }
}

// 从localStorage加载RSS源
const loadRssUrls = () => {
  const savedRssData = localStorage.getItem('rssItems')
  if (savedRssData) {
    try {
      const data = JSON.parse(savedRssData)
      if (Array.isArray(data)) {
        if (data.length > 0 && typeof data[0] === 'string') {
          // 兼容旧格式：如果是字符串数组，转换为新格式
          rssItems.value = (data as string[]).map(url => ({
            url,
            title: extractTitleFromUrl(url)
          }))
        } else {
          // 已是新格式，直接使用
          rssItems.value = data as RssItem[]
        }
      }
    } catch (error) {
      console.error('加载RSS数据失败:', error)
      rssItems.value = []
    }
  } else {
    // 尝试加载旧格式数据
    const savedRssUrls = localStorage.getItem('rssUrls')
    if (savedRssUrls) {
      try {
        const urls = JSON.parse(savedRssUrls) as string[]
        rssItems.value = urls.map(url => ({
          url,
          title: extractTitleFromUrl(url)
        }))
      } catch (error) {
        console.error('加载旧RSS数据失败:', error)
      }
    }
  }
}

// 从URL中提取域名作为标题
const extractTitleFromUrl = (url: string): string => {
  try {
    const urlObj = new URL(url)
    let domain = urlObj.hostname
    if (domain.startsWith('www.')) {
      domain = domain.slice(4)
    }
    return domain
  } catch (error) {
    return url
  }
}

// 刷新RSS内容
const refreshContent = async () => {
  if (rssItems.value.length === 0) {
    return
  }

  isLoading.value = true
  try {
    const content = await fetchAllRssContent(rssItems.value)
    rssContent.value = content
    lastRefreshTime.value = formatDate(new Date().toISOString())
  } catch (error) {
    console.error('获取RSS内容失败:', error)
  } finally {
    isLoading.value = false
  }
}

// 格式化日期
const formatDate = (dateStr: string): string => {
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// 打开链接
const openLink = (link: string) => {
  if (link) {
    window.open(link, '_blank', 'noopener noreferrer')
  }
}

const userInfo = computed(() => authStore.userInfo)
const isLoggedIn = computed(() => authStore.isLoggedIn)

const handleLogin = () => {
  router.push('/login')
}

const handleLogout = () => {
  authStore.logout()
  router.push('/')
}

const goToRssManage = () => {
  router.push('/rss-manage')
}

// 组件挂载时加载RSS源和内容
onMounted(() => {
  loadRssUrls()
  // 延迟加载内容，避免页面加载时过于卡顿
  setTimeout(() => {
    refreshContent()
  }, 500)
})
</script>

<style scoped>
.home-container {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background-color: #f5f7fa;
}

.home-header {
  background-color: white;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  position: sticky;
  top: 0;
  z-index: 100;
}

.header-content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 16px 24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.app-title {
  font-size: 24px;
  color: #333;
  margin: 0;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.user-name {
  font-size: 14px;
  color: #666;
}

.home-main {
  flex: 1;
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px;
  width: 100%;
}

/* 内容刷新按钮 */
.content-refresh {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;
}

.last-refresh {
  font-size: 13px;
  color: #909399;
}

/* 内容布局 */
.content-layout {
  display: flex;
  gap: 24px;
  height: calc(100vh - 180px);
  overflow: hidden;
}

/* 主内容区域 */
.content-main {
  flex: 1;
  background-color: white;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* 内容列表 */
.content-list {
  flex: 1;
  padding: 24px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

/* 内容项样式 */
.content-item {
  margin: 0;
  transition: all 0.2s;
}

.content-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
}

.content-item-header {
  margin-bottom: 8px;
}

.content-title {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  margin: 0;
  line-height: 1.4;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  flex-wrap: wrap;
}

.content-source {
  flex-shrink: 0;
  margin-top: 2px;
}

.content-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 16px;
  color: #909399;
  font-size: 13px;
}

.meta-icon {
  font-size: 14px;
  color: #909399;
}

.content-body {
  margin-bottom: 16px;
  line-height: 1.6;
  font-size: 15px;
  color: #333;
}

/* 内容正文样式优化 */
.content-body p {
  margin: 0 0 12px 0;
}

.content-body img {
  max-width: 100%;
  height: auto;
  border-radius: 8px;
  margin: 8px 0;
}

.content-body a {
  color: #409eff;
  text-decoration: none;
}

.content-body a:hover {
  text-decoration: underline;
}

.content-footer {
  text-align: right;
  border-top: 1px solid #f0f0f0;
  padding-top: 12px;
}

/* 订阅源侧边栏 */
.sources-sidebar {
  width: 280px;
  background-color: white;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.sidebar-header {
  padding: 16px 20px;
  border-bottom: 1px solid #ebeef5;
  background-color: #fafafa;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.sidebar-title {
  font-size: 16px;
  color: #333;
  margin: 0;
  font-weight: 600;
}

.manage-btn {
  padding: 6px 12px;
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 4px;
}

.sidebar-content {
  flex: 1;
  padding: 16px;
  overflow-y: auto;
}

.sources-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.source-item {
  padding: 12px;
  background-color: #fafafa;
  border-radius: 8px;
  transition: all 0.2s;
}

.source-item:hover {
  background-color: #f0f0f0;
}

.source-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.source-title {
  font-size: 14px;
  font-weight: 500;
  color: #333;
  margin: 0;
}

.source-url {
  font-size: 12px;
  color: #606266;
  word-break: break-all;
  opacity: 0.8;
}

/* 加载状态 */
.loading-content {
  padding: 24px;
  overflow-y: auto;
}

/* 无内容引导 */
.no-content-guide {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  text-align: center;
  padding: 40px 24px;
}

/* 无订阅源引导 */
.no-rss-guide {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  text-align: center;
  padding: 40px 24px;
}

.guide-icon {
  width: 100px;
  height: 100px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  justify-content: center;
  align-items: center;
  margin-bottom: 20px;
  box-shadow: 0 8px 24px rgba(102, 126, 234, 0.3);
}

.guide-icon .icon {
  font-size: 52px;
  color: white;
}

.guide-title {
  font-size: 20px;
  color: #333;
  margin: 0 0 12px 0;
  font-weight: 600;
}

.guide-text {
  font-size: 15px;
  color: #666;
  margin: 0 0 24px 0;
  line-height: 1.6;
  max-width: 400px;
}

.guide-btn {
  padding: 10px 28px;
  font-size: 15px;
  margin-bottom: 12px;
}

.guide-help {
  font-size: 13px;
  color: #909399;
  margin: 0;
}

/* 响应式设计 */
@media (max-width: 1024px) {
  .content-layout {
    gap: 16px;
  }
  
  .sources-sidebar {
    width: 240px;
  }
  
  .content-title {
    font-size: 16px;
  }
}

@media (max-width: 768px) {
  .header-content {
    padding: 12px 16px;
  }
  
  .app-title {
    font-size: 20px;
  }
  
  .home-main {
    padding: 16px;
  }
  
  .content-layout {
    flex-direction: column;
    height: auto;
  }
  
  .sources-sidebar {
    width: 100%;
    order: 1;
  }
  
  .content-main {
    order: 2;
    min-height: 400px;
  }
  
  .content-refresh {
    margin-bottom: 16px;
  }
  
  .content-list {
    padding: 16px;
    gap: 16px;
  }
  
  .content-item-header {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }
  
  .content-title {
    font-size: 16px;
  }
  
  .content-meta {
    margin-bottom: 12px;
  }
  
  .content-body {
    font-size: 14px;
    margin-bottom: 12px;
  }
  
  .no-rss-guide,
  .no-content-guide {
    padding: 32px 16px;
  }
  
  .guide-icon {
    width: 80px;
    height: 80px;
    margin-bottom: 16px;
  }
  
  .guide-icon .icon {
    font-size: 42px;
  }
  
  .guide-title {
    font-size: 18px;
  }
  
  .guide-text {
    font-size: 14px;
    margin-bottom: 20px;
  }
  
  .guide-btn {
    padding: 8px 24px;
    font-size: 14px;
  }
}
</style>
