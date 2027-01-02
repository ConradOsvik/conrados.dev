import geist from 'geist/fonts/geist-sans/Geist-Regular.woff2?inline'
import geistPixel from 'geist/fonts/geist-pixel/GeistPixel-Square.woff2?inline'
import sharp from 'sharp'
import { render } from 'takumi-js'
import { BAYER } from '~/components/dither/bayer'
import { scenes, type SceneName } from '~/components/dither/scenes'

// Draws the images that show up when someone shares a link, in the colors of
// the dark theme

const CELLS = 104 // dithered pixels across the picture
const PIXEL = 5 // size of each one in the image
const INK = 234
const TIME = 5 // seconds into the scene. By now the Connect 4 game is won

/** One frame of a scene, as a PNG with a see-through background. */
async function picture(name: SceneName) {
    // Lit from the front, which also keeps the ball in the logo centered
    const shade = scenes[name](TIME, { x: 0, y: 0, at: null })
    const pixels = Buffer.alloc(CELLS * CELLS * 4)
    for (let row = 0; row < CELLS; row++) {
        for (let col = 0; col < CELLS; col++) {
            const x = ((col + 0.5) / CELLS) * 2 - 1
            const y = ((row + 0.5) / CELLS) * 2 - 1
            const amount = shade(x, y) ?? 0
            if (amount <= BAYER[(row % 8) * 8 + (col % 8)]) continue
            pixels.set([INK, INK, INK, 255], (row * CELLS + col) * 4)
        }
    }
    const raw = { width: CELLS, height: CELLS, channels: 4 as const }
    const png = await sharp(pixels, { raw })
        .resize(CELLS * PIXEL, CELLS * PIXEL, { kernel: 'nearest' })
        .png()
        .toBuffer()
    return `data:image/png;base64,${png.toString('base64')}`
}

const fonts = Object.entries({ Geist: geist, 'Geist Pixel': geistPixel }).map(
    ([name, url]) => ({ name, data: Buffer.from(url.split(',')[1], 'base64') })
)

interface Card {
    title: string
    description: string
    scene: SceneName
}

export async function drawCard({ title, description, scene }: Card) {
    return render(
        <div
            style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: 48,
                padding: '0 55px 0 72px',
                background: '#0a0a0a',
                color: '#e8e8e8',
                fontFamily: 'Geist'
            }}
        >
            <div
                style={{
                    flex: 1,
                    minWidth: 0,
                    height: 486,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between'
                }}
            >
                <div
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 28
                    }}
                >
                    <div
                        style={{
                            fontFamily: 'Geist Pixel',
                            fontSize: title.length > 24 ? 60 : 76,
                            lineHeight: 1.05,
                            textWrap: 'balance'
                        }}
                    >
                        {title}
                    </div>
                    <div
                        style={{
                            fontSize: 32,
                            lineHeight: 1.45,
                            color: '#959595',
                            display: '-webkit-box',
                            WebkitBoxOrient: 'vertical',
                            WebkitLineClamp: 3,
                            overflow: 'hidden'
                        }}
                    >
                        {description}
                    </div>
                </div>
                <div style={{ fontSize: 28, color: '#959595' }}>
                    conrados.dev
                </div>
            </div>
            <img
                src={await picture(scene)}
                width={CELLS * PIXEL}
                height={CELLS * PIXEL}
            />
        </div>,
        { width: 1200, height: 630, fonts }
    )
}
