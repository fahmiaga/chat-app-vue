<template>
  <div class="min-h-screen flex flex-col items-center justify-center bg-gray-100 p-6">
    <div class="bg-white shadow-md rounded-lg p-6 w-full max-w-md">
      <h2 class="text-xl font-bold mb-4 text-center">Create Group Chat</h2>

      <form @submit.prevent="createGroupChat" class="flex flex-col gap-3">
        <input v-model="chatName" placeholder="Group name" type="text" class="border p-2 rounded" />

        <label class="font-semibold">Select Users:</label>
        <div class="flex flex-col gap-2 max-h-40 overflow-y-auto border p-2 rounded">
          <div v-for="user in users" :key="user.id">
            <input type="checkbox" :value="user.id" v-model="selectedUserIds" />
            {{ user.name }}
          </div>
        </div>

        <button type="submit" class="bg-green-500 text-white py-2 rounded hover:bg-green-600 mt-3">
          Create Group Chat
        </button>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { useRouter } from "vue-router";
import axios from "axios";

const router = useRouter();
const chatName = ref("");
const users = ref([]);
const selectedUserIds = ref([]);

const fetchUsers = async () => {
  try {
    const res = await axios.get("http://localhost:3000/api/v1/users", { withCredentials: true });
    users.value = res.data.filter(u => !u.is_current_user); // exclude current user
  } catch (err) {
    console.error("Failed to fetch users:", err);
  }
};

const createGroupChat = async () => {
  if (!chatName.value.trim() || selectedUserIds.value.length === 0) {
    alert("Please enter a group name and select at least one user.");
    return;
  }

  try {
    const payload = {
      chatroom: { name: chatName.value, chat_type: "group_chat" },
      user_ids: selectedUserIds.value,
    };

    const res = await axios.post("http://localhost:3000/api/v1/chatrooms", payload, { withCredentials: true });

    alert(`Group chat "${res.data.name}" created!`);
    router.push(`/chat/${res.data.id}`);
  } catch (err) {
    console.error("Failed to create group chat:", err);
  }
};

onMounted(fetchUsers);
</script>
