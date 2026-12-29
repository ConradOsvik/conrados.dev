import { defineConfig } from 'cf/config'

// Static files only, so there is no entrypoint
export default defineConfig({
    worker: {
        name: 'conrados-dev',
        compatibilityDate: '2026-12-01'
    }
})
