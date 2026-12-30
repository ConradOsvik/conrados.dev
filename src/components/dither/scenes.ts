import { GRID, rasterize, type Stroke } from '~/components/digit-net/drawing'

/** How much ink a point gets, from 0 to 1, or null where there is nothing. */
export type Shade = (x: number, y: number) => number | null

export interface Light {
    x: number // -1 to 1, where the pointer is
    y: number
    at: [x: number, y: number] | null // where the pointer is in the scene
}

/**
 * Called once per frame. y runs from -1 to 1, pointing down. x does too on a
 * square screen, and goes further out on a wide one.
 */
export type Scene = (time: number, light: Light) => Shade

/** Shading for round things: the most ink on the side facing the pointer. */
function lit(nx: number, ny: number, nz: number, light: Light) {
    const length = Math.hypot(light.x, light.y, 0.7)
    const facing = (nx * light.x + ny * light.y + nz * 0.7) / length
    const diffuse = Math.max(0, facing)
    return Math.min(1, 0.04 + 0.75 * diffuse + 0.4 * diffuse ** 12)
}

function ball(
    x: number,
    y: number,
    cx: number,
    cy: number,
    r: number,
    light: Light
) {
    const nx = (x - cx) / r
    const ny = (y - cy) / r
    const d = nx * nx + ny * ny
    return d > 1 ? null : lit(nx, ny, Math.sqrt(1 - d), light)
}

/** The logo as a solid object. The dot looks at the pointer. */
const logo: Scene = (_, light) => {
    const reach = Math.min(1, 1 / Math.max(1e-6, Math.hypot(light.x, light.y)))
    const cx = light.x * reach * 0.13
    const cy = light.y * reach * 0.13
    return (x, y) => {
        const dot = ball(x, y, cx, cy, 0.42, light)
        if (dot !== null) return dot
        const d = Math.hypot(x, y)
        const q = (d - 0.78) / 0.13
        if (Math.abs(q) > 1 || Math.abs(Math.atan2(y, x)) < Math.PI / 6)
            return null
        return lit((x / d) * q, (y / d) * q, Math.sqrt(1 - q * q), light)
    }
}

/** A tree being searched level by level. */
const NODES = [
    [0, -0.68],
    [-0.45, -0.08],
    [0.45, -0.08],
    [-0.69, 0.55],
    [-0.23, 0.55],
    [0.23, 0.55],
    [0.69, 0.55]
]
const tree: Scene = (time, light) => {
    const visited = (time * 1.6) % (NODES.length + 2)
    return (x, y) => {
        for (let i = 0; i < NODES.length; i++) {
            const shade = ball(x, y, NODES[i][0], NODES[i][1], 0.17, light)
            if (shade !== null) return i < visited ? shade : shade * 0.25
        }
        for (let i = 1; i < NODES.length; i++) {
            const [ax, ay] = NODES[(i - 1) >> 1]
            const [bx, by] = NODES[i]
            const t = (y - ay) / (by - ay)
            if (t < 0 || t > 1) continue
            if (Math.abs(x - ax - t * (bx - ax)) < 0.02)
                return i < visited ? 0.8 : 0.25
        }
        return null
    }
}

/** A digit being drawn, in the same pixels as the network sees. */
const THREE: Stroke = []
for (let i = 0; i <= 40; i++) {
    const upper = i <= 20
    const a =
        ((upper ? -140 + i * 11.5 : -90 + (i - 20) * 11.5) * Math.PI) / 180
    const r = upper ? 4.6 : 5.6
    THREE.push([13.5 + Math.cos(a) * r, (upper ? 8.9 : 19.1) + Math.sin(a) * r])
}
const digit: Scene = (time) => {
    const drawn = Math.min(1, (time % 4) / 1.8)
    const count = Math.max(1, Math.round(drawn * THREE.length))
    const pixels = rasterize([THREE.slice(0, count)])
    return (x, y) => {
        const px = Math.floor(((x + 1) / 2) * GRID)
        const py = Math.floor(((y + 1) / 2) * GRID)
        return pixels[py * GRID + px] || null
    }
}

/** A player and the delayed copies the network has of it. */
const netcode: Scene = (time, light) => {
    const at = (t: number): [number, number] => [
        Math.sin(t * 1.3) * 0.68,
        0.5 - Math.abs(Math.sin(t * 2.6)) * 0.95
    ]
    const trail = [0, 1, 2, 3, 4].map((i) => at(time - i * 0.11))
    return (x, y) => {
        for (let i = 0; i < trail.length; i++) {
            const shade = ball(x, y, trail[i][0], trail[i][1], 0.24, light)
            if (shade !== null) return shade * (i === 0 ? 1 : 0.4 - i * 0.075)
        }
        return y > 0.78 && y < 0.82 ? 0.5 : null
    }
}

function hash(x: number, y: number) {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
    return s - Math.floor(s)
}
function noise(x: number, y: number) {
    const [ix, iy] = [Math.floor(x), Math.floor(y)]
    const [fx, fy] = [x - ix, y - iy].map((v) => v * v * (3 - 2 * v))
    const top = hash(ix, iy) * (1 - fx) + hash(ix + 1, iy) * fx
    const bottom = hash(ix, iy + 1) * (1 - fx) + hash(ix + 1, iy + 1) * fx
    return top * (1 - fy) + bottom * fy
}

