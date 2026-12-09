import fs from 'node:fs'
import type { Asana, Tecnica } from '../src/lib/types'
export const catalogo = (): Asana[] => JSON.parse(fs.readFileSync('public/content/asanas.json', 'utf8')).asanas
export const tecnicas = (): Tecnica[] => JSON.parse(fs.readFileSync('public/content/tecnicas.json', 'utf8'))
