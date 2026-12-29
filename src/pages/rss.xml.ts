import rss from '@astrojs/rss'
import type { APIContext } from 'astro'
import { getPosts } from '~/lib/posts'

export async function GET(context: APIContext) {
    const posts = await getPosts()
    return rss({
        title: 'Conrad Osvik',
        description:
            'Writing about software, engineering, and things I find interesting.',
        site: context.site!,
        items: posts.map((post) => ({
            title: post.data.title,
            description: post.data.description,
            pubDate: post.data.date,
            link: `/writing/${post.slug}/`
        })),
        customData: '<language>en</language>'
    })
}
