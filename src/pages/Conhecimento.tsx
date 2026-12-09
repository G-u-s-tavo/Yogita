import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { carregarCapitulo, carregarGlossario, carregarIndiceConhecimento, type CapIndice, type Capitulo, type Termo, semDiacriticos } from '../lib/content'
import { Inline } from '../components/Inline'
import { db, ativos, salvar, apagar } from '../lib/db'
import { useLive } from '../lib/hooks'
import { useAuth } from '../state/Auth'
import type { Favorite } from '../lib/types'

const GRUPOS: Record<string, string> = { historia: 'História', filosofia: 'Filosofia', caminhos: 'Caminhos e estilos', 'corpo-sutil': 'Corpo sutil', 'mantras-mudras': 'Mantras, mudras e bandhas', respiracao: 'Respiração', beneficios: 'Benefícios', meditacao: 'Meditação', praticas: 'Práticas e rituais', cotidiano: 'Vida cotidiana', plano: 'Plano de estudos', cuidados: 'Cuidados', referencias: 'Referências' }
export default function Conhecimento() {
  const [idx, setIdx] = useState<CapIndice[]>([]); const [gl, setGl] = useState<Termo[]>([]); const [q, setQ] = useState('')
  const lidos = useLive(() => db.favorites.toArray().then((f) => new Set(ativos(f).filter((x) => x.item_type === 'lido').map((x) => x.item_slug))), new Set<string>())
  useEffect(() => { carregarIndiceConhecimento().then(setIdx); carregarGlossario().then(setGl) }, [])
  const termos = useMemo(() => (q.trim() ? gl.filter((t) => semDiacriticos(t.termo + ' ' + t.definicao).includes(semDiacriticos(q))) : []), [gl, q])
  return (
    <div className="pagina">
      <p className="rotulo">nº 06 · conhecimento</p><h1>Conhecimento</h1><p style={{ maxWidth: '55ch' }}>Capítulos para ler no seu ritmo. Você pode marcar como lido, se quiser.</p>
      <div className="campo cartao"><label htmlFor="g">Buscar no glossário</label><input id="g" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ex.: prana, dharana, koshas" />
        {q && <dl>{termos.slice(0, 12).map((t) => <div key={t.slug}><dt style={{ fontWeight: 700 }}>{t.termo}</dt><dd style={{ margin: '0 0 .6rem' }}>{t.definicao} <Link to={`/conhecimento/${t.capitulo}`}>Ler o capítulo</Link></dd></div>)}{!termos.length && <p>Nenhum termo encontrado.</p>}</dl>}</div>
      <ol className="grade g2" style={{ listStyle: 'none', padding: 0, marginTop: '1.5rem' }}>{idx.map((c) => <li key={c.slug}><Link to={`/conhecimento/${c.slug}`} className="card-asana" style={{ padding: '1.2rem' }}><p className="num">nº {String(c.numero).padStart(2, '0')} · {GRUPOS[c.grupo]}</p><h3 style={{ margin: 0 }}>{c.titulo}</h3>{lidos.has(c.slug) && <p className="chip agua" style={{ marginTop: '.5rem' }}>Lido</p>}</Link></li>)}</ol>
    </div>
  )
}
export function CapituloPagina() {
  const { slug } = useParams(); const [c, setC] = useState<Capitulo | null>(null); const [erro, setErro] = useState(false); const { user } = useAuth()
  const lido = useLive(() => db.favorites.toArray().then((f) => ativos(f).find((x) => x.item_type === 'lido' && x.item_slug === slug)), undefined, [slug])
  useEffect(() => { setC(null); setErro(false); carregarCapitulo(slug!).then(setC).catch(() => setErro(true)) }, [slug])
  if (erro) return <div className="pagina"><p className="aviso" role="alert">Capítulo indisponível. <Link to="/conhecimento">Voltar</Link></p></div>
  if (!c) return <div className="pagina"><p role="status">Carregando…</p></div>
  const h3s = c.blocos.filter((b) => b.t === 'h3') as { x: string }[]
  const marcar = async () => { if (lido) await apagar('favorites', lido.id); else await salvar<Favorite>('favorites', { item_type: 'lido', item_slug: c.slug } as never, user?.id) }
  return (
    <div className="pagina"><p><Link to="/conhecimento">← Conhecimento</Link></p>
      <div className="com-indice">
        <nav className="indice" aria-label="Neste capítulo"><p className="rotulo">neste capítulo</p><ul style={{ listStyle: 'none', padding: 0 }}>{h3s.map((h, i) => <li key={i}><a href={`#s${i}`} onClick={(e) => { e.preventDefault(); document.getElementById(`s${i}`)?.scrollIntoView() }}>{h.x}</a></li>)}</ul></nav>
        <article className="leitura"><p className="num">nº {String(c.numero).padStart(2, '0')} · {GRUPOS[c.grupo]}</p><h1 style={{ fontSize: 'clamp(2rem,5vw,3.4rem)' }}>{c.titulo}</h1>
          {c.blocos.map((b, i) => {
            if (b.t === 'h3') return <h3 key={i} id={`s${h3s.findIndex((h) => h.x === b.x)}`}>{b.x}</h3>
            if (b.t === 'p') return <p key={i}><Inline x={b.x} /></p>
            if (b.t === 'nota') return <p key={i} className="nota-lateral"><Inline x={b.x} /></p>
            if (b.t === 'ol') return <ol key={i}>{b.itens.map((x, k) => <li key={k}><Inline x={x} /></li>)}</ol>
            if (b.t === 'check') return <ul key={i} style={{ listStyle: 'none', padding: 0 }}>{b.itens.map((x, k) => <li key={k}>☐ <Inline x={x} /></li>)}</ul>
            return <ul key={i}>{(b as { itens: string[] }).itens.map((x: string, k: number) => <li key={k}><Inline x={x} /></li>)}</ul>
          })}
          {c.nota_cultural && <aside className="nota-lateral">{c.nota_cultural.texto} <a href={c.nota_cultural.url} rel="noopener noreferrer">fonte</a></aside>}
          <p className="suave" style={{ fontSize: '.95rem' }}>Fonte: {c.fontes.map((f) => f.titulo).join('; ')}. Chakras, kundalini e correspondências energéticas são leituras simbólicas e contemplativas.</p>
          <div className="linha"><button aria-pressed={!!lido} onClick={marcar}>{lido ? '✓ Marcado como lido' : 'Marcar como lido'}</button><Link className="btn" to="/estudio">Ligar a uma prática</Link></div></article>
      </div></div>
  )
}
