import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  server: {
    proxy: {
      // 添加RSS代理，解决跨域问题
      '/api/rss': {
        target: 'https://www.infoq.cn',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/rss/, ''),
        configure: (proxy, options) => {
          // 处理不同域名的RSS请求
          proxy.on('proxyReq', (proxyReq, req) => {
            const url = req.url || '';
            const match = url.match(/\?url=(.*)/);
            if (match && match[1]) {
              const rssUrl = decodeURIComponent(match[1]);
              const parsedUrl = new URL(rssUrl);
              // 修改目标URL
              proxyReq.setHeader('Host', parsedUrl.host);
              options.target = `${parsedUrl.protocol}//${parsedUrl.host}`;
              proxyReq.path = parsedUrl.pathname + parsedUrl.search;
            }
          });
        }
      }
    }
  }
})
