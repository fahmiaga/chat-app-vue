<template>
  <div class="w-9 h-9 rounded-full flex items-center justify-center font-semibold text-white"
    :style="{ backgroundColor: backgroundColor }">
    {{ initials }}
  </div>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
  name: {
    type: String,
    required: true,
  },
});

const initials = computed(() => {
  const words = props.name.trim().split(" ");
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
});


const backgroundColor = computed(() => {
  const colors = [
    "#EF4444",
    "#F97316",
    "#EAB308",
    "#22C55E",
    "#3B82F6",
    "#8B5CF6",
    "#EC4899",
  ];
  const index = props.name.charCodeAt(0) % colors.length;
  return colors[index];
});
</script>
