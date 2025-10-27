<template>
  <div class="min-h-screen flex flex-col items-center justify-center bg-gray-100 p-6">
    <div class="bg-white shadow-md rounded-2xl w-full max-w-xl p-4">
      <p @click="goBack" class="text-blue-500 text-sm mb-2 cursor-pointer hover:underline hover:text-blue-700">
        ← Back to Chat List
      </p>
      <h2 class="text-2xl font-bold mb-4 text-center">
        💬 Chatroom #{{ chatroomId }}
      </h2>

      <div class="border rounded-lg h-96 overflow-y-auto p-3 bg-gray-50 mb-3 flex flex-col space-y-2" ref="messageList">
        <div v-for="msg in messages" :key="msg.id" :class="[
          'flex',
          msg.user_id === currentUser.id ? 'justify-end' : 'justify-start'
        ]">
          <div :class="[
            'max-w-xs md:max-w-sm lg:max-w-md p-3 rounded-2xl shadow-sm',
            msg.user_id === currentUser.id
              ? 'bg-green-100 text-gray-800 rounded-br-none'
              : 'bg-gray-200 text-gray-800 rounded-bl-none'
          ]">

            <div class="text-xs font-medium text-gray-500 mb-1" v-if="msg.user_id !== currentUser.id">
              {{ msg.user?.name || "Unknown" }}
            </div>

            <div class="text-sm leading-snug">
              {{ msg.content }}
            </div>
          </div>
        </div>
      </div>

      <div v-if="typingUsers.length > 0" class="text-gray-500 text-sm mt-1 italic mb-2">
        <template v-for="(user, index) in typingUsers" :key="user.id">
          {{ user.name }}<span v-if="index < typingUsers.length - 1">, </span>
        </template>
        <span> is typing...</span>
      </div>

      <form @submit.prevent="sendMessage" class="flex gap-2">
        <textarea v-model="newMessage" placeholder="Write message..."
          class="flex-1 border rounded-lg px-3 py-2 resize-none" rows="1" @input="handleTyping"
          @keydown.enter.exact.prevent="sendMessage" @keydown.shift.enter.stop></textarea>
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
import api from '@/utils/api.js';

const route = useRoute();
const chatroomId = ref(route.params.id);
const messages = ref([]);
const newMessage = ref("");
const messageList = ref(null);
const currentUser = ref(null);
const typingUsers = ref([]);
let typingTimeout = null;


let socket = null;
const router = useRouter();

const goBack = () => {
  router.push("/chatrooms");
};
const connectToChatroom = (id) => {
  if (socket) {
    socket.close();
  }

  // socket = new WebSocket("ws://localhost:3000/cable");
  socket = new WebSocket("wss://chat-app-production-5749.up.railway.app/cable");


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

    if (data.type === "confirm_subscription" || data.type === "ping") return;

    const msg = data.message;
    if (!msg) return;


    if (msg.action === "typing") {
      const { user_id, user_name } = msg;

      if (user_id === currentUser.value.id) return;

      if (!typingUsers.value.find(u => u.id === user_id)) {
        typingUsers.value.push({ id: user_id, name: user_name });
      }
      return;
    }

    if (msg.action === "stop_typing") {
      const { user_id } = msg;
      typingUsers.value = typingUsers.value.filter(u => u.id !== user_id);
      return;
    }


    if (msg.content) {
      const senderId = msg.user_id || msg.user?.id;
      if (Number(senderId) === Number(currentUser.value.id)) {
        messages.value.push({
          ...msg,
          user_id: currentUser.value.id,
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
    const res = await api.get(`/chatrooms/${id}/messages`);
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
    const res = await api.get("/current_user", { withCredentials: true });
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
    await api.post(`/chatrooms/${id}/messages`, payload);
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

const handleTyping = () => {
  console.log("✍️ typing event sent");
  if (!socket || socket.readyState !== WebSocket.OPEN) return;

  socket.send(
    JSON.stringify({
      command: "message",
      identifier: JSON.stringify({
        channel: "MessagesChannel",
        chatroom_id: parseInt(chatroomId.value),
      }),
      data: JSON.stringify({ action: "typing" }),
    })
  );

  clearTimeout(typingTimeout);
  typingTimeout = setTimeout(() => {
    socket.send(
      JSON.stringify({
        command: "message",
        identifier: JSON.stringify({
          channel: "MessagesChannel",
          chatroom_id: parseInt(chatroomId.value),
        }),
        data: JSON.stringify({ action: "stop_typing" }),
      })
    );
  }, 2000);
};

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
