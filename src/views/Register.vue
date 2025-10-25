<template>
  <div class="min-h-screen flex items-center justify-center bg-gray-100 p-6">
    <div class="bg-white p-6 rounded-lg shadow-md w-full max-w-sm">
      <h2 class="text-xl font-bold mb-4">Register</h2>
      <form @submit.prevent="register" class="flex flex-col gap-3">
        <input v-model="name" placeholder="Name" class="border p-2 rounded" />
        <input v-model="email" placeholder="Email" type="email" class="border p-2 rounded" />
        <input v-model="password" placeholder="Password" type="password" class="border p-2 rounded" />
        <button type="submit" class="bg-blue-500 text-white py-2 rounded hover:bg-blue-600">Register</button>
      </form>
      <p class="mt-3 text-sm">
        Already have an account? <router-link to="/login" class="text-blue-500">Login</router-link>
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import axios from "axios";

const router = useRouter();

const name = ref("");
const email = ref("");
const password = ref("");

const register = async () => {
  try {
    const res = await axios.post("http://localhost:3000/api/v1/register", {
      user: { name: name.value, email: email.value, password: password.value }
    });
    alert("Registered! You can now login.");
    router.push("/login");
  } catch (err) {
    alert(err.response?.data?.errors?.join(", ") || "Failed to register");
  }
};
</script>
