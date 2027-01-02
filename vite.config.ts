import { defineConfig } from 'vite-plus'

// Only for `vp lint`, `vp fmt` and `vp check`. The site itself is set up in
// astro.config.mjs.
export default defineConfig({
    lint: {
        jsPlugins: [
            { name: 'vite-plus', specifier: 'vite-plus/oxlint-plugin' }
        ],
        rules: {
            'typescript/triple-slash-reference': 'off',
            'vite-plus/prefer-vite-plus-imports': 'error'
        },
        // `astro check` does the type checking, as it also covers .astro files
        options: { typeAware: true }
    },
    fmt: {
        tabWidth: 4,
        semi: false,
        singleQuote: true,
        printWidth: 80,
        trailingComma: 'none',
        sortPackageJson: false,
        sortTailwindcss: {}
    }
})
