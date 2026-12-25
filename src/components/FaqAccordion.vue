<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps({
  items: {
    type: Array,
    required: true,
  },
  defaultOpen: {
    type: Number,
    default: -1,
  },
})

const DURATION_SWITCH = 300
const DURATION_EDGE = 240
const DURATION_OLD_TEXT = 140
const DURATION_NEW_TEXT = 210
const DURATION_REDUCED_FADE = 150

const EASE_SWITCH = 'cubic-bezier(0.64, 0, 0.2, 1)'
const EASE_FAST = 'cubic-bezier(0.23, 1, 0.32, 1)'
const EASE_OLD_TEXT = 'cubic-bezier(0.215, 0.61, 0.355, 1)'

const useRegionRole = computed(() => props.items.length <= 6)
const initialOpen = computed(() => (
  props.defaultOpen >= 0 && props.defaultOpen < props.items.length
    ? props.defaultOpen
    : -1
))

const rootEl = ref(null)
const panelEl = ref(null)

let instanceCounter = 0
let cleanup = null

function nextUniqueId(prefix) {
  let id = `${prefix}-${++instanceCounter}`
  while (document.getElementById(id)) {
    id = `${prefix}-${++instanceCounter}`
  }
  return id
}

function connect(root, panel) {
  const controller = new AbortController()
  const { signal } = controller

  const items = Array.from(root.querySelectorAll(':scope > .faq-item'))
  const headings = items.map((item) => item.querySelector(':scope > h3'))
  const buttons = headings.map((heading) => heading?.querySelector(':scope > button'))
  const answers = items.map((item) => item.querySelector(':scope > .faq-answer'))
  const inners = answers.map((answer) => answer?.querySelector(':scope > .faq-answer-inner'))

  const applyRegionRole = items.length <= 6

  // Generate only missing IDs and wire ARIA references.
  items.forEach((_, i) => {
    const btn = buttons[i]
    const answer = answers[i]
    if (!btn || !answer) return

    if (!btn.id) btn.id = nextUniqueId('faq-q')
    if (!answer.id) answer.id = nextUniqueId('faq-a')

    if (!btn.hasAttribute('aria-controls')) {
      btn.setAttribute('aria-controls', answer.id)
    }

    if (applyRegionRole) {
      if (!answer.hasAttribute('role')) answer.setAttribute('role', 'region')
      if (!answer.hasAttribute('aria-labelledby')) {
        answer.setAttribute('aria-labelledby', btn.id)
      }
    } else {
      answer.removeAttribute('role')
      answer.removeAttribute('aria-labelledby')
    }
  })

  const reducedMotionMq = window.matchMedia('(prefers-reduced-motion: reduce)')

  let openIndex = buttons.findIndex((btn) => btn?.getAttribute('aria-expanded') === 'true')
  let closedHeight = 0
  let openMinHeight = 0
  let moveId = 0
  let panelAnim = null
  let cardAnim = null
  let heightAnims = []
  let textAnims = []
  let reducedFadeAnim = null
  const leavingSet = new Set()
  let stale = false
  let refitRaf = 0

  let lastRootWidth = 0
  let lastRootHeight = 0
  const lastInnerSizes = new WeakMap()

  function isMoving() {
    return panelAnim !== null
  }

  function getScale() {
    const offsetWidth = root.offsetWidth
    if (!offsetWidth) return 1
    const scale = root.getBoundingClientRect().width / offsetWidth
    return scale > 0 ? scale : 1
  }

  function measureBox(el) {
    const scale = getScale()
    const rootRect = root.getBoundingClientRect()
    const rect = el.getBoundingClientRect()
    return {
      y: (rect.top - rootRect.top) / scale - root.clientTop,
      h: rect.height / scale,
    }
  }

  function syncObservedDimensions() {
    const scale = getScale()
    const rootRect = root.getBoundingClientRect()
    lastRootWidth = rootRect.width / scale
    lastRootHeight = rootRect.height / scale
    inners.forEach((inner) => {
      if (!inner) return
      const r = inner.getBoundingClientRect()
      lastInnerSizes.set(inner, { w: r.width / scale, h: r.height / scale })
    })
  }

  // Synchronously measure the card height with no answers open and with the longest answer open.
  function measureHeights() {
    const savedMinHeight = root.style.minHeight
    const savedAnswers = answers.map((answer) => ({
      hidden: answer.getAttribute('hidden'),
      height: answer.style.height,
      overflow: answer.style.overflow,
    }))

    root.style.minHeight = ''
    answers.forEach((answer) => {
      answer.removeAttribute('hidden')
      answer.style.height = ''
      answer.style.overflow = ''
    })

    const scale = getScale()
    const totalHeight = root.getBoundingClientRect().height / scale
    let sumAnswers = 0
    let maxAnswer = 0

    answers.forEach((answer) => {
      const h = answer.getBoundingClientRect().height / scale
      sumAnswers += h
      if (h > maxAnswer) maxAnswer = h
    })

    closedHeight = Math.max(0, totalHeight - sumAnswers)
    openMinHeight = closedHeight + maxAnswer

    answers.forEach((answer, i) => {
      const saved = savedAnswers[i]
      if (saved.hidden !== null) {
        answer.setAttribute('hidden', saved.hidden)
      } else {
        answer.removeAttribute('hidden')
      }
      answer.style.height = saved.height
      answer.style.overflow = saved.overflow
    })
    root.style.minHeight = savedMinHeight
  }

  function placePanelImmediately(targetIndex) {
    if (targetIndex >= 0 && items[targetIndex]) {
      const box = measureBox(items[targetIndex])
      panel.style.transform = `translateY(${box.y}px)`
      panel.style.height = `${box.h}px`
      panel.style.opacity = '1'
    } else {
      panel.style.opacity = '0'
      if (openIndex === -1 && !panel.style.transform) {
        panel.style.transform = 'translateY(0px)'
        panel.style.height = '0px'
      }
    }
  }

  function cancelAllAnimations() {
    if (panelAnim) {
      panelAnim.cancel()
      panelAnim = null
    }
    if (cardAnim) {
      cardAnim.cancel()
      cardAnim = null
    }
    heightAnims.forEach((anim) => anim.cancel())
    heightAnims = []
    textAnims.forEach((anim) => anim.cancel())
    textAnims = []
    if (reducedFadeAnim) {
      reducedFadeAnim.cancel()
      reducedFadeAnim = null
    }
    leavingSet.clear()
  }

  function settle() {
    panelAnim = null
    cardAnim = null
    heightAnims.forEach((anim) => anim.cancel())
    heightAnims = []
    textAnims.forEach((anim) => anim.cancel())
    textAnims = []
    leavingSet.clear()

    answers.forEach((answer, i) => {
      answer.style.height = ''
      answer.style.overflow = ''
      answer.inert = false
      if (i !== openIndex) {
        answer.setAttribute('hidden', 'until-found')
      }
    })

    if (openIndex === -1) {
      root.style.minHeight = ''
    } else {
      root.style.minHeight = `${openMinHeight}px`
    }

    if (stale) {
      stale = false
      refit()
    } else {
      syncObservedDimensions()
    }
  }

  function refit() {
    if (isMoving()) {
      stale = true
      return
    }
    measureHeights()
    root.style.minHeight = openIndex !== -1 ? `${openMinHeight}px` : ''
    placePanelImmediately(openIndex)
    syncObservedDimensions()
  }

  function scheduleRefit() {
    if (refitRaf) return
    refitRaf = window.requestAnimationFrame(() => {
      refitRaf = 0
      if (signal.aborted) return
      if (isMoving()) {
        stale = true
        return
      }
      refit()
    })
  }

  function openInstant(nextIndex, { fadeNewText = false } = {}) {
    moveId += 1
    cancelAllAnimations()

    const prevOpen = openIndex
    openIndex = nextIndex

    root.style.setProperty('--fqp-move', '0ms')
    root.style.setProperty('--fqp-ease', 'linear')

    buttons.forEach((btn, i) => {
      btn.setAttribute('aria-expanded', String(i === openIndex))
    })

    answers.forEach((answer, i) => {
      answer.style.height = ''
      answer.style.overflow = ''
      answer.inert = false
      if (i === openIndex) {
        answer.removeAttribute('hidden')
      } else {
        answer.setAttribute('hidden', 'until-found')
      }
    })

    if (stale) {
      stale = false
      measureHeights()
    }

    root.style.minHeight = openIndex !== -1 ? `${openMinHeight}px` : ''

    if (openIndex !== -1) {
      placePanelImmediately(openIndex)
      if (fadeNewText && inners[openIndex]) {
        const anim = inners[openIndex].animate(
          [{ opacity: 0 }, { opacity: 1 }],
          { duration: DURATION_REDUCED_FADE, easing: EASE_FAST },
        )
        reducedFadeAnim = anim
        anim.addEventListener('finish', () => {
          if (reducedFadeAnim === anim) reducedFadeAnim = null
        }, { once: true })
        anim.addEventListener('cancel', () => {
          if (reducedFadeAnim === anim) reducedFadeAnim = null
        }, { once: true })
      }
    } else if (prevOpen !== -1 && items[prevOpen]) {
      const box = measureBox(items[prevOpen])
      panel.style.transform = `translateY(${box.y}px)`
      panel.style.height = `${box.h}px`
      panel.style.opacity = '0'
    } else {
      panel.style.opacity = '0'
    }

    syncObservedDimensions()
  }

  function toggleTo(nextIndex) {
    if (reducedMotionMq.matches) {
      openInstant(nextIndex, { fadeNewText: true })
      return
    }

    const wasMoving = isMoving()
    const prevOpen = openIndex
    const isOpeningFromClosed = prevOpen === -1 && nextIndex !== -1
    const isClosingToEmpty = prevOpen !== -1 && nextIndex === -1
    const isEdgeMove = isOpeningFromClosed || isClosingToEmpty

    const duration = isEdgeMove ? DURATION_EDGE : DURATION_SWITCH
    const easing = isEdgeMove || wasMoving ? EASE_FAST : EASE_SWITCH

    // Write duration and curve before updating aria-expanded so chevron stays in sync.
    root.style.setProperty('--fqp-move', `${duration}ms`)
    root.style.setProperty('--fqp-ease', easing)

    // FIRST: capture current on-screen state before cancelling any running animation.
    const scale = getScale()
    let firstPanel = measureBox(panel)
    let firstPanelOpacity = parseFloat(window.getComputedStyle(panel).opacity) || 0
    const firstCardH = root.getBoundingClientRect().height / scale

    const firstHeights = answers.map((answer) => answer.getBoundingClientRect().height / scale)
    const wasVisible = answers.map((answer, i) => !answer.hasAttribute('hidden') && (firstHeights[i] > 0 || i === prevOpen))
    const wasLeaving = answers.map((_, i) => leavingSet.has(i))
    const firstTexts = inners.map((inner) => {
      const cs = window.getComputedStyle(inner)
      return {
        opacity: cs.opacity,
        transform: cs.transform === 'none' ? 'translateY(0px)' : cs.transform,
        filter: cs.filter === 'none' ? 'blur(0px)' : cs.filter,
      }
    })

    // Cancel every running animation and number this change.
    const myMoveId = ++moveId
    cancelAllAnimations()

    // Update ARIA state and visibility, keeping closing answers visible at height: 0 and inert.
    openIndex = nextIndex
    buttons.forEach((btn, i) => {
      btn.setAttribute('aria-expanded', String(i === nextIndex))
    })

    answers.forEach((answer, i) => {
      if (i === nextIndex) {
        answer.removeAttribute('hidden')
        answer.inert = false
        answer.style.height = ''
        answer.style.overflow = 'hidden'
      } else if (wasVisible[i]) {
        answer.removeAttribute('hidden')
        answer.inert = true
        answer.style.height = '0px'
        answer.style.overflow = 'hidden'
      } else {
        answer.setAttribute('hidden', 'until-found')
        answer.inert = false
        answer.style.height = ''
        answer.style.overflow = ''
      }
    })

    root.style.minHeight = nextIndex !== -1 ? `${openMinHeight}px` : ''

    // LAST: measure final panel box and opening answer's natural height.
    let finalAnswerH = 0
    let lastPanel
    let lastPanelOpacity

    if (nextIndex !== -1) {
      finalAnswerH = answers[nextIndex].getBoundingClientRect().height / scale
      lastPanel = measureBox(items[nextIndex])
      lastPanelOpacity = 1

      // From nothing open (and not interrupting a fade-out), start as the chosen question's row at opacity 0.
      if (!wasMoving && prevOpen === -1) {
        firstPanel = {
          y: lastPanel.y,
          h: headings[nextIndex].getBoundingClientRect().height / scale,
        }
        firstPanelOpacity = 0
      }
    } else {
      lastPanel = measureBox(items[prevOpen])
      lastPanelOpacity = 0
    }

    // Determine direction of travel (+1 downward, -1 upward).
    let dir
    if (isOpeningFromClosed && !wasMoving) {
      dir = 1
    } else if (isClosingToEmpty) {
      dir = -1
    } else if (Math.abs(lastPanel.y - firstPanel.y) > 0.5) {
      dir = lastPanel.y > firstPanel.y ? 1 : -1
    } else {
      dir = nextIndex > prevOpen ? 1 : -1
    }

    // Write final inline styles before playing WAAPI animations.
    panel.style.transform = `translateY(${lastPanel.y}px)`
    panel.style.height = `${lastPanel.h}px`
    panel.style.opacity = String(lastPanelOpacity)

    if (nextIndex !== -1) {
      answers[nextIndex].style.height = `${finalAnswerH}px`
    }

    // Animate shared panel: transform & height carry the easing curve; opacity runs linearly to offset 0.5.
    const nextPanelAnim = panel.animate(
      [
        {
          offset: 0,
          transform: `translateY(${firstPanel.y}px)`,
          height: `${firstPanel.h}px`,
          easing,
        },
        {
          offset: 0,
          opacity: firstPanelOpacity,
          easing: 'linear',
        },
        {
          offset: 0.5,
          opacity: lastPanelOpacity,
        },
        {
          offset: 1,
          transform: `translateY(${lastPanel.y}px)`,
          height: `${lastPanel.h}px`,
          opacity: lastPanelOpacity,
        },
      ],
      {
        duration,
        easing: 'linear',
      },
    )
    panelAnim = nextPanelAnim

    // Animate card min-height only on first open, last close, or if interrupted mid-min-height move.
    if (isOpeningFromClosed || (nextIndex !== -1 && Math.abs(firstCardH - openMinHeight) > 0.5)) {
      cardAnim = root.animate(
        [{ minHeight: `${firstCardH}px` }, { minHeight: `${openMinHeight}px` }],
        { duration, easing },
      )
    } else if (isClosingToEmpty) {
      cardAnim = root.animate(
        [{ minHeight: `${firstCardH}px` }, { minHeight: `${closedHeight}px` }],
        { duration, easing },
      )
    }

    // Animate each participating answer's height and text.
    answers.forEach((answer, i) => {
      if (i === nextIndex) {
        heightAnims.push(
          answer.animate(
            [{ height: `${firstHeights[i]}px` }, { height: `${finalAnswerH}px` }],
            { duration, easing },
          ),
        )

        const inner = inners[i]
        if (inner) {
          const returning = wasLeaving[i] || wasVisible[i]
          const startFrame = returning
            ? firstTexts[i]
            : {
                opacity: 0,
                transform: `translateY(${-dir * 6}px)`,
                filter: 'blur(3px)',
              }
          const delay = returning ? 0 : Math.max(0, duration - DURATION_NEW_TEXT)
          textAnims.push(
            inner.animate(
              [
                startFrame,
                {
                  opacity: 1,
                  transform: 'translateY(0px)',
                  filter: 'blur(0px)',
                },
              ],
              {
                duration: DURATION_NEW_TEXT,
                delay,
                easing: EASE_FAST,
                fill: returning ? 'none' : 'backwards',
              },
            ),
          )
        }
      } else if (wasVisible[i]) {
        if (firstHeights[i] > 0) {
          heightAnims.push(
            answer.animate(
              [{ height: `${firstHeights[i]}px` }, { height: '0px' }],
              { duration, easing },
            ),
          )
        }

        const inner = inners[i]
        if (inner) {
          leavingSet.add(i)
          textAnims.push(
            inner.animate(
              [
                firstTexts[i],
                {
                  opacity: 0,
                  transform: `translateY(${dir * 6}px)`,
                  filter: 'blur(3px)',
                },
              ],
              {
                duration: DURATION_OLD_TEXT,
                easing: EASE_OLD_TEXT,
                fill: 'forwards',
              },
            ),
          )
        }
      }
    })

    const onEnd = () => {
      if (myMoveId !== moveId) return
      settle()
    }
    nextPanelAnim.addEventListener('finish', onEnd, { once: true })
    nextPanelAnim.addEventListener('cancel', onEnd, { once: true })
  }

  // Click activation on question buttons.
  root.addEventListener('click', (event) => {
    const btn = event.target.closest('button.faq-trigger')
    if (!btn || !root.contains(btn)) return
    const idx = buttons.indexOf(btn)
    if (idx === -1) return
    toggleTo(idx === openIndex ? -1 : idx)
  }, { signal })

  // Keyboard navigation: ArrowDown/ArrowUp wrap, Home/End jump, ignore repeated Enter.
  root.addEventListener('keydown', (event) => {
    const btn = event.target.closest('button.faq-trigger')
    if (!btn || !root.contains(btn)) return
    const idx = buttons.indexOf(btn)
    if (idx === -1) return

    if (event.key === 'Enter' && event.repeat) {
      event.preventDefault()
      return
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      buttons[(idx + 1) % buttons.length]?.focus()
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      buttons[(idx - 1 + buttons.length) % buttons.length]?.focus()
    } else if (event.key === 'Home') {
      event.preventDefault()
      buttons[0]?.focus()
    } else if (event.key === 'End') {
      event.preventDefault()
      buttons[buttons.length - 1]?.focus()
    }
  }, { signal })

  // Find-in-page match reveals closed answers without animation.
  root.addEventListener('beforematch', (event) => {
    const answer = event.target.closest('.faq-answer')
    if (!answer || !root.contains(answer)) return
    const idx = answers.indexOf(answer)
    if (idx === -1) return
    if (idx === openIndex && !isMoving()) return
    openInstant(idx, { fadeNewText: false })
  }, { signal })

  // Finish any in-progress move immediately if reduced motion turns on.
  reducedMotionMq.addEventListener('change', () => {
    if (reducedMotionMq.matches && isMoving()) {
      openInstant(openIndex, { fadeNewText: false })
    }
  }, { signal })

  // Initial synchronous layout & panel placement before flagging data-ready.
  measureHeights()
  root.style.minHeight = openIndex !== -1 ? `${openMinHeight}px` : ''
  placePanelImmediately(openIndex)
  root.setAttribute('data-ready', '')
  syncObservedDimensions()

  // Observe component and every answer's text for resizes.
  const resizeObserver = new ResizeObserver((entries) => {
    const scale = getScale()
    let widthOrTextChanged = false
    let anyRelevantChange = false

    for (const entry of entries) {
      if (entry.target === root) {
        const rootRect = root.getBoundingClientRect()
        const nextWidth = rootRect.width / scale
        const nextHeight = rootRect.height / scale

        if (Math.abs(nextWidth - lastRootWidth) > 0.25) {
          lastRootWidth = nextWidth
          widthOrTextChanged = true
          anyRelevantChange = true
        } else if (!isMoving() && Math.abs(nextHeight - lastRootHeight) > 0.5) {
          lastRootHeight = nextHeight
          anyRelevantChange = true
        }
      } else {
        const inner = entry.target
        const r = inner.getBoundingClientRect()
        const nextW = r.width / scale
        const nextH = r.height / scale
        const prev = lastInnerSizes.get(inner)
        if (!prev || Math.abs(nextW - prev.w) > 0.25 || Math.abs(nextH - prev.h) > 0.25) {
          lastInnerSizes.set(inner, { w: nextW, h: nextH })
          widthOrTextChanged = true
          anyRelevantChange = true
        }
      }
    }

    if (!anyRelevantChange) return
    if (isMoving()) {
      if (widthOrTextChanged) stale = true
      return
    }
    scheduleRefit()
  })

  resizeObserver.observe(root)
  inners.forEach((inner) => {
    if (inner) resizeObserver.observe(inner)
  })

  // Disconnect: abort listeners, disconnect observer, cancel any running move and settle cleanly.
  return () => {
    controller.abort()
    resizeObserver.disconnect()
    if (refitRaf) {
      window.cancelAnimationFrame(refitRaf)
      refitRaf = 0
    }
    moveId += 1
    cancelAllAnimations()
    stale = false
    answers.forEach((answer, i) => {
      answer.style.height = ''
      answer.style.overflow = ''
      answer.inert = false
      if (i !== openIndex) {
        answer.setAttribute('hidden', 'until-found')
      }
    })
    root.style.minHeight = openIndex !== -1 ? `${openMinHeight}px` : ''
    placePanelImmediately(openIndex)
  }
}

