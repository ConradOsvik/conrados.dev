import { useCallback, useRef } from 'react'
import { Canvas, type Paint } from './Canvas'
import { GRID, type Point } from './drawing'
import { traceGuess } from './network'
import { Pad } from './Pad'
import { manifest, trainedLayers, useDigit } from './store'

const { sizes } = manifest
const PAD = 240 // the pad's size in both layouts, set in the class names below
const LABELS = 36

/**
 * The digit's way through the network. Wide: layers are columns to the right
 * of the pad. Narrow: the same picture turned, with layers as rows below it.
 */
export function NetworkView() {
    const { reading } = useDigit()
    const shown = useRef(sizes.map((n) => new Float32Array(n)))

    const paint = useCallback<Paint>(
        (ctx, width, height) => {
            const layers = trainedLayers()
            if (!layers) return
            const wide = matchMedia('(min-width: 48rem)').matches // Tailwind's md
            const font = getComputedStyle(ctx.canvas).fontFamily

            // Ease toward the new activations
            const still = matchMedia('(prefers-reduced-motion: reduce)').matches
            let moving = false
            shown.current.forEach((values, l) => {
                for (let i = 0; i < values.length; i++) {
                    const gap = (reading?.activations[l][i] ?? 0) - values[i]
                    if (still || l === 0 || Math.abs(gap) < 0.002)
                        values[i] += gap
                    else {
                        values[i] += gap * 0.2
                        moving = true
                    }
                }
            })
            const activations = shown.current
            const probs = activations[activations.length - 1]

            // "Along" is the way the signal travels, "across" is the way each
            // layer is spread out
            const at = (along: number, across: number): Point =>
                wide ? [along, across] : [across, along]
            const span = wide ? height - LABELS : width
            const place = (i: number, count: number) =>
                ((i + 0.5) / count) * span
            const end = wide ? width - 44 : height - 32
            const room = end - PAD
            const along = [PAD + room * 0.38, PAD + room * 0.72, end]
            const padStart = (span - PAD) / 2

            if (reading) {
                const { transform, guess } = reading
                const shift = wide ? transform.dy : transform.dx
                const links = traceGuess(layers, activations, guess, (p) =>
                    wide ? Math.floor(p / GRID) : p % GRID
                )
                links.forEach((layer, l) => {
                    for (const { from, to, strength } of layer) {
                        // Undo the centering: start where the ink really is
                        const ink = (from + 0.5 - shift) / transform.scale
                        const inside = Math.min(GRID - 0.5, Math.max(0.5, ink))
                        const a0 = l === 0 ? PAD : along[l - 1]
                        const c0 =
                            l === 0
                                ? padStart + (inside / GRID) * PAD
                                : place(from, sizes[l])
                        const a1 = along[l] - (l === 2 ? 18 : 0)
                        const c1 = place(to, sizes[l + 1])
                        const middle = (a0 + a1) / 2
                        ctx.globalAlpha = 0.06 + 0.5 * strength
                        ctx.lineWidth = 0.75 + strength * 0.75
                        ctx.beginPath()
                        ctx.moveTo(...at(a0, c0))
                        ctx.bezierCurveTo(
                            ...at(middle, c0),
                            ...at(middle, c1),
                            ...at(a1, c1)
                        )
                        ctx.stroke()
                    }
                })
            }

            // Hidden nodes, each relative to the brightest in its layer
            for (let l = 1; l < sizes.length - 1; l++) {
                const max = Math.max(...activations[l], 1e-6)
                const radius = Math.min(4.5, (span / sizes[l]) * 0.46)
                activations[l].forEach((v, i) => {
                    const on = max > 0.01 ? v / max : 0
                    ctx.globalAlpha = 0.2 + 0.8 * on
                    ctx.beginPath()
                    ctx.arc(
                        ...at(along[l - 1], place(i, sizes[l])),
                        radius * (0.4 + 0.6 * on),
                        0,
                        Math.PI * 2
                    )
                    ctx.fill()
                })
            }

            // The answer
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            probs.forEach((p, digit) => {
                const chosen = digit === reading?.guess
                const across = place(digit, probs.length)
                ctx.globalAlpha = chosen ? 1 : 0.35 + 0.5 * p
                ctx.font = `${chosen ? 600 : 400} 14px ${font}`
                ctx.fillText(String(digit), ...at(end, across))
                if (p < 0.01) return
                ctx.font = `400 11px ${font}`
                ctx.globalAlpha = chosen ? 0.7 : 0.45
                ctx.fillText(
                    `${Math.round(p * 100)}%`,
                    ...at(end + (wide ? 28 : 20), across)
                )
            })

            if (wide) {
                ctx.font = `400 12px ${font}`
                ctx.globalAlpha = 0.5
                const y = height - 8
                ctx.fillText('784 pixels', PAD / 2, y)
                ctx.fillText('64 nodes', along[0], y)
                ctx.fillText('32 nodes', along[1], y)
                ctx.fillText('10 digits', end, y)
            }
            return moving
        },
        [reading]
    )

    return (
        <figure className="not-prose relative my-12 h-[540px] md:h-[372px]">
            <Canvas paint={paint} className="font-sans" />
            <div className="absolute left-1/2 w-[240px] -translate-x-1/2 md:top-[48px] md:left-0 md:translate-x-0">
                <Pad />
            </div>
        </figure>
    )
}
