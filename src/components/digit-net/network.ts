// Runs the network trained in the digit-net repo. The file format is described
// in its export.py: every array is int8, and value = int8 * scale.

interface ArrayEntry {
    offset: number
    shape: number[]
    scale: number
}

export interface Manifest {
    sizes: number[]
    snapshots: {
        step: number
        accuracy: number
        layers: { W: ArrayEntry; b: ArrayEntry }[]
    }[]
}

export interface Layer {
    W: Float32Array // nIn * nOut, row by row
    b: Float32Array
    nIn: number
    nOut: number
}

export function loadLayers(
    manifest: Manifest,
    weights: ArrayBuffer,
    snapshot: number
): Layer[] {
    const unpack = ({ offset, shape, scale }: ArrayEntry) => {
        const count = shape.reduce((a, b) => a * b, 1)
        return Float32Array.from(
            new Int8Array(weights, offset, count),
            (v) => v * scale
        )
    }
    return manifest.snapshots[snapshot].layers.map(({ W, b }) => ({
        W: unpack(W),
        b: unpack(b),
        nIn: W.shape[0],
        nOut: W.shape[1]
    }))
}

function softmax(z: Float32Array) {
    const max = Math.max(...z)
    const exp = z.map((v) => Math.exp(v - max))
    const sum = exp.reduce((a, b) => a + b, 0)
    return exp.map((v) => v / sum)
}

/** Returns [x, a1, a2, ..., probs], like forward() in network.py. */
export function forward(layers: Layer[], x: Float32Array): Float32Array[] {
    const activations = [x]
    layers.forEach(({ W, b, nIn, nOut }, l) => {
        const a = activations[l]
        const z = b.slice()
        for (let i = 0; i < nIn; i++) {
            if (a[i] === 0) continue
            for (let j = 0; j < nOut; j++) z[j] += a[i] * W[i * nOut + j]
        }
        activations.push(
            l === layers.length - 1 ? softmax(z) : z.map((v) => Math.max(v, 0))
        )
    })
    return activations
}

export interface Link {
    from: number // a pixel row or column (0-27) in the first layer, else a node
    to: number
    strength: number // 0-1
}

/** The `count` largest positive values, as [index, value / largest]. */
function top(values: number[], count: number): [number, number][] {
    const sorted = values
        .map((v, i): [number, number] => [i, v])
        .filter(([, v]) => v > 0)
        .sort((a, b) => b[1] - a[1])
        .slice(0, count)
    return sorted.map(([i, v]) => [i, v / sorted[0][1]])
}

const FAN_IN = [3, 3, 6] // links kept into each node, per layer

/**
 * Follow the guess back through the network, keeping only what pushed hardest
 * for it. Returns the links into each layer. Pixels are grouped by row or by
 * column, so the links can leave from the edge of the drawing.
 */
export function traceGuess(
    layers: Layer[],
    activations: Float32Array[],
    guess: number,
    pixelGroup: (pixel: number) => number
): Link[][] {
    const links: Link[][] = layers.map(() => [])
    let targets = new Map([[guess, 1]])
    for (let l = layers.length - 1; l >= 0; l--) {
        const { W, nIn, nOut } = layers[l]
        const a = activations[l]
        const next = new Map<number, number>()
        for (const [to, weight] of targets) {
            const push: number[] = Array(l === 0 ? 28 : nIn).fill(0)
            for (let i = 0; i < nIn; i++)
                push[l === 0 ? pixelGroup(i) : i] += a[i] * W[i * nOut + to]
            for (const [from, share] of top(push, FAN_IN[l])) {
                const strength = share * weight
                links[l].push({ from, to, strength })
                next.set(from, Math.max(next.get(from) ?? 0, strength))
            }
        }
        targets = next
    }
    return links
}
