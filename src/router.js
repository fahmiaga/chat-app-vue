import { createRouter, createWebHistory } from 'vue-router'
import Chatroom from './Chatroom.vue'

const routes = [
  {
    path: '/chat/:id',
    name: 'chatroom',
    component: Chatroom,
    props: true,
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

export default router
