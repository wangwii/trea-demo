<template>
  <div class="rss-manage-container">
    <div class="rss-manage-card">
      <h2 class="rss-manage-title">RSS订阅管理</h2>
      
      <el-form ref="rssForm" :model="rssForm" label-width="80px">
        <!-- 添加RSS源 -->
        <el-form-item label="添加RSS源">
          <div class="rss-input-group">
            <el-input 
              v-model="newRssUrl" 
              placeholder="请输入RSS源地址" 
              style="flex: 1; margin-right: 12px;"
              @keyup.enter="addRssUrl"
            ></el-input>
            <el-button 
              type="primary" 
              @click="addRssUrl" 
              :disabled="!newRssUrl.trim()"
            >
              添加
            </el-button>
          </div>
        </el-form-item>
        
        <!-- RSS源列表 -->
        <el-form-item label="订阅列表">
          <div class="rss-list" v-if="rssItems.length > 0">
            <el-card 
              v-for="(item, index) in rssItems" 
              :key="index"
              shadow="hover"
              class="rss-item"
            >
              <div class="rss-item-content">
                <div class="rss-item-main">
                  <el-input 
                    v-model="item.title" 
                    placeholder="请输入标题" 
                    class="rss-title-input"
                    size="small"
                  ></el-input>
                  <div class="rss-url">{{ item.url }}</div>
                </div>
                <div class="rss-item-actions">
                  <el-button 
                    type="danger" 
                    text 
                    @click="removeRssUrl(index)"
                    size="small"
                  >
                    删除
                  </el-button>
                </div>
              </div>
            </el-card>
          </div>
          <div v-else class="no-rss">
            <p>暂无RSS订阅源，点击上方按钮添加</p>
          </div>
        </el-form-item>
        
        <!-- 操作按钮 -->
        <el-form-item>
          <div class="form-actions">
            <el-button type="primary" @click="saveRssUrls">保存</el-button>
            <el-button @click="goBack">返回</el-button>
          </div>
        </el-form-item>
      </el-form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'

// 定义RSS项接口
interface RssItem {
  url: string
  title: string
}

const router = useRouter()
const newRssUrl = ref('')
const rssItems = ref<RssItem[]>([])

const rssForm = {
  rssItems: rssItems.value
}

// 从URL中提取域名作为标题
const extractTitleFromUrl = (url: string): string => {
  try {
    const urlObj = new URL(url)
    // 提取域名，去掉www.前缀
    let domain = urlObj.hostname
    if (domain.startsWith('www.')) {
      domain = domain.slice(4)
    }
    return domain
  } catch (error) {
    // 解析失败时返回完整URL
    return url
  }
}

// 从localStorage加载RSS源
const loadRssUrls = () => {
  const savedRssData = localStorage.getItem('rssItems')
  if (savedRssData) {
    // 如果存储的是数组字符串，兼容旧数据格式
    try {
      const data = JSON.parse(savedRssData)
      if (Array.isArray(data)) {
        // 兼容旧格式：如果是字符串数组，转换为新格式
        if (data.length > 0 && typeof data[0] === 'string') {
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
    // 兼容旧数据：尝试从旧的rssUrls键加载
    const savedRssUrls = localStorage.getItem('rssUrls')
    if (savedRssUrls) {
      try {
        const urls = JSON.parse(savedRssUrls) as string[]
        rssItems.value = urls.map(url => ({
          url,
          title: extractTitleFromUrl(url)
        }))
        // 迁移到新的数据格式
        saveRssUrls()
      } catch (error) {
        console.error('迁移旧RSS数据失败:', error)
      }
    }
  }
}

// 保存RSS源到localStorage
const saveRssUrls = () => {
  localStorage.setItem('rssItems', JSON.stringify(rssItems.value))
  // 清理旧的数据格式
  localStorage.removeItem('rssUrls')
  router.push('/')
}

// 添加RSS源
const addRssUrl = () => {
  const url = newRssUrl.value.trim()
  if (url && !rssItems.value.some(item => item.url === url)) {
    rssItems.value.push({
      url,
      title: extractTitleFromUrl(url)
    })
    newRssUrl.value = ''
  }
}

// 删除RSS源
const removeRssUrl = (index: number) => {
  rssItems.value.splice(index, 1)
}

// 返回首页
const goBack = () => {
  router.push('/')
}

onMounted(() => {
  // 加载已保存的RSS源
  loadRssUrls()
})
</script>

<style scoped>
.rss-manage-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background-color: #f5f7fa;
  padding: 24px;
}

.rss-manage-card {
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  padding: 32px;
  width: 100%;
  max-width: 600px;
}

.rss-manage-title {
  font-size: 24px;
  color: #333;
  margin-bottom: 24px;
  text-align: center;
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
  transition: all 0.2s;
}

.rss-item:hover {
  transform: translateY(-1px);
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
  text-align: center;
  padding: 24px 0;
  color: #909399;
}

.form-actions {
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-top: 24px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .rss-manage-container {
    padding: 16px;
  }
  
  .rss-manage-card {
    padding: 24px;
  }
  
  .rss-manage-title {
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