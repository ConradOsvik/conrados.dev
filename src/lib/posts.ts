import { getCollection } from 'astro:content'

/** Posts, newest first. Drafts only show up in `astro dev`. */
export async function getPosts() {
    const posts = await getCollection(
        'blog',
        ({ data }) => import.meta.env.DEV || !data.draft
    )
    return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime())
}
