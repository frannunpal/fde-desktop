<script setup lang="ts">
import { ref } from 'vue';
import './App.css';

const count = ref(0);
const fran = window.__FRAN_API__;

function increment() {
  count.value++;
}

function decrement() {
  count.value--;
}

function sendNotification() {
  fran?.showNotification({
    title: 'Example App',
    message: `Count is now ${count.value}`,
    type: 'info',
  });
}

function closeWindow() {
  fran?.closeWindow();
}
</script>

<template>
  <div class="app">
    <header class="app-header">
      <h1>Example App</h1>
      <p class="app-description">A Vue 3 app demonstrating fran-desktop integration</p>
    </header>

    <main class="app-main">
      <div class="counter">
        <h2>Counter</h2>
        <div class="counter-value" data-testid="count">
          {{ count }}
        </div>
        <div class="counter-buttons">
          <button @click="decrement" data-testid="decrement-btn">−</button>
          <button @click="increment" data-testid="increment-btn">+</button>
        </div>
      </div>

      <div class="actions">
        <button @click="sendNotification" class="btn-secondary">Send Notification</button>
        <button @click="closeWindow" class="btn-danger">Close Window</button>
      </div>
    </main>
  </div>
</template>
