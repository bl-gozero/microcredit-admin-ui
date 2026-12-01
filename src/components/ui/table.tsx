import { element } from './element'

export const Table = element('table', 'w-full text-sm')
export const TableBody = element('tbody', 'divide-y')
export const TableHeader = element('thead', 'border-b')
export const TableRow = element('tr', 'transition-colors hover:bg-muted/50')
export const TableHead = element('th', 'h-10 px-3 text-left font-medium whitespace-nowrap text-muted-foreground')
export const TableCell = element('td', 'p-3 align-middle whitespace-nowrap')
