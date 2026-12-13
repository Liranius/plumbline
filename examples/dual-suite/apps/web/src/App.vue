<script setup lang="ts">
import { ref } from 'vue';

const count = ref(0);
</script>

<template>
  <main>
    <h1>One button, two tests</h1>
    <p>Click the button or focus it and press Enter.</p>
    <button type="button" @click="count++">Count {{ count }}</button>
  </main>
</template>

<style scoped>
main {
  margin: 12vh auto;
  max-width: 34rem;
  padding: 1rem;
  font: 1rem/1.5 system-ui, sans-serif;
  color: #152943;
}
button {
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 0.4rem;
  background: #155a62;
  color: white;
  cursor: pointer;
  font: inherit;
}
button:focus-visible {
  outline: 3px solid #136bba;
  outline-offset: 4px;
}
</style>
