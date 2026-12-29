import { Pad } from './Pad'
import { useDigit } from './store'

/** Your handwriting on the left, the same digit set in type on the right. */
export function DigitReader() {
    const { reading } = useDigit()
    const probs = reading?.history.at(-1)
    const sure = reading && probs ? Math.round(probs[reading.guess] * 100) : 0

    return (
        <figure className="not-prose my-10 grid gap-6 sm:grid-cols-2">
            <Pad />
            <div
                role="status"
                className="relative flex flex-col items-center justify-center gap-2"
            >
                <span
                    className={`font-pixel text-[9rem] leading-none sm:text-[17rem] ${reading ? 'text-foreground' : 'text-foreground/10'}`}
                >
                    {reading ? reading.guess : '?'}
                </span>
                <span className="text-muted-foreground text-xs sm:absolute sm:inset-x-0 sm:bottom-3 sm:text-center">
                    {reading ? `${sure}% sure` : ' '}
                </span>
            </div>
        </figure>
    )
}
