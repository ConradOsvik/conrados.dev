import { defineCollection, z } from 'astro:content'
import { scenes, type SceneName } from '~/components/dither/scenes'

const sceneNames = Object.keys(scenes) as [SceneName, ...SceneName[]]

const blog = defineCollection({
    type: 'content',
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
