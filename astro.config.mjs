// @ts-check
import { defineConfig } from 'astro/config'
import cloudflare from '@astrojs/cloudflare'
import { unified } from '@astrojs/markdown-remark'
import expressiveCode from 'astro-expressive-code'
import { pluginLineNumbers } from '@expressive-code/plugin-line-numbers'
import react from '@astrojs/react'
import mdx from '@astrojs/mdx'
import sitemap from '@astrojs/sitemap'
import tailwindcss from '@tailwindcss/vite'
import rehypeSlug from 'rehype-slug'
import rehypeKatex from 'rehype-katex'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'

const site =
    process.env.VERCEL_ENV === 'production'
        ? 'https://conrados.dev'
        : process.env.VERCEL_URL
          ? `https://${process.env.VERCEL_URL}`
          : 'https://conrados.dev'

/** @param {{ type: string }} theme */
const isDark = ({ type }) => type === 'dark'

export default defineConfig({
    site,
    // Every page is static. The adapter only puts the build where `cf deploy`
    // looks for it. Vercel still builds the site too, and wants plain files.
    adapter: process.env.VERCEL
        ? undefined
        : cloudflare({
              imageService: 'compile',
              prerenderEnvironment: 'node' // to draw the share images
          }),
    session: false, // or the adapter sets up a database for it
    prefetch: { prefetchAll: true },
    // Keep the space between inline elements, for screen readers and copying
    compressHTML: true,
    markdown: {
        // MDX files use the same plugins
        processor: unified({
            remarkPlugins: [remarkGfm, remarkMath],
            rehypePlugins: [rehypeSlug, rehypeKatex]
        })
    },
    integrations: [
        expressiveCode({
            plugins: [pluginLineNumbers()],
            // Light theme first = default at :root; dark theme scoped to .dark
            themes: ['github-light', 'github-dark-dimmed'],
            useDarkModeMediaQuery: false,
            themeCssSelector: (theme) => (isDark(theme) ? '.dark' : ':root'),
            defaultProps: {
                showLineNumbers: false
            },
            // The rest of the look is in globals.css
            styleOverrides: {
                borderRadius: '0',
                borderWidth: '0',
                codeFontFamily:
                    "'Geist Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
                codeFontSize: '0.8125rem',
                // --surface as hex, so code colors get enough contrast on it
                codeBackground: ({ theme }) =>
                    isDark(theme) ? '#101010' : '#f2f2f2',
                frames: { frameBoxShadowCssValue: 'none' },
                textMarkers: { lineMarkerAccentWidth: '2px' }
            }
        }),
        react(),
        mdx({ syntaxHighlight: false }),
        sitemap()
    ],
    vite: {
        plugins: [tailwindcss()],
        // Without this, prefixes that Safari still needs are stripped
        build: {
            cssTarget: ['chrome111', 'edge111', 'firefox128', 'safari16.4']
        }
    }
})
