<template>
  <div>
    <button class="text-red-500 p-2">Click</button>
    <span :class="active ? 'widget' : 'other'">Widget</span>
  </div>
</template>

<script setup>
import { ref } from "vue";
const active = ref(true);
</script>
