import { createRouter, createWebHistory } from "vue-router";
import Register from "../src/views/Register.vue";
import Login from "../src/views/Login.vue";
import Chatroom from "../src/views/Chatroom.vue";

const routes = [
  { path: "/register", component: Register },
  { path: "/login", component: Login },
  { path: "/chat/:id", component: Chatroom },
  { path: "/", redirect: "/login" }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

export default router;
