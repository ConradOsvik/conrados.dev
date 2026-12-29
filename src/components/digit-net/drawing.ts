// Strokes are lists of points in grid units, where the grid is 28 x 28.

export const GRID = 28

export type Point = [x: number, y: number]
export type Stroke = Point[]

/** Where a drawing ended up after centering: p -> p * scale + (dx, dy). */
export interface Transform {
    scale: number
    dx: number
    dy: number
}

export const IDENTITY: Transform = { scale: 1, dx: 0, dy: 0 }

const BRUSH = 0.7 // solid radius
const SOFT = 1 // fades out over this distance

function distanceToSegment(x: number, y: number, a: Point, b: Point) {
    const vx = b[0] - a[0]
    const vy = b[1] - a[1]
    const length = vx * vx + vy * vy
    const t = length
        ? Math.min(1, Math.max(0, ((x - a[0]) * vx + (y - a[1]) * vy) / length))
        : 0
    return Math.hypot(x - a[0] - t * vx, y - a[1] - t * vy)
}

/** Turn strokes into 784 pixels from 0 to 1. */
export function rasterize(strokes: Stroke[], t = IDENTITY): Float32Array {
    const pixels = new Float32Array(GRID * GRID)
    const move = ([x, y]: Point): Point => [
        x * t.scale + t.dx,
        y * t.scale + t.dy
    ]
    const reach = BRUSH + SOFT
    const clamp = (v: number) => Math.min(GRID - 1, Math.max(0, v))
    for (const stroke of strokes) {
        const points = stroke.map(move)
        for (let i = 0; i < points.length; i++) {
            const a = points[Math.max(0, i - 1)]
            const b = points[i]
            const x0 = clamp(Math.floor(Math.min(a[0], b[0]) - reach))
            const x1 = clamp(Math.ceil(Math.max(a[0], b[0]) + reach))
            const y0 = clamp(Math.floor(Math.min(a[1], b[1]) - reach))
            const y1 = clamp(Math.ceil(Math.max(a[1], b[1]) + reach))
            for (let y = y0; y <= y1; y++) {
                for (let x = x0; x <= x1; x++) {
                    const d = distanceToSegment(x + 0.5, y + 0.5, a, b)
                    const value = Math.min(1, Math.max(0, (reach - d) / SOFT))
                    const p = y * GRID + x
                    if (value > pixels[p]) pixels[p] = value
                }
            }
        }
    }
    return pixels
}

/**
 * MNIST digits are scaled to fit a 20 x 20 box and centered by their center of
 * mass. The network only knows digits like that, so drawings get the same.
 */
export function mnistTransform(strokes: Stroke[]): Transform {
    const points = strokes.flat()
    if (!points.length) return IDENTITY
    const xs = points.map((p) => p[0])
    const ys = points.map((p) => p[1])
    const [left, right] = [Math.min(...xs), Math.max(...xs)]
    const [top, bottom] = [Math.min(...ys), Math.max(...ys)]
    const size = Math.max(right - left, bottom - top, 1)
    // Cap the zoom so a dot doesn't become a blob
    const scale = Math.min((20 - 2 * BRUSH - SOFT) / size, 4)
    const fitted = {
        scale,
        dx: GRID / 2 - ((left + right) / 2) * scale,
        dy: GRID / 2 - ((top + bottom) / 2) * scale
    }

    let mass = 0
    let mx = 0
    let my = 0
    rasterize(strokes, fitted).forEach((v, p) => {
        mass += v
        mx += v * ((p % GRID) + 0.5)
        my += v * (Math.floor(p / GRID) + 0.5)
    })
    if (!mass) return fitted
    return {
        scale,
        dx: fitted.dx + GRID / 2 - mx / mass,
        dy: fitted.dy + GRID / 2 - my / mass
    }
}
