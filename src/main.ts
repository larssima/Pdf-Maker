import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import App from './App.vue'
import Home from './views/Home.vue'
import BatchUpload from './views/BatchUpload.vue'

const routes = [
  { path: '/', component: Home },
  { path: '/batch', component: BatchUpload }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

createApp(App).use(router).mount('#app')