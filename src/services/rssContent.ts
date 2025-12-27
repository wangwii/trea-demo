// 定义RSS项接口
export interface RssItem {
  url: string
  title: string
}

// 定义RSS内容项接口
export interface RssContentItem {
  id: string
  title: string
  content: string
  link: string
  pubDate: string
  source: string // 来源订阅源标题
  sourceUrl: string // 来源订阅源URL
}

/**
 * 从单个RSS源获取内容（浏览器兼容版）
 * @param rssItem RSS源信息
 * @returns RSS内容项数组
 */
// 使用简单的XML解析，不依赖DOMParser的严格检查
export const fetchRssContent = async (rssItem: RssItem): Promise<RssContentItem[]> => {
  try {
    // 直接使用fetch，不通过代理（避免代理配置问题）
    console.log(`正在获取${rssItem.url}...`)

    // 使用CORS代理服务
    const corsProxy = 'https://cors-anywhere.herokuapp.com/'
    const fetchUrl = `${corsProxy}${rssItem.url}`

    const response = await fetch(fetchUrl, {
      headers: {
        'Accept': 'application/rss+xml, application/atom+xml, text/xml'
      }
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    // 获取XML文本
    const xmlText = await response.text()

    console.log(`获取到${rssItem.url}的内容，类型：${response.headers.get('content-type')}`)

    // 简单的标签提取函数
    const extractTagContent = (text: string, tag: string): string[] => {
      const regex = new RegExp(`<${tag}[^>]*>([\s\S]*?)<\/${tag}>`, 'gi')
      const matches: string[] = []
      let match

      while ((match = regex.exec(text)) !== null) {
        matches.push(match[1] || '')
      }

      return matches
    }

    // 提取所有item或entry元素
    const itemTags = ['item', 'entry']
    let allItems: string[] = []

    for (const tag of itemTags) {
      const items = extractTagContent(xmlText, tag)
      allItems = allItems.concat(items)
    }

    console.log(`找到${allItems.length}个内容项`)

    if (allItems.length === 0) {
      return []
    }

    return allItems.map((itemXml, index) => {
      // 提取标题
      const titles = extractTagContent(itemXml, 'title')
      const title = titles[0]?.replace(/<[^>]*>/g, '') || '无标题' // 去除HTML标签

      // 提取内容
      const contentTags = ['content:encoded', 'content', 'description']
      let content = ''

      for (const tag of contentTags) {
        const contents = extractTagContent(itemXml, tag)
        if (contents.length > 0 && contents[0] !== undefined) {
          content = contents[0]
          break
        }
      }

      // 提取链接
      let link = ''
      const links = extractTagContent(itemXml, 'link')
      if (links.length > 0 && links[0] !== undefined) {
        const linkText = links[0]
        // 处理Atom格式的link（可能是href属性）
        const linkMatch = linkText.match(/href="([^"]+)"/) || linkText.match(/href='([^']+)'/)
        if (linkMatch && linkMatch[1] !== undefined) {
          link = linkMatch[1]
        } else {
          link = linkText.replace(/<[^>]*>/g, '') // 去除HTML标签
        }
      }

      // 提取发布时间
      const dateTags = ['pubDate', 'updated', 'published', 'dc:date']
      let pubDate = new Date().toISOString()

      for (const tag of dateTags) {
        const dates = extractTagContent(itemXml, tag)
        if (dates.length > 0 && dates[0] !== undefined) {
          pubDate = dates[0].replace(/<[^>]*>/g, '') // 去除HTML标签
          break
        }
      }

      return {
        id: `${rssItem.url}-${index}-${Date.now()}`,
        title,
        content,
        link,
        pubDate,
        source: rssItem.title,
        sourceUrl: rssItem.url
      }
    })
  } catch (error) {
    console.error(`获取RSS源内容失败: ${rssItem.url}`, error)
    return []
  }
}

/**
 * 从多个RSS源获取内容
 * @param rssItems RSS源列表
 * @returns 所有RSS内容项数组，按发布时间排序
 */
export const fetchAllRssContent = async (rssItems: RssItem[]): Promise<RssContentItem[]> => {
  if (rssItems.length === 0) {
    return []
  }

  // 并行获取所有RSS源内容
  const contentPromises = rssItems.map(item => fetchRssContent(item))
  const results = await Promise.all(contentPromises)

  // 合并所有结果
  let allContent: RssContentItem[] = []
  results.forEach(items => {
    allContent = allContent.concat(items)
  })

  // 按发布时间排序（最新的在前）
  allContent.sort((a, b) => {
    const dateA = new Date(a.pubDate).getTime()
    const dateB = new Date(b.pubDate).getTime()
    return dateB - dateA
  })

  return allContent
}