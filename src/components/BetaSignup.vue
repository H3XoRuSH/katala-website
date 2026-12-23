<script setup>
import { computed, nextTick, ref } from 'vue'
import { requestBetaSignup } from '../demoService.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const localPreview = import.meta.env.DEV

const email = ref('')
const touched = ref(false)
const loading = ref(false)
const submitted = ref(false)
const alreadyRegistered = ref(false)
const submittedEmail = ref('')
const error = ref('')
const announcement = ref('')

const emailInput = ref(null)
const verification = ref(null)
const successHeading = ref(null)

const describedBy = computed(() => (
  error.value ? 'beta-hint beta-error beta-privacy-note' : 'beta-hint beta-privacy-note'
))

function validateEmail(value) {
  const trimmed = value.trim()
  if (!trimmed) {
    return 'Enter your Google Play email address, for example you@gmail.com.'
  }
  if (trimmed.length > 254 || !EMAIL_RE.test(trimmed)) {
    return 'Enter a valid email address in the format you@gmail.com.'
  }
  return ''
}

function handleInput() {
  if (error.value) {
    error.value = ''
  }
}

function handleBlur() {
  if (!email.value.trim()) return
  touched.value = true
  error.value = validateEmail(email.value)
}

async function submit() {
  if (loading.value) return
  touched.value = true
  const validationError = validateEmail(email.value)
  if (validationError) {
    error.value = validationError
    await nextTick()
    emailInput.value?.focus()
    return
  }

  error.value = ''
  announcement.value = ''
  loading.value = true
  const normalized = email.value.trim().toLowerCase()

  try {
    const response = localPreview
      ? { ok: true, alreadyRegistered: false }
      : await requestBetaSignup(normalized, verification.value)

    submittedEmail.value = normalized
    alreadyRegistered.value = Boolean(response?.alreadyRegistered)
    submitted.value = true
    email.value = ''
    touched.value = false
    announcement.value = alreadyRegistered.value
      ? `${normalized} is already registered for the Katala Android beta.`
      : `${normalized} is registered for the Katala Android beta.`
    await nextTick()
    successHeading.value?.focus({ preventScroll: true })
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Unable to register right now. Please try again.'
    await nextTick()
    emailInput.value?.focus()
  } finally {
    loading.value = false
  }
}

async function resetForm() {
  submitted.value = false
  alreadyRegistered.value = false
  submittedEmail.value = ''
  error.value = ''
  announcement.value = ''
  await nextTick()
  emailInput.value?.focus()
}
</script>

<template>
  <div class="beta-card">
    <div class="beta-announcement" role="status" aria-live="polite">{{ announcement }}</div>

    <div v-if="submitted" class="beta-success">
      <div class="beta-success-badge" aria-hidden="true">
        <svg viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="3.2,8.4 6.5,11.7 13,4.8" />
        </svg>
      </div>
      <h3 ref="successHeading" tabindex="-1">
        {{ alreadyRegistered ? "You're already on the list." : "You're on the beta list." }}
      </h3>
      <p>
        We saved <strong>{{ submittedEmail }}</strong> and will send your Google Play Closed Test invite link when our 2027 closed beta opens.
      </p>
      <button type="button" class="demo-text-button beta-reset" @click="resetForm">
        Register another email
      </button>
    </div>

    <form v-else class="beta-form" aria-labelledby="beta-title" method="post" novalidate @submit.prevent="submit">
      <div class="beta-field">
        <label for="beta-email" class="beta-label">
          Google Play email <span aria-hidden="true">*</span>
        </label>
        <p id="beta-hint" class="beta-hint">
          Use the Gmail account signed in to Google Play on your Android phone.
        </p>
        <input
          id="beta-email"
          ref="emailInput"
          v-model="email"
          class="beta-input"
          name="email"
          type="email"
          inputmode="email"
          autocomplete="email"
          autocorrect="off"
          autocapitalize="none"
          spellcheck="false"
          enterkeyhint="send"
          maxlength="254"
          required
          placeholder="you@gmail.com"
          :disabled="loading"
          :aria-invalid="error ? 'true' : 'false'"
          :aria-describedby="describedBy"
          @input="handleInput"
          @blur="handleBlur"
        >
        <p v-if="error" id="beta-error" class="beta-error" role="alert">
          <span class="beta-error-icon" role="img" aria-label="Error">!</span>
          <span>{{ error }}</span>
        </p>
      </div>

      <div v-if="!localPreview" ref="verification" class="beta-verification"></div>

      <button type="submit" class="button beta-submit" :disabled="loading">
        {{ loading ? 'Joining…' : 'Join Android beta' }}
      </button>

      <p id="beta-privacy-note" class="beta-privacy-note">
        Used only to send your Android closed-test invite. Katala itself requires no account.
      </p>
    </form>
  </div>
</template>
