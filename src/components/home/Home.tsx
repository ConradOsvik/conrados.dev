import { useState } from 'react'
import { DitherScreen } from '~/components/dither/DitherScreen'
import type { SceneName } from '~/components/dither/scenes'

interface Project {
    title: string
    description: string
    href: string
    scene: SceneName
}

const projects: Project[] = [
    {
        title: 'ACDC',
        description:
            'My bachelor project for SINTEF. A prototype that finds and outlines rust in photos, and learns from corrections.',
        href: 'https://github.com/ConradOsvik/ACDC',
        scene: 'rust'
    },
    {
        title: 'Photon',
        description:
            'The backend for TIHLDE, a student organization at NTNU. Built with a team.',
        href: 'https://github.com/TIHLDE/Photon',
        scene: 'waves'
    }
]

const writing = { key: 'w', label: 'Writing', href: '/writing' }
const links = [
    { key: 'g', label: 'GitHub', href: 'https://github.com/ConradOsvik' },
    { key: 'e', label: 'Email', href: 'mailto:conrad.tinius.osvik@gmail.com' }
]

function Key({ children }: { children: string }) {
    return (
        <span className="text-muted-foreground group-hover:text-foreground group-focus-visible:text-foreground font-mono transition-colors">
            [{children}]
        </span>
    )
}

export function Home({ hasPosts }: { hasPosts: boolean }) {
    const [scene, setScene] = useState<SceneName>('logo')

    return (
        <div className="mx-auto grid w-full max-w-(--page) gap-x-16 gap-y-10 px-6 py-8 lg:min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:px-10">
            <div className="mx-auto w-full max-w-[18rem] sm:max-w-[24rem] lg:order-none lg:col-start-2 lg:row-start-1 lg:max-w-none">
                <DitherScreen scene={scene} />
            </div>

            <main className="flex flex-col gap-10 lg:col-start-1 lg:row-start-1">
                <header className="flex flex-col gap-4">
                    <h1 className="font-pixel text-4xl leading-none sm:text-5xl">
                        Conrad Osvik
                    </h1>
                    <p className="text-muted-foreground max-w-[42ch] text-base leading-7">
                        Master&apos;s student in computer science at NTNU.
                    </p>
                </header>

                <ol className="-mx-3 flex flex-col">
                    {projects.map((project, i) => (
                        <li key={project.title}>
                            <a
                                href={project.href}
                                aria-keyshortcuts={String(i + 1)}
                                className="row group hover:bg-secondary focus-visible:bg-secondary grid grid-cols-[2.25rem_minmax(0,1fr)] px-3 py-2.5 text-sm leading-6"
                                onPointerEnter={() => setScene(project.scene)}
                                onPointerLeave={() => setScene('logo')}
                                onFocus={() => setScene(project.scene)}
                                onBlur={() => setScene('logo')}
                            >
                                <Key>{String(i + 1)}</Key>
                                <span>
                                    <span className="text-foreground block font-medium">
                                        {project.title}
                                    </span>
                                    <span className="text-muted-foreground block">
                                        {project.description}
                                    </span>
                                </span>
                            </a>
                        </li>
                    ))}
                </ol>

                <footer className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                    {(hasPosts ? [writing, ...links] : links).map(
                        ({ key, label, href }) => (
                            <a
                                key={key}
                                href={href}
                                aria-keyshortcuts={key}
                                className="group flex gap-2 py-1"
                            >
                                <Key>{key}</Key> {label}
                            </a>
                        )
                    )}
                    <button
                        type="button"
                        aria-keyshortcuts="t"
                        className="group flex cursor-pointer gap-2 py-1"
                        data-toggle-theme
                    >
                        <Key>t</Key> Theme
                    </button>
                </footer>
            </main>
        </div>
    )
}
