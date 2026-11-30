import './utils/web-api-bridge.js'
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router/index.js'
import './styles/index.css'
import './styles/pages.css'

const app = createApp(App)

app.config.errorHandler = (err, instance, info) => {
  const msg = String(err?.message || '')
  if (
    msg.includes('ResizeObserver loop completed with undelivered notifications') ||
    msg.includes('ResizeObserver loop limit exceeded')
  ) {
    return
  }
  console.error('=== Vue 全局错误 ===')
  console.error('错误信息:', err)
  console.error('错误详情:', info)
  console.error('组件实例:', instance)
  console.error('组件名:', instance?.$options?.name || instance?.$options?.__name || '(unknown)')
  console.error('错误堆栈:', err?.stack)
  console.error('==============')
}

app.use(createPinia())
app.use(router)

app.mount('#app')
