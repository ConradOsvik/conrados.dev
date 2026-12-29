import { useEffect, useRef } from 'react'
import { cn } from '~/lib/utils'

/** Draws one frame. Return true to be called again on the next one. */
export type Paint = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number
) => boolean | void

/**
 * A sharp canvas that fills its parent, drawn in the text color. Repaints when
 * `paint` changes, and on resize, theme change and font load.
 */
export function Canvas({
    paint,
    className
}: {
    paint: Paint
    className?: string
}) {
    const ref = useRef<HTMLCanvasElement>(null)

    useEffect(() => {
        const canvas = ref.current
        const ctx = canvas?.getContext('2d')
        if (!canvas || !ctx) return
        let frame = 0
        const tick = () => {
            frame = 0
            const { clientWidth: width, clientHeight: height } = canvas
            const ratio = window.devicePixelRatio || 1
            const w = Math.round(width * ratio)
            const h = Math.round(height * ratio)
            if (canvas.width !== w || canvas.height !== h) {
                canvas.width = w
                canvas.height = h
            }
            ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
            ctx.globalAlpha = 1
            ctx.clearRect(0, 0, width, height)
            ctx.fillStyle = ctx.strokeStyle = getComputedStyle(canvas).color
            if (paint(ctx, width, height)) schedule()
        }
        const schedule = () => {
            if (!frame) frame = requestAnimationFrame(tick)
        }
        schedule()
        const resize = new ResizeObserver(schedule)
        resize.observe(canvas)
        const theme = new MutationObserver(schedule)
        theme.observe(document.documentElement, { attributeFilter: ['class'] })
        document.fonts.ready.then(schedule)
        return () => {
            cancelAnimationFrame(frame)
            frame = -1 // a late font load must not start it again
            resize.disconnect()
            theme.disconnect()
        }
    }, [paint])

    return (
        <canvas
            ref={ref}
            aria-hidden="true"
            className={cn(
                'text-foreground pointer-events-none absolute',
                className
            )}
            style={{ inset: 0, width: '100%', height: '100%' }}
        />
    )
}
