<script setup lang="ts">
import { ref } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const saved = ref(false);
</script>

<template>
  <main>
    <h1>Reading list {{ route.path }}</h1>
    <button type="button" @click="saved = true">{{ saved ? 'Saved' : 'Save' }}</button>
  </main>
</template>
