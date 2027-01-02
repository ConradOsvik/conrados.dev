// 8 x 8 Bayer matrix: the order in which pixels switch on as it gets brighter
export const BAYER = Array.from({ length: 64 }, (_, i) => {
    const [x, y] = [i % 8, i >> 3]
    let value = 0
    for (let bit = 0; bit < 3; bit++) {
        const [bx, by] = [(x >> bit) & 1, (y >> bit) & 1]
        value |= (((bx ^ by) << 1) | by) << (2 * (2 - bit))
    }
    return (value + 0.5) / 64
})
