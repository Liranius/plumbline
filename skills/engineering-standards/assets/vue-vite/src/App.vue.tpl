<script setup lang="ts">
import { ref } from 'vue';
import { next } from './count';
const count = ref(0);
</script>

<template>
  <main>
    <button type="button" @click="count = next(count)">Count {{ count }}</button>
  </main>
</template>

<style scoped>
button {
  min-height: 44px;
}
</style>
