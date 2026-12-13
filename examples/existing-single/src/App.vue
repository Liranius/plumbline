<script setup lang="ts">
import { ref } from 'vue';

const saved = ref(false);
</script>

<template>
  <main>
    <h1>Reading list</h1>
    <button type="button" @click="saved = true">{{ saved ? 'Saved' : 'Save' }}</button>
  </main>
</template>
