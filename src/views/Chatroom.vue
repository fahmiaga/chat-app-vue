<template>
  <div class="min-h-screen flex flex-col items-center justify-center bg-gray-100 p-6">
    <div class="bg-white shadow-md rounded-2xl w-full max-w-md p-4">
      <p @click="goBack" class="text-blue-500 text-sm mb-2 cursor-pointer hover:underline hover:text-blue-700">
        ← Back to Chat List
      </p>
      <h2 class="text-2xl font-bold mb-4 text-center">
        💬 Chatroom #{{ chatroomId }}
      </h2>

      <div class="border rounded-lg h-80 overflow-y-auto p-3 bg-gray-50 mb-3" ref="messageList">
        <div v-for="msg in messages" :key="msg.id" class="mb-2">
          <strong>{{ msg.user?.name || "Unknown" }}:</strong>
          <span>{{ msg.content }}</span>
        </div>
      </div>

      <form @submit.prevent="sendMessage" class="flex gap-2">
        <input v-model="newMessage" type="text" placeholder="Tulis pesan..."
          class="flex-1 border rounded-lg px-3 py-2" />
        <button type="submit" class="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600">
          Send
        </button>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch, onBeforeUnmount, nextTick } from "vue";
import { useRoute, useRouter } from "vue-router";
import axios from "axios";

const route = useRoute();
const chatroomId = ref(route.params.id);
const messages = ref([]);
const newMessage = ref("");
const messageList = ref(null);
const currentUser = ref(null);

let socket = null;
const router = useRouter();

const goBack = () => {
  router.push("/chatrooms");
};
const connectToChatroom = (id) => {
  if (socket) {
    socket.close();
  }

  socket = new WebSocket("ws://localhost:3000/cable");

  socket.onopen = () => {
    console.log(`✅ Connected to ActionCable chatroom ${id}`);


    socket.send(
      JSON.stringify({
        command: "subscribe",
        identifier: JSON.stringify({
          channel: "MessagesChannel",
          chatroom_id: parseInt(id),
        }),
      })
    );
  };

  socket.onmessage = (event) => {
    const data = JSON.parse(event.data);

    if (data.type === "confirm_subscription") {
      return;
    }

    if (data.type === "ping") return;

    if (data.message) {
      const msg = data.message;

      if (msg.user.id === currentUser.value.id) {
        messages.value.push({
          ...msg,
          user: { name: "You" },
        });
      } else {
        messages.value.push(msg);
      }

      scrollToBottom();
    }
  };


  socket.onclose = () => {
    console.warn("⚠️ Socket closed, reconnecting in 2s...");
    setTimeout(() => connectToChatroom(id), 2000);
  };

  fetchMessages(id);
};

const fetchMessages = async (id) => {
  try {
    const res = await axios.get(`http://localhost:3000/api/v1/chatrooms/${id}/messages`);
    messages.value = res.data.map(msg => {
      if (msg.user.id === currentUser.value.id) {
        return { ...msg, user: { name: "You" } };
      }
      return msg;
    });
    scrollToBottom();
  } catch (err) {
    console.error("Failed to fetch messages:", err);
  }
};

const fetchCurrentUser = async () => {
  try {
    const res = await axios.get("http://localhost:3000/api/v1/current_user", { withCredentials: true });
    currentUser.value = res.data;
  } catch (err) {
    console.error("Failed to get current user:", err);
  }
};

const sendMessage = async () => {
  if (!newMessage.value.trim()) return;
  console.log(currentUser.value)
  const payload = {
    message: {
      chatroom_id: parseInt(chatroomId.value),
      user_id: currentUser.value.id,
      content: newMessage.value,
    },
  };

  try {

    scrollToBottom();
    newMessage.value = "";
    const id = Number(chatroomId.value.id ?? chatroomId.value);
    await axios.post(`http://localhost:3000/api/v1/chatrooms/${id}/messages`, payload);
  } catch (err) {
    console.error("Failed to send message:", err);
  }
};

const scrollToBottom = async () => {
  await nextTick();
  if (messageList.value) {
    messageList.value.scrollTop = messageList.value.scrollHeight;
  }
};

onMounted(async () => {
  await fetchCurrentUser();
  connectToChatroom(chatroomId.value);
});


watch(
  () => route.params.id,
  (newId) => {
    chatroomId.value = newId;
    connectToChatroom(newId);
  }
);

onBeforeUnmount(() => {
  if (socket) socket.close();
});
</script>
