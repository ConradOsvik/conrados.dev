import { useSyncExternalStore } from 'react'
import {
    GRID,
    IDENTITY,
    mnistTransform,
    rasterize,
    type Point,
    type Stroke,
    type Transform
} from './drawing'
import manifestJson from './manifest.json'
import { forward, loadLayers, type Layer, type Manifest } from './network'
import samplesUrl from './samples.bin?url'
import weightsUrl from './weights.bin?url'

// One digit, shared by every widget on the page: draw it in one and the rest
// follow. Astro islands don't share React context, but they do share modules.

export const manifest: Manifest = manifestJson

export interface Reading {
    pixels: Float32Array // as drawn
    transform: Transform // from the drawing to what the network sees
    activations: Float32Array[] // of the fully trained network
    history: Float32Array[] // the answer at every training snapshot
    guess: number
}

interface State {
    status: 'loading' | 'ready' | 'failed'
    reading: Reading | null
    isExample: boolean
}

const initial: State = { status: 'loading', reading: null, isExample: false }
let state = initial
let strokes: Stroke[] = []
let networks: Layer[][] = []
let samples = new Uint8Array()
let started = false
const listeners = new Set<() => void>()

function set(next: Partial<State>) {
    state = { ...state, ...next }
    listeners.forEach((listener) => listener())
}

function read(pixels: Float32Array, x: Float32Array, transform: Transform) {
    const runs = networks.map((layers) => forward(layers, x))
    const activations = runs[runs.length - 1]
    const probs = activations[activations.length - 1]
    const reading: Reading = {
        pixels,
        transform,
        activations,
        history: runs.map((run) => run[run.length - 1]),
        guess: probs.indexOf(Math.max(...probs))
    }
    return reading
}

function readStrokes() {
    const transform = mnistTransform(strokes)
    set({
        reading: read(
            rasterize(strokes),
            rasterize(strokes, transform),
            transform
        ),
        isExample: false
    })
}

export function startStroke(point: Point) {
    if (state.status !== 'ready') return
    if (state.isExample) strokes = []
    strokes.push([point])
    readStrokes()
}

export function extendStroke(points: Point[]) {
    const stroke = strokes.at(-1)
    if (!stroke) return
    stroke.push(...points)
    readStrokes()
}

export function clearDrawing() {
    strokes = []
    set({ reading: null, isExample: false })
}

export function showExample(digit: number) {
    if (!networks.length) return
    const size = GRID * GRID
    const x = Float32Array.from(
        samples.subarray(digit * size, (digit + 1) * size),
        (v) => v / 255
    )
    strokes = []
    set({ reading: read(x, x, IDENTITY), isExample: true })
}

async function load(url: string) {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`${url}: ${response.status}`)
    return response.arrayBuffer()
}

async function start() {
    try {
        const [weights, digits] = await Promise.all([
            load(weightsUrl),
            load(samplesUrl)
        ])
        networks = manifest.snapshots.map((_, i) =>
            loadLayers(manifest, weights, i)
        )
        samples = new Uint8Array(digits)
        set({ status: 'ready' })
        showExample(3)
    } catch {
        set({ status: 'failed' })
    }
}

function subscribe(listener: () => void) {
    listeners.add(listener)
    if (!started) {
        started = true
        void start()
    }
    return () => void listeners.delete(listener)
}

export const trainedLayers = () => networks[networks.length - 1]

export const useDigit = () =>
    useSyncExternalStore(
        subscribe,
        () => state,
        () => initial
    )
