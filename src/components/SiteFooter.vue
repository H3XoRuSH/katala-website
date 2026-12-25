<script setup>
import ByGabLink from './ByGabLink.vue'
import { BETA_FEEDBACK_FORM_URL } from '../links.js'

defineProps({
  privacy: { type: Boolean, default: false },
})
</script>

<template>
  <footer class="site-footer">
    <div class="shell footer-inner">
      <ByGabLink />
      <p>© 2026 Katala. Made by Gab Samonte.</p>
      <nav aria-label="Footer navigation">
        <a :href="privacy ? './' : 'privacy-policy/'" :aria-current="privacy ? 'page' : undefined">Privacy policy</a>
        <a :href="BETA_FEEDBACK_FORM_URL" target="_blank" rel="noopener noreferrer">Beta feedback</a>
        <a href="mailto:info-katala@bygab.dev">Contact</a>
      </nav>
    </div>
  </footer>
</template>
