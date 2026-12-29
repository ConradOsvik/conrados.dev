import { useEffect, useRef } from 'react'
import { scenes, type Light, type SceneName } from './scenes'

const PIXEL = 4 // size of one dithered pixel on the page
// Black dots on white look thinner than white dots on black, so light mode gets
// a few more of them. 1 is no change, lower is more.
const INK_GAIN = 0.65
const DISSOLVE = 0.35 // seconds from one scene to the next

// 8 x 8 Bayer matrix: the order in which pixels switch on as it gets brighter
const BAYER = Array.from({ length: 64 }, (_, i) => {
    const [x, y] = [i % 8, i >> 3]
    let value = 0
    for (let bit = 0; bit < 3; bit++) {
        const [bx, by] = [(x >> bit) & 1, (y >> bit) & 1]
        value |= (((bx ^ by) << 1) | by) << (2 * (2 - bit))
    }
    return (value + 0.5) / 64
})

interface Props {
    scene: SceneName
    aspect?: number // width / height
}

/** A one-color screen that shows a scene and dissolves to the next. */
export function DitherScreen({ scene, aspect = 1 }: Props) {
    const ref = useRef<HTMLCanvasElement>(null)
    const wanted = useRef(scene)

    useEffect(() => {
        wanted.current = scene
        ref.current?.dispatchEvent(new Event('scene'))
    }, [scene])

    useEffect(() => {
        const canvas = ref.current
        const ctx = canvas?.getContext('2d')
        if (!canvas || !ctx) return
        const still = matchMedia('(prefers-reduced-motion: reduce)')
        const light: Light = { x: -0.5, y: -0.6, at: null }
        let pointer: { x: number; y: number } | null = null
        let shown: { name: SceneName; since: number; mix: number }[] = [
            { name: wanted.current, since: 0, mix: 1 }
        ]
        let visible = true
        let frame = 0
        let last = 0

        const draw = (now: number) => {
            frame = 0
            const time = now / 1000
            // 30 frames a second suits the look and saves battery
            if (!still.matches && time - last < 1 / 32) return schedule()
            const delta = Math.min(0.1, time - last)
            last = time

            const cols = Math.max(1, Math.floor(canvas.clientWidth / PIXEL))
            const rows = Math.max(1, Math.round(cols / aspect))
            if (canvas.width !== cols || canvas.height !== rows) {
                canvas.width = cols
                canvas.height = rows
            }

            const goal = pointer ?? {
                x: Math.cos(time * 0.5) * 0.8,
                y: Math.sin(time * 0.5) * 0.8
            }
            const ease = still.matches ? 0 : 0.12
            light.x += (goal.x - light.x) * ease
            light.y += (goal.y - light.y) * ease

            const current = wanted.current
            if (!shown.some((s) => s.name === current))
                shown.push({ name: current, since: time, mix: 0 })
            const step = still.matches ? 1 : delta / DISSOLVE
            for (const s of shown)
                s.mix = Math.min(
                    1,
                    Math.max(0, s.mix + (s.name === current ? step : -step))
                )
            shown = shown.filter((s) => s.mix > 0 || s.name === current)

            const dark = document.documentElement.classList.contains('dark')
            const ink = dark ? 234 : 26
            const layers = shown.map(({ name, since, mix }) => ({
                mix,
                shade: scenes[name](still.matches ? 1.9 : time - since, light)
            }))
            const image = ctx.createImageData(cols, rows)
            for (let row = 0; row < rows; row++) {
                for (let col = 0; col < cols; col++) {
                    const x = (((col + 0.5) / cols) * 2 - 1) * aspect
                    const y = ((row + 0.5) / rows) * 2 - 1
                    let amount = 0
                    for (const { mix, shade } of layers) {
                        amount += mix * (shade(x, y) ?? 0)
                    }
                    if (!dark) amount **= INK_GAIN
                    if (amount <= BAYER[(row % 8) * 8 + (col % 8)]) continue
                    const i = (row * cols + col) * 4
                    image.data[i] = image.data[i + 1] = image.data[i + 2] = ink
                    image.data[i + 3] = 255
                }
            }
            ctx.putImageData(image, 0, 0)
            if (!still.matches) schedule()
        }
        const schedule = () => {
            if (!frame && visible) frame = requestAnimationFrame(draw)
        }

        const onPointer = (e: PointerEvent) => {
            if (e.pointerType === 'touch') return
            const box = canvas.getBoundingClientRect()
            const [cx, cy] = [box.x + box.width / 2, box.y + box.height / 2]
            const clamp = (v: number) => Math.min(1.2, Math.max(-1.2, v))
            pointer = {
                x: clamp((e.clientX - cx) / box.width),
                y: clamp((e.clientY - cy) / box.height)
            }
            light.at = [
                ((e.clientX - cx) / (box.width / 2)) * aspect,
                (e.clientY - cy) / (box.height / 2)
            ]
        }
        const onLeave = () => {
            pointer = null
            light.at = null
        }

        schedule()
        const seen = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting
            schedule()
        })
        seen.observe(canvas)
        const resize = new ResizeObserver(schedule)
        resize.observe(canvas)
        const theme = new MutationObserver(schedule)
        theme.observe(document.documentElement, { attributeFilter: ['class'] })
        canvas.addEventListener('scene', schedule)
        window.addEventListener('pointermove', onPointer)
        document.documentElement.addEventListener('pointerleave', onLeave)
        return () => {
            visible = false
            cancelAnimationFrame(frame)
            seen.disconnect()
            resize.disconnect()
            theme.disconnect()
            canvas.removeEventListener('scene', schedule)
            window.removeEventListener('pointermove', onPointer)
            document.documentElement.removeEventListener(
                'pointerleave',
                onLeave
            )
        }
    }, [aspect])

    return (
        <canvas
            ref={ref}
            aria-hidden="true"
            className="block w-full"
            style={{ imageRendering: 'pixelated', aspectRatio: aspect }}
        />
    )
}