/** Rust spreading over a steel plate. */
const rust: Scene = (time, light) => {
    const spread = 0.62 - 0.22 * (0.5 - 0.5 * Math.cos(time * 0.7))
    return (x, y) => {
        if (Math.max(Math.abs(x), Math.abs(y)) > 0.8) return null
        const n = noise(x * 3 + 9, y * 3 + 4) * 0.7 + noise(x * 9, y * 9) * 0.3
        const steel = 0.72 + 0.2 * (x * light.x + y * light.y)
        return n > spread ? Math.max(0.05, 0.3 - (n - spread) * 1.6) : steel
    }
}

/** Grades, A to F. */
const GRADES = [0.42, 0.78, 1, 0.7, 0.36, 0.22]
const grades: Scene = (time) => (x, y) => {
    const column = ((x + 0.84) / 1.68) * GRADES.length
    const i = Math.floor(column)
    if (i < 0 || i >= GRADES.length || column - i < 0.1 || column - i > 0.9)
        return null
    const top = 0.75 - GRADES[i] * 1.4 * (0.94 + 0.06 * Math.sin(time * 2 + i))
    return y < top || y > 0.75 ? null : 0.95 - ((y - top) / 1.5) * 0.85
}

/** Light through two slits. */
const waves: Scene = (time) => (x, y) => {
    const fade = 1 - Math.hypot(x, y) / 0.95
    if (fade <= 0) return null
    const a = Math.hypot(x + 0.95, y - 0.3)
    const b = Math.hypot(x + 0.95, y + 0.3)
    const sum = Math.cos(a * 26 - time * 4) + Math.cos(b * 26 - time * 4)
    return ((sum * sum) / 4) * Math.min(1, fade * 3)
}

/** A game of four in a row, won on the diagonal. Players take turns. */
const DROPS = [3, 4, 3, 3, 4, 5, 4, 5, 2, 5, 5]
const LINE = [8, 2, 6, 10] // the drops that make the winning four, in order
const TURN = 0.4 // seconds
const PITCH = 0.27
const LANDED = DROPS.map((column, i) => {
    const below = DROPS.slice(0, i).filter((c) => c === column).length
    return [(column - 3) * PITCH, (2.5 - below) * PITCH]
})
const connect: Scene = (time, light) => {
    const now = time % (DROPS.length * TURN + 2.4)
    const won = now > DROPS.length * TURN
    // The line through the winning four, drawn from the first to the last
    const drawn = Math.min(1, (now - DROPS.length * TURN) / 0.4)
    const [ax, ay] = LANDED[LINE[0]]
    const [bx, by] = LANDED[LINE[3]]
    const discs = LANDED.slice(0, Math.floor(now / TURN) + 1).map(
        ([x, y], i) => [x, Math.min(y, 24 * (now - i * TURN) ** 2 - 1.1)]
    )
    return (x, y) => {
        if (won) {
            const along = (x - ax + ay - y) / (bx - ax + ay - by)
            const across = Math.abs(x - ax + y - ay) / Math.SQRT2
            if (along > 0 && along < drawn && across < 0.04) return 1
        }
        for (let i = 0; i < discs.length; i++) {
            const [cx, cy] = discs[i]
            const d = Math.hypot(x - cx, y - cy)
            if (d > 0.118) continue
            if (won && LINE.includes(i)) return 1
            const faded = won ? 0.2 : 1
            // The second player has rings
            if (i % 2) return d > 0.07 ? 0.8 * faded : null
            const shade = ball(x, y, cx, cy, 0.118, light) ?? 0
            return (0.4 + 0.6 * shade) * faded
        }
        const column = Math.round(x / PITCH)
        const row = Math.round(y / PITCH - 0.5) + 0.5
        if (Math.abs(column) > 3 || Math.abs(row) > 2.5) return null
        const dx = Math.abs(x - column * PITCH)
        const dy = Math.abs(y - row * PITCH)
        return Math.max(dx, dy) < 0.018 ? 1 : null
    }
}

/** A row of balls, all lit by one lamp: the pointer. For wide screens. */
const BALLS = [-3.44, -1.72, 0, 1.72, 3.44]
const balls: Scene = (time, { at }) => {
    const [lx, ly] = at ?? [Math.sin(time * 0.5) * 4, -0.7]
    const lights = BALLS.map((cx) => ({
        x: (lx - cx) * 0.7,
        y: ly * 0.7,
        at: null
    }))
    return (x, y) => {
        const i = Math.round(x / 1.72) + 2
        return i in BALLS ? ball(x, y, BALLS[i], 0, 0.76, lights[i]) : null
    }
}

export const scenes = {
    logo,
    tree,
    digit,
    netcode,
    rust,
    grades,
    waves,
    connect,
    balls
} satisfies Record<string, Scene>

export type SceneName = keyof typeof scenes
