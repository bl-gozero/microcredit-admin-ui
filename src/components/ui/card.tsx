import { element } from './element'

export const Card = element('section', 'flex flex-col gap-4 rounded-xl border bg-card py-4 text-sm')
export const CardHeader = element('div', 'grid gap-1 px-5')
export const CardTitle = element('h2', 'text-base font-medium')
export const CardDescription = element('p', 'text-sm text-muted-foreground')
export const CardContent = element('div', 'px-5')
export const CardFooter = element('div', 'flex items-center border-t px-4 pt-4')
