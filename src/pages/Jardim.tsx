import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useCatalogo } from '../lib/useConteudo'
import { semDiacriticos } from '../lib/content'
import { AsanaArt } from '../components/AsanaArt'
import type { Nivel } from '../lib/types'

export const ROTULO_NIVEL: Record<Nivel, string> = { base: 'Base', intermediaria: 'Intermediária', avancada: 'Avançada (estudo)', requer_instrucao: 'Com instrução (estudo)' }
export default function Jardim() {
  const { catalogo, erro } = useCatalogo(); const [q, setQ] = useState(''); const [fam, setFam] = useState(''); const [niv, setNiv] = useState(''); const [rest, setRest] = useState(false)
  const lista = useMemo(() => {
    if (!catalogo) return []
    let r = q.trim() ? catalogo.busca.search(semDiacriticos(q)).map((x) => catalogo.porSlug.get(x.id)!) : catalogo.asanas
    if (fam) r = r.filter((a) => a.familia === fam || a.familias_secundarias.includes(fam))
    if (niv) r = r.filter((a) => a.nivel === niv)
    if (rest) r = r.filter((a) => a.restaurativa)
    return r
  }, [catalogo, q, fam, niv, rest])
  if (erro) return <div className="pagina"><p className="aviso" role="alert">Não foi possível carregar o catálogo agora. Se você já abriu o app antes, ele deve funcionar offline.</p></div>
  return (
    <div className="pagina">
      <p className="rotulo">nº 03 · jardim de ásanas</p><h1>Jardim de ásanas</h1>
      <p style={{ maxWidth: '55ch' }}>Uma biblioteca para estudar as posturas. As avançadas aparecem como material de estudo.</p>
      <div className="cartao" role="search" style={{ marginBottom: '1.5rem' }}>
        <div className="campo"><label htmlFor="busca">Buscar por nome, português, apelido ou significado</label><input id="busca" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ex.: montanha, tadasana, cachorro" /></div>
        <div className="linha">
          <div><label htmlFor="fam">Família</label><select id="fam" value={fam} onChange={(e) => setFam(e.target.value)}><option value="">Todas</option>{catalogo?.familias.map((f) => <option key={f.id} value={f.id}>{f.nome} ({f.total})</option>)}</select></div>
          <div><label htmlFor="niv">Nível</label><select id="niv" value={niv} onChange={(e) => setNiv(e.target.value)}><option value="">Todos</option>{Object.entries(ROTULO_NIVEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
          <label style={{ display: 'flex', gap: '.5rem', alignItems: 'center', marginTop: '1.4rem' }}><input type="checkbox" style={{ width: 24, minHeight: 24 }} checked={rest} onChange={(e) => setRest(e.target.checked)} />Restaurativas e apoiadas</label>
        </div>
      </div>
      <p role="status" className="suave">{catalogo ? `${lista.length} de ${catalogo.asanas.length} posturas` : 'Carregando…'}</p>
      <ul className="grade" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 200px), 1fr))', listStyle: 'none', padding: 0 }}>
        {lista.slice(0, 80).map((a) => (<li key={a.slug}><Link className="card-asana" to={`/jardim/${a.slug}`}><AsanaArt a={a} /><div className="corpo"><h3>{a.nome}</h3><p className="suave" style={{ margin: '.2rem 0 .5rem', fontSize: '.95rem' }}>{a.nome_pt}</p><span className={`chip ${a.nivel === 'base' ? '' : a.nivel === 'intermediaria' ? 'agua' : 'malva'}`}>{ROTULO_NIVEL[a.nivel]}</span></div></Link></li>))}
      </ul>
      {lista.length > 80 && <p className="suave">Mostrando 80. Use a busca ou os filtros para ver as demais.</p>}
      {catalogo && !lista.length && <p>Nada encontrado. Experimente outro nome ou limpe os filtros.</p>}
    </div>
  )
}
