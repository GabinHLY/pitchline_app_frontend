export default defineNuxtConfig({
  srcDir: 'app',
  css: ['~/assets/css/main.css'],
  modules: [
    '@pinia/nuxt',
  ],
  css: ['~/assets/css/main.css'],
  typescript: {
    strict: true
  },
  runtimeConfig: {
    public: {
      apiBase: 'http://localhost:3000'
    }
  }
})
