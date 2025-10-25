<template>
  <div class="min-h-screen flex flex-col items-center justify-center bg-gray-100 p-6">
    <div class="bg-white shadow-md rounded-2xl w-full max-w-md p-4">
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
import { useRoute } from "vue-router";
import axios from "axios";

const route = useRoute();
const chatroomId = ref(route.params.id);
const messages = ref([]);
const newMessage = ref("");
const messageList = ref(null);

let socket = null;

const connectToChatroom = (id) => {
  if (socket) {
    socket.close();
  }

  socket = new WebSocket("ws://localhost:3000/cable");

  socket.onopen = () => {
    console.log(`✅ Connected to ActionCable chatroom ${id}`);

    // Subscribe ke MessagesChannel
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
    console.log("📩 Incoming from cable:", data);

    if (data.type === "confirm_subscription") {
      console.log("✅ Subscription confirmed for chatroom", id);
      return;
    }

    if (data.type === "ping") return;

    if (data.message) {
      messages.value.push({
        id: Date.now(),
        user: { name: "You" },
        content: newMessage.value,
      });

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
    messages.value = res.data;
    scrollToBottom();
  } catch (err) {
    console.error("Failed to fetch messages:", err);
  }
};

const sendMessage = async () => {
  if (!newMessage.value.trim()) return;

  const payload = {
    message: {
      chatroom_id: parseInt(chatroomId.value),
      user_id: 1, // TODO: nanti ambil dari auth
      content: newMessage.value,
    },
  };

  try {
    // Optimistically render pesan langsung
    messages.value.push({
      id: Date.now(),
      user: { name: "You" },
      content: newMessage.value,
    });

    scrollToBottom();
    newMessage.value = "";

    await axios.post(`http://localhost:3000/api/v1/chatrooms/${chatroomId}/messages`, payload);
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

onMounted(() => connectToChatroom(chatroomId.value));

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
