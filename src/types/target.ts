export const targets = ['patch', 'minor', 'latest'] as const

type Target = (typeof targets)[number]

export default Target
