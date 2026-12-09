import { useState } from 'react'
import { Link } from 'react-router-dom'
import { db, ativos, salvar, apagar } from '../lib/db'
import { useLive } from '../lib/hooks'
import { jornadaCsv } from '../lib/backup'
import { useAuth } from '../state/Auth'
import type { Goal, Journal } from '../lib/types'

const PERIODOS = [{ id: 7, r: '7 dias' }, { id: 30, r: '30 dias' }, { id: 90, r: '90 dias' }, { id: 0, r: 'Tudo' }]
const baixar = (nome: string, txt: string, tipo: string) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: tipo })); a.download = nome; a.click(); URL.revokeObjectURL(a.href) }
export default function Jornada() {
  const { user } = useAuth(); const [per, setPer] = useState(30)
  const checkins = useLive(() => db.checkins.toArray().then(ativos), []); const sessoes = useLive(() => db.sessions.toArray().then(ativos), [])
  const diario = useLive(() => db.journal_entries.toArray().then(ativos), []); const metas = useLive(() => db.goals.toArray().then(ativos), [])
  const [titulo, setTitulo] = useState(''); const [texto, setTexto] = useState(''); const [meta, setMeta] = useState('')
  const corte = per ? Date.now() - per * 864e5 : 0
  const quando = (s: string) => new Date(s).getTime()
  const feitas = sessoes.filter((s) => s.concluida_em && quando(s.concluida_em) >= corte)
  const linha = [
    ...checkins.filter((c) => quando(c.quando) >= corte).map((c) => ({ t: c.quando, k: 'Check-in', x: `energia ${c.energia}/5, conforto ${c.conforto}/5${c.humor ? `, ${c.humor}` : ''}${c.nota ? ` — ${c.nota}` : ''}` })),
    ...feitas.map((s) => ({ t: s.concluida_em!, k: 'Prática', x: `${s.titulo}, ${s.duracao_min} min${s.nota ? ` — ${s.nota}` : ''}` })),
    ...diario.filter((d) => quando(d.created_at) >= corte).map((d) => ({ t: d.created_at, k: 'Registro', x: `${d.titulo ? d.titulo + ': ' : ''}${d.texto}` })),
  ].sort((a, b) => b.t.localeCompare(a.t))
  // frequência semanal, descritiva: últimas 8 semanas
  const semanas = Array.from({ length: 8 }, (_, i) => { const fim = Date.now() - i * 7 * 864e5; const ini = fim - 7 * 864e5; return { rot: i === 0 ? 'esta' : `-${i}`, n: new Set(sessoes.filter((s) => s.concluida_em && quando(s.concluida_em) > ini && quando(s.concluida_em) <= fim).map((s) => s.concluida_em!.slice(0, 10))).size } }).reverse()
  // observação descritiva: dias com energia alta x prática no mesmo dia (nunca causal)
  const dias = new Map<string, number>(); checkins.forEach((c) => dias.set(c.quando.slice(0, 10), Math.max(dias.get(c.quando.slice(0, 10)) ?? 0, c.energia)))
  const diasPrat = new Set(sessoes.filter((s) => s.concluida_em).map((s) => s.concluida_em!.slice(0, 10)))
  const altos = [...dias].filter(([, e]) => e >= 4), altosComPratica = altos.filter(([d]) => diasPrat.has(d)).length
  async function addDiario() { if (!texto.trim()) return; await salvar<Journal>('journal_entries', { titulo, texto, vinculo_tipo: null, vinculo_slug: null } as never, user?.id); setTitulo(''); setTexto('') }
  async function addMeta() { if (!meta.trim()) return; await salvar<Goal>('goals', { titulo: meta.trim(), descricao: '', tipo: 'livre', status: 'ativo', inicio: new Date().toISOString().slice(0, 10), fim: null } as never, user?.id); setMeta('') }
  return (
    <div className="pagina">
      <p className="rotulo">nº 07 · jornada</p><h1>Jornada</h1><p style={{ maxWidth: '55ch' }}>Um olhar calmo sobre o que você registrou, sem notas nem comparações.</p>
      <div className="linha" role="group" aria-label="Período">{PERIODOS.map((p) => <button key={p.id} aria-pressed={per === p.id} className={per === p.id ? 'primario' : ''} onClick={() => setPer(p.id)}>{p.r}</button>)}
        <button onClick={async () => baixar('yogita-jornada.csv', await jornadaCsv(), 'text/csv')}>Exportar CSV</button></div>
      <div className="grade g2" style={{ marginTop: '1.5rem', alignItems: 'start' }}>
        <section className="cartao" aria-labelledby="fr"><h2 id="fr" style={{ fontSize: '1.3rem' }}>Frequência por semana</h2>
          <p className="suave">Dias com prática em cada uma das últimas 8 semanas.</p>
          <div role="img" aria-label={`Dias com prática por semana: ${semanas.map((s) => s.n).join(', ')}`} style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 110 }}>{semanas.map((s, i) => <div key={i} style={{ flex: 1, textAlign: 'center' }}><div style={{ height: s.n * 14 + 4, background: 'var(--chip-leaf)', borderRadius: 8, border: '1px solid var(--forest)' }} /><span className="num">{s.n}</span></div>)}</div>
          <p>{feitas.length ? `Neste período você registrou ${feitas.length} ${feitas.length === 1 ? 'prática' : 'práticas'}.` : 'Nada registrado neste período. Quando quiser, há uma prática curta no início.'}</p>
          {altos.length >= 3 && <p className="nota-lateral">Observação: em {altos.length} dias você registrou energia 4 ou 5, e em {altosComPratica} deles também houve prática. Isto descreve os seus registros e não indica que uma coisa cause a outra.</p>}</section>
        <section className="cartao" aria-labelledby="ob"><h2 id="ob" style={{ fontSize: '1.3rem' }}>Objetivos</h2>
          <div className="linha"><label className="sr-only" htmlFor="mm">Novo objetivo</label><input id="mm" value={meta} maxLength={200} onChange={(e) => setMeta(e.target.value)} placeholder="ex.: respirar com calma pela manhã" style={{ flex: 1 }} /><button onClick={addMeta}>Adicionar</button></div>
          {metas.length === 0 && <p className="suave">Objetivos aqui não têm prazo; funcionam como direções.</p>}
          {metas.map((g) => <div key={g.id} className="bloco" style={{ gridTemplateColumns: '1fr auto auto' }}><span>{g.titulo}</span>
            <select aria-label={`Estado de ${g.titulo}`} value={g.status} onChange={(e) => salvar<Goal>('goals', { id: g.id, status: e.target.value } as never, user?.id)}><option value="ativo">Em andamento</option><option value="pausado">Em pausa</option><option value="concluido">Vivido</option></select><button aria-label={`Excluir ${g.titulo}`} onClick={() => apagar('goals', g.id)}>✕</button></div>)}</section>
      </div>
      <section className="cartao" aria-labelledby="rg" style={{ marginTop: '1rem' }}><h2 id="rg" style={{ fontSize: '1.3rem' }}>Novo registro reflexivo</h2>
        <div className="campo"><label htmlFor="rt">Título (opcional)</label><input id="rt" value={titulo} maxLength={200} onChange={(e) => setTitulo(e.target.value)} /></div>
        <div className="campo"><label htmlFor="rx">O que você quer guardar?</label><textarea id="rx" rows={4} maxLength={20000} value={texto} onChange={(e) => setTexto(e.target.value)} /></div><button className="primario" onClick={addDiario}>Guardar registro</button></section>
      <section aria-labelledby="cr" style={{ marginTop: '2rem' }}><h2 id="cr" style={{ fontSize: '1.4rem' }}>Cronologia</h2>
        {linha.length === 0 ? <p className="suave">Seus check-ins, práticas e registros aparecerão aqui. <Link to="/hoje">Fazer um check-in</Link></p> : <ol style={{ listStyle: 'none', padding: 0 }}>{linha.map((l, i) => <li key={i} className="bloco" style={{ gridTemplateColumns: '110px 90px 1fr' }}><span className="num">{new Date(l.t).toLocaleDateString('pt-BR')}</span><span className="chip agua">{l.k}</span><span>{l.x}</span></li>)}</ol>}</section>
    </div>
  )
}
