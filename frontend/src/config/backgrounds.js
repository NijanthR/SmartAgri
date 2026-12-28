import sidebarBg from '../assets/sidebar-bg.jpg'
import heroBannerBg from '../assets/hero-banner-bg.jpg'
import weatherBg from '../assets/weather-bg.jpg'
import calendarBg from '../assets/calendar-bg.jpg'
import diseaseCardBg from '../assets/disease-card-bg.jpg'
import pestCardBg from '../assets/pest-card-bg.jpg'
import yieldCardBg from '../assets/yield-card-bg.jpg'
import cropCardBg from '../assets/crop-card-bg.jpg'

export const backgroundImages = {
  sidebar: sidebarBg,
  hero: heroBannerBg,
  weather: weatherBg,
  calendar: calendarBg,
  // Full-card banner backgrounds (renders full bleed and hides the left icon)
  quickToolsFullBg: {
    disease: diseaseCardBg,
    pest: pestCardBg,
    yield: yieldCardBg,
    crop: cropCardBg,
  },
  // Right-side illustration crops (used when quickToolsFullBg[id] is empty)
  quickTools: {
    disease: '',
    pest: '',
    yield: '',
    crop: '',
  },
  crops: {
    rice: '',
    groundnut: '',
    maize: '',
    cotton: '',
  },
}
