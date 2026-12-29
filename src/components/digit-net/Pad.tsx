import { useCallback, type PointerEvent } from 'react'
import { Canvas, type Paint } from './Canvas'
import { GRID, type Point } from './drawing'
import {
    clearDrawing,
    extendStroke,
    showExample,
    startStroke,
    useDigit
} from './store'

/** A square to draw a digit in. Every pad on the page shows the same digit. */
export function Pad() {
    const { status, reading, isExample } = useDigit()

    const paint = useCallback<Paint>(
        (ctx, width) => {
            const unit = width / GRID
            reading?.pixels.forEach((v, p) => {
                if (v < 0.03) return
                ctx.globalAlpha = v
                ctx.fillRect(
                    (p % GRID) * unit + 0.5,
                    Math.floor(p / GRID) * unit + 0.5,
                    unit - 1,
                    unit - 1
                )
            })
        },
        [reading]
    )

    const pointAt = (
        e: { clientX: number; clientY: number },
        target: HTMLElement
    ): Point => {
        const box = target.getBoundingClientRect()
        return [
            ((e.clientX - box.left) / box.width) * GRID,
            ((e.clientY - box.top) / box.height) * GRID
        ]
    }

    const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
        if (e.button !== 0 || !e.isPrimary) return
        e.currentTarget.setPointerCapture(e.pointerId)
        startStroke(pointAt(e, e.currentTarget))
    }

    const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
        const target = e.currentTarget
        if (!target.hasPointerCapture(e.pointerId)) return
        const events = e.nativeEvent.getCoalescedEvents?.() ?? []
        extendStroke(
            (events.length ? events : [e]).map((p) => pointAt(p, target))
        )
    }

    const hint =
        status === 'failed'
            ? 'Couldn’t load the network. Reload the page to try again.'
            : status === 'loading'
              ? 'Loading…'
              : isExample
                ? 'Draw your own'
                : reading
                  ? null
                  : 'Draw a digit'

    return (
        <div className="relative aspect-square w-full">
            <div
                role="application"
                aria-label="Drawing area. Draw a digit from 0 to 9, or press a number key to see an example."
                tabIndex={0}
                className="bg-surface absolute inset-0 cursor-crosshair touch-none select-none"
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onKeyDown={(e) => {
                    if (e.metaKey || e.ctrlKey || e.altKey) return
                    if (!/^[0-9]$/.test(e.key)) return
                    e.preventDefault() // not a page shortcut
                    showExample(Number(e.key))
                }}
            >
                <Canvas paint={paint} />
            </div>
            {hint && (
                <p className="text-muted-foreground pointer-events-none absolute inset-x-4 bottom-3 text-center text-xs">
                    {hint}
                </p>
            )}
            {reading && !isExample && (
                <button
                    type="button"
                    className="text-muted-foreground hover:text-foreground absolute top-0 right-0 cursor-pointer p-3 font-mono text-xs transition-colors"
                    onClick={clearDrawing}
                >
                    [clear]
                </button>
            )}
        </div>
    )
}
