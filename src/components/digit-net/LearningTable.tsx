import { manifest, useDigit } from './store'

const { snapshots } = manifest

/** What the network made of your digit, from untrained to trained. */
export function LearningTable() {
    const { reading } = useDigit()

    return (
        <figure className="not-prose my-10">
            <table className="-mx-[3px] w-[calc(100%+6px)] table-fixed border-separate border-spacing-[3px] text-xs tabular-nums">
                <caption className="sr-only">
                    How sure the network is of each digit after more and more
                    training
                </caption>
                <thead>
                    <tr className="text-muted-foreground">
                        <th
                            scope="col"
                            className="w-[4.5rem] pb-1 text-start font-normal"
                        >
                            Nudges
                        </th>
                        {Array.from({ length: 10 }, (_, digit) => (
                            <th
                                key={digit}
                                scope="col"
                                className="pb-1 align-bottom font-normal"
                            >
                                {digit}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {snapshots.map(({ step }, row) => {
                        const probs = reading?.history[row]
                        return (
                            <tr key={step}>
                                <th
                                    scope="row"
                                    className="text-muted-foreground text-start font-normal"
                                >
                                    {step.toLocaleString('en')}
                                </th>
                                {Array.from({ length: 10 }, (_, digit) => {
                                    const p = probs?.[digit] ?? 0
                                    return (
                                        <td
                                            key={digit}
                                            className="bg-foreground/5 relative h-7 p-0"
                                            title={`${digit}: ${Math.round(p * 100)}%`}
                                        >
                                            <span
                                                className="bg-foreground absolute inset-0 transition-opacity duration-200 motion-reduce:transition-none"
                                                style={{ opacity: p }}
                                            />
                                            <span className="sr-only">
                                                {Math.round(p * 100)}%
                                            </span>
                                        </td>
                                    )
                                })}
                            </tr>
                        )
                    })}
                </tbody>
            </table>
        </figure>
    )
}
