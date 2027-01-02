import type { SceneName } from '~/components/dither/scenes'

// Shown on the front page and in the command menu

interface Project {
    title: string
    description: string
    href: string
    scene: SceneName
}

export const projects: Project[] = [
    {
        title: 'ConnectZero',
        description:
            'Connect 4 against an AI that learned by playing against itself. Inspired by AlphaZero.',
        href: 'https://connect0.osvik.dev',
        scene: 'connect'
    },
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

export const email = 'conrad.tinius.osvik@gmail.com'
export const github = 'https://github.com/ConradOsvik'
