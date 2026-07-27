<template>
  <div>
    <button class="btn">Click</button>
    <span :class="active ? 'widget' : 'other'">Widget</span>
  </div>
</template>

<script setup>
import { ref } from "vue";
const active = ref(true);
</script>
