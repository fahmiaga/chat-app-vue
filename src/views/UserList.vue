<template>
  <div class="min-h-screen bg-gray-100 p-6">
    <div class="max-w-2xl mx-auto bg-white rounded-2xl shadow-md p-4">
      <h2 class="text-xl font-bold mb-4">Select user to begin chat</h2>
      <ul class="divide-y">
        <li v-for="user in users" :key="user.id"
          class="py-3 cursor-pointer hover:bg-gray-50 flex justify-between items-center" @click="createChat(user.id)">
          <div class="flex items-center gap-2">
            <UserAvatar :name="user.name" />
            <span class="font-medium">{{ user.name }}</span>
            <span class="text-sm text-gray-500 ml-2">
              ({{ user.email }})
            </span>
          </div>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { useRouter } from "vue-router";
import axios from "axios";
import UserAvatar from "@/components/UserAvatar.vue";

const router = useRouter();
const users = ref([]);

onMounted(async () => {
  const res = await axios.get("http://localhost:3000/api/v1/users");
  users.value = res.data;
});

const createChat = async (userId) => {
  const res = await axios.post("http://localhost:3000/api/v1/chatrooms/personal", { user_id: userId });
  router.push(`/chat/${res.data.id}`);
};
</script>
