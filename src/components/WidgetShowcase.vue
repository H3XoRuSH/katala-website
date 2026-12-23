<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import logo from '../../assets/katala-icon.png'

const props = defineProps({
  active: {
    type: Boolean,
    default: false,
  },
})

const reminders = ref([
  { id: 'mom', title: 'Tawagan si Mom', time: 'Today · 5:00 PM', done: false },
  { id: 'groceries', title: 'Pick up groceries', time: 'Today · 7:00 PM', done: false },
  { id: 'kuryente', title: 'Bayad ng kuryente', time: 'Dec 30 · 9:00 AM', done: false },
])

const voiceOpen = ref(false)
const userControlled = ref(false)
let cycleTimer = 0
let voiceTimer = 0
let cycleStep = 0

const activeCount = computed(() => reminders.value.filter((item) => !item.done).length)
const activeLabel = computed(() =>
  activeCount.value === 1 ? '1 active reminder' : `${activeCount.value} active reminders`
)
const nextReminder = computed(
  () =>
    reminders.value.find((item) => !item.done) ?? {
      id: 'all-done',
      title: 'All caught up',
      time: 'Tap mic to add one',
    }
)

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function stopCycle() {
  window.clearTimeout(cycleTimer)
  cycleTimer = 0
}

function scheduleNextStep(delayMs) {
  stopCycle()
  if (!props.active || userControlled.value || prefersReducedMotion()) return
  cycleTimer = window.setTimeout(() => {
    if (!props.active || userControlled.value || prefersReducedMotion()) return
    cycleStep = (cycleStep + 1) % 3
    if (cycleStep === 1) {
      reminders.value[0].done = true
      voiceOpen.value = false
      scheduleNextStep(2600)
    } else if (cycleStep === 2) {
      voiceOpen.value = true
      scheduleNextStep(2400)
    } else {
      voiceOpen.value = false
      reminders.value[0].done = false
      scheduleNextStep(2400)
    }
  }, delayMs)
}

function toggleReminder(id) {
  userControlled.value = true
  stopCycle()
  const item = reminders.value.find((entry) => entry.id === id)
  if (item) item.done = !item.done
}

function triggerVoice() {
  userControlled.value = true
  stopCycle()
  window.clearTimeout(voiceTimer)
  voiceOpen.value = !voiceOpen.value
  if (voiceOpen.value) {
    voiceTimer = window.setTimeout(() => {
      voiceOpen.value = false
    }, 2800)
  }
}

watch(
  () => props.active,
  (isActive) => {
    if (isActive) {
      scheduleNextStep(1800)
    } else {
      stopCycle()
    }
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  stopCycle()
  window.clearTimeout(voiceTimer)
})
</script>

<template>
  <div
    class="widget-showcase"
    :class="{ 'is-voice-open': voiceOpen }"
    role="region"
    aria-label="Interactive preview of Katala Android home screen widgets"
  >
    <div class="widget-panel widget-list-panel">
      <div class="widget-header">
        <div class="widget-heading">
          <strong class="widget-brand">Katala</strong>
          <span class="widget-count">{{ activeLabel }}</span>
        </div>
        <button
          type="button"
          class="widget-mic-btn"
          :aria-pressed="voiceOpen"
          aria-label="Try floating voice capture"
          @click="triggerVoice"
        >
          <span class="widget-mic-ring" aria-hidden="true"></span>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
            <path d="M12 14a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3Zm5-3a1 1 0 1 0-2 0 3 3 0 0 1-6 0 1 1 0 1 0-2 0 5 5 0 0 0 4 4.9V18H9a1 1 0 1 0 0 2h6a1 1 0 1 0 0-2h-2v-2.1A5 5 0 0 0 17 11Z" />
          </svg>
        </button>
      </div>

      <ul class="widget-rows">
        <li v-for="item in reminders" :key="item.id">
          <button
            type="button"
            class="widget-row"
            :class="{ 'is-done': item.done }"
            :aria-pressed="item.done"
            @click="toggleReminder(item.id)"
          >
            <span class="widget-check" aria-hidden="true">
              <svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="2.5,6.2 5,8.7 9.5,3.5" />
              </svg>
            </span>
            <span class="widget-row-copy">
              <span class="widget-row-title">{{ item.title }}</span>
              <span class="widget-row-time">{{ item.time }}</span>
            </span>
          </button>
        </li>
      </ul>
    </div>

    <div class="widget-panel widget-quickbar">
      <div class="widget-app-badge" aria-hidden="true">
        <img :src="logo" alt="" width="24" height="24">
      </div>
      <div class="widget-quickbar-copy">
        <Transition name="widget-swap" mode="out-in">
          <div :key="nextReminder.id" class="widget-quickbar-inner">
            <span class="widget-row-title">{{ nextReminder.title }}</span>
            <span class="widget-row-time">{{ nextReminder.time }}</span>
          </div>
        </Transition>
      </div>
      <button
        type="button"
        class="widget-mic-btn"
        :aria-pressed="voiceOpen"
        aria-label="Try Quick Bar voice capture"
        @click="triggerVoice"
      >
        <span class="widget-mic-ring widget-mic-ring-alt" aria-hidden="true"></span>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
          <path d="M12 14a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3Zm5-3a1 1 0 1 0-2 0 3 3 0 0 1-6 0 1 1 0 1 0-2 0 5 5 0 0 0 4 4.9V18H9a1 1 0 1 0 0 2h6a1 1 0 1 0 0-2h-2v-2.1A5 5 0 0 0 17 11Z" />
        </svg>
      </button>
    </div>

    <Transition name="widget-voice">
      <div v-if="voiceOpen" class="widget-voice-toast" :aria-live="userControlled ? 'polite' : 'off'">
        <span class="widget-voice-dot" aria-hidden="true"></span>
        <span class="widget-voice-phrase">“Bukas ng 8am”</span>
        <span class="widget-voice-parsed">Tomorrow · 8:00 AM</span>
      </div>
    </Transition>
  </div>
</template>
