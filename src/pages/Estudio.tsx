import { useState } from 'react'
import { db, ativos, salvar, apagar } from '../lib/db'
import { useLive } from '../lib/hooks'
import { useCatalogo, useTecnicas } from '../lib/useConteudo'
import { semDiacriticos } from '../lib/content'
import { PraticarAgora } from '../components/PraticarAgora'
import { useAuth } from '../state/Auth'
import type { Block, BlocoTipo, Project, Routine, Session, WeeklyItem } from '../lib/types'

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
const ABAS = ['Montar', 'Semana', 'Rotinas', 'Histórico', 'Projetos'] as const
export default function Estudio() {
  const [aba, setAba] = useState<(typeof ABAS)[number]>('Montar')
  const [titulo, setTitulo] = useState(''); const [blocks, setBlocks] = useState<Block[]>([]); const [intens, setIntens] = useState(2); const [data, setData] = useState(''); const [editId, setEditId] = useState<string | undefined>()
  const [praticando, setPraticando] = useState(false); const { user } = useAuth()
  const { catalogo } = useCatalogo(); const tecnicas = useTecnicas()
  const sessoes = useLive(() => db.sessions.toArray().then(ativos), []); const rotinas = useLive(() => db.routines.toArray().then(ativos), [])
  const plano = useLive(() => db.weekly_plan.toArray().then(ativos), []); const projetos = useLive(() => db.projects.toArray().then(ativos), [])
  const dur = blocks.reduce((s, b) => s + b.minutos, 0)
  const nome = (b: Block) => b.tipo === 'repouso' ? 'Repouso' : b.tipo === 'asana' ? catalogo?.porSlug.get(b.slug)?.nome ?? b.slug : tecnicas.find((t) => t.slug === b.slug)?.nome ?? b.slug
  const mover = (i: number, d: number) => setBlocks((bs) => { const n = [...bs]; const j = i + d; if (j < 0 || j >= n.length) return bs; [n[i], n[j]] = [n[j], n[i]]; return n })
  const carregar = (s: { id?: string; titulo: string; blocks: Block[]; intensidade: number }, id?: string) => { setTitulo(s.titulo); setBlocks(s.blocks); setIntens(s.intensidade ?? 2); setEditId(id); setAba('Montar') }
  const limpar = () => { setTitulo(''); setBlocks([]); setEditId(undefined); setData('') }
  async function salvarSessao() { await salvar<Session>('sessions', { id: editId, titulo: titulo || 'Minha prática', tipo: 'planejada', data_planejada: data ? new Date(data).toISOString() : null, concluida_em: null, duracao_min: dur, intensidade: intens, nota: '', blocks } as never, user?.id); limpar() }
  async function salvarRotina() { await salvar<Routine>('routines', { titulo: titulo || 'Minha rotina', blocks, intensidade: intens, duracao_min: dur } as never, user?.id) }
  const planejadas = sessoes.filter((s) => !s.concluida_em); const feitas = sessoes.filter((s) => s.concluida_em).sort((a, b) => b.concluida_em!.localeCompare(a.concluida_em!))
  return (
    <div className="pagina">
      <p className="rotulo">nº 02 · estúdio de práticas</p><h1>Estúdio</h1>
      <div className="abas" role="tablist" aria-label="Estúdio">{ABAS.map((x) => <button key={x} role="tab" aria-selected={aba === x} onClick={() => setAba(x)}>{x}</button>)}</div>
      {aba === 'Montar' && (<div className="grade g2" style={{ alignItems: 'start' }}>
        <section className="cartao" aria-labelledby="mt"><h2 id="mt" style={{ fontSize: '1.4rem' }}>{editId ? 'Editando uma prática' : 'Nova prática'}</h2>
          <div className="campo"><label htmlFor="tt">Título</label><input id="tt" value={titulo} maxLength={200} onChange={(e) => setTitulo(e.target.value)} /></div>
          <div className="grade g2"><div className="campo"><label htmlFor="in">Intensidade (1 a 5)</label><input id="in" type="number" min={1} max={5} value={intens} onChange={(e) => setIntens(Math.max(1, Math.min(5, +e.target.value || 1)))} /></div>
            <div className="campo"><label htmlFor="dp">Planejar para (opcional)</label><input id="dp" type="datetime-local" value={data} onChange={(e) => setData(e.target.value)} /></div></div>
          {blocks.length === 0 ? <p className="suave">Adicione blocos ao lado: posturas, respiração, meditação ou repouso.</p> : blocks.map((b, i) => (
            <div className="bloco" key={i}><div><strong>{nome(b)}</strong> <span className="suave">· {b.tipo}</span><input aria-label={`Adaptação para ${nome(b)}`} placeholder="Adaptação (opcional)" value={b.adaptacao ?? ''} onChange={(e) => setBlocks((bs) => bs.map((x, k) => (k === i ? { ...x, adaptacao: e.target.value } : x)))} style={{ marginTop: 4 }} /></div>
              <label className="sr-only" htmlFor={`m${i}`}>Minutos</label><input id={`m${i}`} type="number" min={1} max={60} value={b.minutos} style={{ width: 70 }} onChange={(e) => setBlocks((bs) => bs.map((x, k) => (k === i ? { ...x, minutos: Math.max(1, Math.min(60, +e.target.value || 1)) } : x)))} />
              <div className="linha"><button aria-label={`Subir ${nome(b)}`} onClick={() => mover(i, -1)}>↑</button><button aria-label={`Descer ${nome(b)}`} onClick={() => mover(i, 1)}>↓</button><button aria-label={`Remover ${nome(b)}`} onClick={() => setBlocks((bs) => bs.filter((_, k) => k !== i))}>✕</button></div></div>))}
          <p>Duração: <strong>{dur} min</strong></p>
          <div className="linha"><button className="primario" disabled={!blocks.length} onClick={() => setPraticando(true)}>Praticar agora</button><button disabled={!blocks.length} onClick={salvarSessao}>Salvar</button><button disabled={!blocks.length} onClick={salvarRotina}>Salvar como rotina</button><button onClick={limpar}>Limpar</button></div></section>
        <Adicionar onAdd={(b) => setBlocks((bs) => [...bs, b])} />
      </div>)}
      {aba === 'Semana' && <Semana rotinas={rotinas} planejadas={planejadas} plano={plano} />}
      {aba === 'Rotinas' && <Rotinas rotinas={rotinas} onUsar={(r) => carregar({ titulo: r.titulo, blocks: r.blocks, intensidade: r.intensidade })} />}
      {aba === 'Histórico' && (<section className="cartao" aria-labelledby="hs"><h2 id="hs" style={{ fontSize: '1.4rem' }}>Histórico</h2>
        {[...planejadas.map((s) => ({ s, p: true })), ...feitas.map((s) => ({ s, p: false }))].length === 0 && <p className="suave">Quando você praticar, tudo ficará registrado aqui.</p>}
        {planejadas.map((s) => <Linha key={s.id} s={s} rotulo="planejada" onAbrir={() => carregar(s, s.id)} onDup={() => carregar({ ...s, titulo: s.titulo + ' (cópia)' })} onDel={() => apagar('sessions', s.id)} />)}
        {feitas.map((s) => <Linha key={s.id} s={s} rotulo={new Date(s.concluida_em!).toLocaleDateString('pt-BR')} onAbrir={() => carregar(s)} onDup={() => carregar({ ...s, titulo: s.titulo + ' (cópia)' })} />)}</section>)}
      {aba === 'Projetos' && <Projetos projetos={projetos} />}
      {praticando && <PraticarAgora titulo={titulo || 'Minha prática'} blocks={blocks} intensidade={intens} onFechar={() => setPraticando(false)} />}
    </div>
  )
}
function Linha({ s, rotulo, onAbrir, onDup, onDel }: { s: Session; rotulo: string; onAbrir(): void; onDup(): void; onDel?(): void }) {
  return <div className="bloco" style={{ gridTemplateColumns: '1fr auto' }}><div><strong>{s.titulo}</strong> <span className="suave">· {rotulo} · {s.duracao_min} min</span></div><div className="linha"><button onClick={onAbrir}>Reabrir</button><button onClick={onDup}>Duplicar</button>{onDel && <button onClick={onDel}>Excluir</button>}</div></div>
}
function Adicionar({ onAdd }: { onAdd(b: Block): void }) {
  const { catalogo } = useCatalogo(); const tecnicas = useTecnicas(); const [q, setQ] = useState('')
  const res = catalogo && q.trim() ? catalogo.busca.search(semDiacriticos(q)).slice(0, 8).map((r) => catalogo.porSlug.get(r.id)!) : []
  return (<section className="cartao" aria-labelledby="ad"><h2 id="ad" style={{ fontSize: '1.4rem' }}>Adicionar blocos</h2>
    <div className="campo"><label htmlFor="qa">Buscar postura</label><input id="qa" type="search" value={q} onChange={(e) => setQ(e.target.value)} /></div>
    <ul style={{ listStyle: 'none', padding: 0 }}>{res.map((a) => <li key={a.slug}><button style={{ width: '100%', justifyContent: 'space-between', marginBottom: 6 }} onClick={() => onAdd({ tipo: 'asana', slug: a.slug, minutos: 2 })}><span>{a.nome} <span className="suave">· {a.nome_pt}</span></span><span aria-hidden="true">＋</span></button></li>)}</ul>
    <div className="linha"><label className="sr-only" htmlFor="rs">Respiração</label>
      <select id="rs" defaultValue="" onChange={(e) => { const t = tecnicas.find((x) => x.slug === e.target.value); if (t) onAdd({ tipo: t.tipo === 'pranayama' ? 'respiracao' : 'meditacao', slug: t.slug, minutos: 3 }); e.target.value = '' }}>
        <option value="" disabled>＋ Respiração ou meditação</option>{tecnicas.filter((t) => !t.oculta_por_padrao).map((t) => <option key={t.slug} value={t.slug}>{t.nome}</option>)}</select>
      <button onClick={() => onAdd({ tipo: 'repouso' as BlocoTipo, slug: 'savasana', minutos: 3 })}>＋ Repouso</button></div></section>)
}
function Semana({ rotinas, planejadas, plano }: { rotinas: Routine[]; planejadas: Session[]; plano: WeeklyItem[] }) {
  const { user } = useAuth(); const [dia, setDia] = useState(1); const [livre, setLivre] = useState('')
  const add = (t: string, extra: Partial<WeeklyItem> = {}) => salvar<WeeklyItem>('weekly_plan', { dia, ordem: plano.filter((p) => p.dia === dia).length, titulo: t, session_id: null, routine_id: null, ...extra } as never, user?.id)
  return (<section className="cartao" aria-labelledby="wk"><h2 id="wk" style={{ fontSize: '1.4rem' }}>Semana</h2>
    <div className="grade g2">{DIAS.map((d, i) => <div key={d} className="bloco" style={{ display: 'block' }}><strong>{d}</strong>{plano.filter((p) => p.dia === i).map((p) => <div key={p.id} className="linha"><span>{p.titulo}</span><button aria-label={`Remover ${p.titulo} de ${d}`} onClick={() => apagar('weekly_plan', p.id)}>✕</button></div>)}{!plano.some((p) => p.dia === i) && <div className="suave">livre</div>}</div>)}</div>
    <div className="linha" style={{ marginTop: '1rem' }}><div><label htmlFor="dsel">Dia</label><select id="dsel" value={dia} onChange={(e) => setDia(+e.target.value)}>{DIAS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select></div>
      <div><label htmlFor="rsel">Rotina ou prática</label><select id="rsel" value="" onChange={(e) => { const [k, id] = e.target.value.split(':'); const t = k === 'r' ? rotinas.find((r) => r.id === id) : planejadas.find((s) => s.id === id); if (t) void add(t.titulo, k === 'r' ? { routine_id: id } : { session_id: id }) }}><option value="">Escolher…</option>{rotinas.map((r) => <option key={r.id} value={`r:${r.id}`}>{r.titulo}</option>)}{planejadas.map((s) => <option key={s.id} value={`s:${s.id}`}>{s.titulo}</option>)}</select></div>
      <div><label htmlFor="lv2">Ou um lembrete livre</label><input id="lv2" value={livre} maxLength={200} onChange={(e) => setLivre(e.target.value)} /></div><button disabled={!livre.trim()} onClick={() => { void add(livre.trim()); setLivre('') }}>Adicionar</button></div></section>)
}
function Rotinas({ rotinas, onUsar }: { rotinas: Routine[]; onUsar(r: Routine): void }) {
  const [maxMin, setMax] = useState(0); const [maxInt, setInt] = useState(0)
  const l = rotinas.filter((r) => (!maxMin || r.duracao_min <= maxMin) && (!maxInt || r.intensidade <= maxInt))
  return (<section className="cartao" aria-labelledby="rt"><h2 id="rt" style={{ fontSize: '1.4rem' }}>Suas rotinas</h2>
    <div className="linha"><div><label htmlFor="fm">Duração até</label><select id="fm" value={maxMin} onChange={(e) => setMax(+e.target.value)}><option value={0}>Qualquer</option><option value={10}>10 min</option><option value={20}>20 min</option><option value={40}>40 min</option></select></div>
      <div><label htmlFor="fi">Intensidade até</label><select id="fi" value={maxInt} onChange={(e) => setInt(+e.target.value)}><option value={0}>Qualquer</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</select></div></div>
    {rotinas.length === 0 ? <p className="suave">Nenhuma rotina por aqui ainda. Monte uma prática e use “Salvar como rotina” quando gostar do resultado.</p> : l.map((r) => <div key={r.id} className="bloco" style={{ gridTemplateColumns: '1fr auto' }}><div><strong>{r.titulo}</strong> <span className="suave">· {r.duracao_min} min · intensidade {r.intensidade}</span></div><div className="linha"><button onClick={() => onUsar(r)}>Usar</button><button onClick={() => apagar('routines', r.id)}>Excluir</button></div></div>)}</section>)
}
function Projetos({ projetos }: { projetos: Project[] }) {
  const { user } = useAuth(); const [t, setT] = useState(''); const [item, setItem] = useState<Record<string, string>>({})
  const upd = (p: Project, checklist: Project['checklist']) => salvar<Project>('projects', { id: p.id, checklist } as never, user?.id)
  return (<section className="cartao" aria-labelledby="pj"><h2 id="pj" style={{ fontSize: '1.4rem' }}>Projetos pessoais</h2>
    <div className="linha"><div className="campo" style={{ flex: 1 }}><label htmlFor="np">Novo projeto de estudo ou prática</label><input id="np" value={t} maxLength={200} onChange={(e) => setT(e.target.value)} /></div><button className="primario" disabled={!t.trim()} onClick={async () => { await salvar<Project>('projects', { titulo: t.trim(), descricao: '', checklist: [] } as never, user?.id); setT('') }}>Criar</button></div>
    {projetos.length === 0 && <p className="suave">Um projeto pode ser “estudar os oito membros” ou “explorar pranayama suave”, e não tem prazo.</p>}
    {projetos.map((p) => <div key={p.id} className="bloco" style={{ display: 'block' }}><div className="linha" style={{ justifyContent: 'space-between' }}><strong>{p.titulo}</strong><button onClick={() => apagar('projects', p.id)} aria-label={`Excluir ${p.titulo}`}>Excluir</button></div>
      {p.checklist.map((c, i) => <label key={i} style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}><input type="checkbox" style={{ width: 24, minHeight: 24 }} checked={c.feito} onChange={() => upd(p, p.checklist.map((x, k) => (k === i ? { ...x, feito: !x.feito } : x)))} />{c.texto}</label>)}
      <div className="linha"><label className="sr-only" htmlFor={`i${p.id}`}>Novo item</label><input id={`i${p.id}`} placeholder="Novo item" value={item[p.id] ?? ''} onChange={(e) => setItem({ ...item, [p.id]: e.target.value })} style={{ flex: 1 }} /><button onClick={() => { const v = (item[p.id] ?? '').trim(); if (v) { void upd(p, [...p.checklist, { texto: v, feito: false }]); setItem({ ...item, [p.id]: '' }) } }}>Adicionar</button></div></div>)}</section>)
}
