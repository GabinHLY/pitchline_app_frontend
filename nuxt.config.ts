export default defineNuxtConfig({
  srcDir: 'app',
  css: ['~/assets/css/main.css'],
  modules: [
    '@pinia/nuxt',
  ],

  typescript: {
    strict: true
  },
  runtimeConfig: {
    public: {
      apiBase: process.env.BACKEND_URL || 'http://localhost:3000'
    }
  }
})