onMounted(() => {
  if (rootEl.value && panelEl.value) {
    cleanup = connect(rootEl.value, panelEl.value)
  }
})

onBeforeUnmount(() => {
  cleanup?.()
  cleanup = null
})
</script>

<template>
  <div ref="rootEl" class="faq">
    <div ref="panelEl" class="faq-panel" aria-hidden="true"></div>
    <div
      v-for="(item, index) in items"
      :key="item.id || item.question"
      v-memo="[item.question, item.answer, item.questionId, item.answerId]"
      class="faq-item"
    >
      <h3>
        <button
          type="button"
          class="faq-trigger"
          :id="item.questionId"
          :aria-expanded="index === initialOpen ? 'true' : 'false'"
          :aria-controls="item.answerId"
        >
          <span class="faq-question">{{ item.question }}</span>
          <svg
            class="faq-chevron"
            viewBox="0 0 16 16"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M3.5 6 8 10.5 12.5 6" />
          </svg>
        </button>
      </h3>
      <div
        class="faq-answer"
        :id="item.answerId"
        :role="useRegionRole ? 'region' : undefined"
        :aria-labelledby="useRegionRole ? item.questionId : undefined"
        :hidden="index === initialOpen ? undefined : 'until-found'"
      >
        <div class="faq-answer-inner">
          <slot :name="`answer-${index}`" :item="item" :index="index">
            <p>{{ item.answer }}</p>
          </slot>
        </div>
      </div>
    </div>
  </div>
</template>
