import { createApp } from 'vue'
import App from './App'
import router from './router'
import 'element-plus/dist/index.css'
import './styles/global.css'
import './styles/element-plus.css'

const app = createApp(App).use(router)
void router.isReady().then(() => app.mount('#app'))
