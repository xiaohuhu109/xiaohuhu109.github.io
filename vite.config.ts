import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import studioUpload from './scripts/studio-upload-plugin.ts'

// https://vite.dev/config/
export default defineConfig({
  // studioUpload 只挂 dev server 的中间件（工作台上传图片→自动抠底→入图集），
  // 生产构建里既没有接口也没有入口。
  plugins: [react(), studioUpload()],
  // 监听所有网卡，方便手机等同一局域网设备用 IP:端口 访问
  server: { host: true, port: 5178 },
  preview: { host: true, port: 4178 },
})
