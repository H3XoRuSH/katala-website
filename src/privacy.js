import { createApp } from 'vue'
import SiteHeader from './components/SiteHeader.vue'
import SiteFooter from './components/SiteFooter.vue'

createApp(SiteHeader, { privacy: true }).mount('#policy-header')
createApp(SiteFooter, { privacy: true }).mount('#policy-footer')
