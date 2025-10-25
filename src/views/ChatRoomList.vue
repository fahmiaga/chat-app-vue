<template>
  <div class="min-h-screen bg-gray-100 p-6">
    <div class="max-w-2xl mx-auto bg-white rounded-2xl shadow-md p-4">
      <div class="w-full flex justify-between items-center mb-4">
        <h2 class="text-2xl font-bold mb-4">💬 Chatrooms</h2>
        <button @click="router.push('users')" class="bg-blue-500 text-white px-3 py-2 rounded-lg hover:bg-blue-600">
          User Lists
        </button>
      </div>

      <div class="flex justify-between items-center mb-4">
        <h3 class="text-lg font-semibold">Your Chats</h3>
        <button @click="showCreateModal = true" class="bg-blue-500 text-white px-3 py-2 rounded-lg hover:bg-blue-600">
          + New Group Chat
        </button>
      </div>

      <ul class="divide-y">
        <li v-for="room in chatrooms" :key="room.id"
          class="py-3 cursor-pointer hover:bg-gray-50 flex justify-between items-center" @click="goToChat(room.id)">
          <div class="flex items-center gap-2">
            <UserAvatar :name="displayRoomName(room)" />
            <span class="font-medium">{{ displayRoomName(room) }}</span>
            <span class="text-sm text-gray-500 ml-2">
              ({{ room.chat_type }})
            </span>
          </div>
        </li>
      </ul>
    </div>

    <!-- Create Group Modal -->
    <div v-if="showCreateModal" class="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
      <div class="bg-white rounded-lg shadow-lg p-6 w-full max-w-md">
        <h3 class="text-xl font-bold mb-4">Create Group Chat</h3>

        <form @submit.prevent="createGroup">
          <input v-model="groupName" type="text" placeholder="Group name" class="w-full border rounded p-2 mb-3"
            required />

          <div class="mb-3 max-h-60 overflow-y-auto">
            <h4 class="font-semibold mb-2">Select members:</h4>
            <div v-for="user in users" :key="user.id" class="flex items-center mb-1">
              <input type="checkbox" :value="user.id" v-model="selectedUserIds" class="mr-2" />
              <label>{{ user.name }}</label>
            </div>
          </div>

          <div class="flex justify-end gap-2">
            <button type="button" @click="showCreateModal = false"
              class="px-4 py-2 rounded bg-gray-300 hover:bg-gray-400">
              Cancel
            </button>
            <button type="submit" class="px-4 py-2 rounded bg-blue-500 text-white hover:bg-blue-600">
              Create
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { useRouter } from "vue-router";
import axios from "axios";
import UserAvatar from "@/components/UserAvatar.vue";

const router = useRouter();
const chatrooms = ref([]);
const users = ref([]);
const currentUser = ref(null);
const showCreateModal = ref(false);
const groupName = ref("");
const selectedUserIds = ref([]);

const fetchCurrentUser = async () => {
  const res = await axios.get("http://localhost:3000/api/v1/current_user", {
    withCredentials: true,
  });
  currentUser.value = res.data;
};

const fetchChatrooms = async () => {
  const res = await axios.get("http://localhost:3000/api/v1/chatrooms", {
    withCredentials: true,
  });
  chatrooms.value = res.data;
};

const fetchUsers = async () => {
  const res = await axios.get("http://localhost:3000/api/v1/users", {
    withCredentials: true,
  });
  users.value = res.data;
};

const createGroup = async () => {
  if (!groupName.value.trim() || selectedUserIds.value.length < 1) {
    alert("Please enter a name and select at least one user.");
    return;
  }

  const payload = {
    chatroom: {
      name: groupName.value,
      chat_type: "group_chat",
    },
    user_ids: selectedUserIds.value,
  };

  try {
    const res = await axios.post(
      "http://localhost:3000/api/v1/chatrooms",
      payload,
      { withCredentials: true }
    );
    chatrooms.value.push(res.data);
    showCreateModal.value = false;
    groupName.value = "";
    selectedUserIds.value = [];
  } catch (err) {
    console.error(err);
    alert("Failed to create group");
  }
};

const goToChat = (id) => {
  router.push(`/chat/${id}`);
};

// 🧠 Display Name Logic
const displayRoomName = (room) => {
  if (room.chat_type === "group_chat") {
    return room.name || "Unnamed Group";
  }

  if (room.chat_type === "personal" && currentUser.value) {
    const otherUser = room.users.find(
      (u) => u.id !== currentUser.value.id
    );
    return otherUser ? otherUser.name : "Unknown User";
  }

  return room.name || "Unknown";
};

let socket = null;

const connectToChatrooms = () => {

  socket = new WebSocket("ws://localhost:3000/cable");

  socket.onopen = () => {
    socket.send(JSON.stringify({
      command: "subscribe",
      identifier: JSON.stringify({
        channel: "ChatroomsChannel",
        user_id: currentUser.value.id
      })
    }));
  };

  socket.onmessage = (event) => {
    const data = JSON.parse(event.data);

    if (data.type === "confirm_subscription") {
      console.log("✅ Subscribed successfully to ChatroomsChannel");
    }

    if (data.message?.action === "new_chatroom") {
      chatrooms.value.push(data.message.chatroom);
    }
  };
};


onMounted(async () => {
  await fetchCurrentUser();
  if (currentUser.value?.id) {
    connectToChatrooms();
  }
  await fetchChatrooms();
  await fetchUsers();
});

</script>
