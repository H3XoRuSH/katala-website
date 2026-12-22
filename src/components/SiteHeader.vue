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
      <a class="brand" :href="privacy ? '../' : './'" aria-label="Katala home" :aria-current="privacy ? undefined : 'page'">
        <img :src="icon" width="42" height="42" alt="">
        <span>Katala</span>
      </a>
      <nav aria-label="Primary navigation">
        <a :href="privacy ? '../#how-it-works' : '#how-it-works'">Demo</a>
        <a :href="privacy ? '../#features' : '#features'">Features</a>
        <a :href="privacy ? '../#beta' : '#beta'">Beta</a>
        <a :href="privacy ? './' : 'privacy-policy/'" :aria-current="privacy ? 'page' : undefined">Privacy</a>
        <a :href="privacy ? '../#support' : '#support'">Support</a>
      </nav>
    </div>
  </header>
</template>
