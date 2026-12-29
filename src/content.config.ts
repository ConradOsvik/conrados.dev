import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'
import { scenes, type SceneName } from '~/components/dither/scenes'

const sceneNames = Object.keys(scenes) as [SceneName, ...SceneName[]]

const blog = defineCollection({
    loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
    schema: ({ image }) =>
        z.object({
            title: z.string(),
            description: z.string(),
            date: z.coerce.date(),
            draft: z.boolean().default(false),
            scene: z.enum(sceneNames).optional(), // dithered picture on top
            cover: image().optional(), // image on top, also used when shared
            tags: z.array(z.string()).optional()
        })
})

export const collections = { blog }
