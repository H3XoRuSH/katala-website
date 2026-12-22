<script setup>
import icon from '../../assets/katala-icon.png'

defineProps({
  privacy: { type: Boolean, default: false },
})
</script>

<template>
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header">
    <div class="shell header-inner">
      <a class="brand" href="index.html" aria-label="Katala home" :aria-current="privacy ? undefined : 'page'">
        <img :src="icon" width="42" height="42" alt="">
        <span>Katala</span>
      </a>
      <nav aria-label="Primary navigation">
        <a :href="privacy ? 'index.html#features' : '#features'">Features</a>
        <a href="privacy-policy.html" :aria-current="privacy ? 'page' : undefined">Privacy</a>
        <a :href="privacy ? 'index.html#support' : '#support'">Support</a>
      </nav>
    </div>
  </header>
</template>
