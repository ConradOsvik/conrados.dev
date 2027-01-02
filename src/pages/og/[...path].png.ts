import type { APIContext, InferGetStaticPropsType } from 'astro'
import { drawCard } from '~/lib/og'
import { getPosts } from '~/lib/posts'

export async function getStaticPaths() {
    const posts = await getPosts()
    return [
        {
            params: { path: 'home' },
            props: {
                title: 'Conrad Osvik',
                description: "Master's student in computer science at NTNU.",
                scene: 'logo' as const
            }
        },
        ...posts.map(({ id, data }) => ({
            params: { path: `writing/${id}` },
            props: {
                title: data.title,
                description: data.description,
                scene: data.scene ?? ('logo' as const)
            }
        }))
    ]
}

type Props = InferGetStaticPropsType<typeof getStaticPaths>

export async function GET({ props }: APIContext<Props>) {
    const image = await drawCard(props)
    return new Response(new Uint8Array(image), {
        headers: { 'Content-Type': 'image/png' }
    })
}
