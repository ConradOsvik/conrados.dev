import { defineConfig } from 'cf/config'

// Static files only, so there is no entrypoint
export default defineConfig({
    worker: {
        name: 'conrados-dev',
        domains: ['conrados.dev'],
        previewUrls: true, // for pull requests
        compatibilityDate: '2026-12-01'
    }
})
