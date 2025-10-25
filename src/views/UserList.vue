<template>
  <div class="p-6">
    <h2 class="text-xl font-bold mb-4">Pilih user untuk chat</h2>
    <ul>
      <li v-for="user in users" :key="user.id" class="mb-2">
        <button @click="createChat(user.id)" class="bg-gray-200 px-3 py-2 rounded w-full text-left hover:bg-gray-300">
          {{ user.name }} ({{ user.email }})
        </button>
      </li>
    </ul>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { useRouter } from "vue-router";
import axios from "axios";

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
