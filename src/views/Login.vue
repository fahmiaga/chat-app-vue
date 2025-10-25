<template>
  <div class="min-h-screen flex items-center justify-center bg-gray-100 p-6">
    <div class="bg-white p-6 rounded-lg shadow-md w-full max-w-sm">
      <h2 class="text-xl font-bold mb-4">Login</h2>
      <form @submit.prevent="login" class="flex flex-col gap-3">
        <input v-model="email" placeholder="Email" type="email" class="border p-2 rounded" />
        <input v-model="password" placeholder="Password" type="password" class="border p-2 rounded" />
        <button type="submit" class="bg-green-500 text-white py-2 rounded hover:bg-green-600">Login</button>
      </form>
      <p class="mt-3 text-sm">
        Don't have an account? <router-link to="/register" class="text-blue-500">Register</router-link>
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import axios from "axios";

const router = useRouter();
const email = ref("");
const password = ref("");

const login = async () => {
  try {
    const res = await axios.post("http://localhost:3000/api/v1/login", {
      email: email.value,
      password: password.value
    }, { withCredentials: true });

    alert(`Welcome ${res.data.user.name}`);

    const chatrooms = await axios.get("http://localhost:3000/api/v1/chatrooms", { withCredentials: true });

    if (chatrooms.data.length > 0) {
      router.push("/chatrooms");
    } else {
      router.push("/users");
    }
  } catch (err) {
    alert(err.response?.data?.errors?.join(", ") || "Failed to login");
  }
};

</script>
