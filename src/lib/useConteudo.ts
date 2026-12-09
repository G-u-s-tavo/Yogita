import { useEffect, useState } from 'react'
import { carregarCatalogo, carregarTecnicas, type Catalogo } from './content'
import type { Tecnica } from './types'
export function useCatalogo() { const [c, setC] = useState<Catalogo | null>(null); const [erro, setErro] = useState(false); useEffect(() => { carregarCatalogo().then(setC).catch(() => setErro(true)) }, []); return { catalogo: c, erro } }
export function useTecnicas() { const [t, setT] = useState<Tecnica[]>([]); useEffect(() => { carregarTecnicas().then(setT).catch(() => undefined) }, []); return t }
