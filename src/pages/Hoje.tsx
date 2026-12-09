import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { db, ativos, salvar } from '../lib/db'
import { useLive } from '../lib/hooks'
import { recomendar, INTENCOES, type Intencao } from '../lib/recommend'
import { useCatalogo, useTecnicas } from '../lib/useConteudo'
import { CheckinForm } from '../components/Checkin'
import { PraticarAgora } from '../components/PraticarAgora'
import { usePerfil } from '../state/Perfil'
import { useAuth } from '../state/Auth'
import type { Session } from '../lib/types'

const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']
export default function Hoje() {
  const { prefs, perfil } = usePerfil(); const { user } = useAuth(); const nav = useNavigate()
  const { catalogo } = useCatalogo(); const tecnicas = useTecnicas()
  const [intencao, setIntencao] = useState<Intencao | null>(null); const [variante, setVariante] = useState(0); const [praticando, setPraticando] = useState(false); const [oculta, setOculta] = useState(false)
  const sessoes = useLive(() => db.sessions.toArray().then(ativos), [])
  const checkins = useLive(() => db.checkins.orderBy('quando').reverse().limit(1).toArray(), [])
  const favs = useLive(() => db.favorites.toArray().then((f) => ativos(f).filter((x) => x.item_type === 'asana').map((x) => x.item_slug)), [])
  const plano = useLive(() => db.weekly_plan.toArray().then(ativos), [])
  const hojeStr = new Date().toISOString().slice(0, 10)
  const ultimo = checkins[0] && checkins[0].quando.slice(0, 10) === hojeStr ? checkins[0] : undefined
  const feitas = sessoes.filter((s) => s.concluida_em).sort((a, b) => (b.concluida_em ?? '').localeCompare(a.concluida_em ?? ''))
  const sug = useMemo(() => catalogo && tecnicas.length ? recomendar({ intencao, energia: ultimo?.energia, conforto: ultimo?.conforto, prefs, historico: feitas, favoritos: favs, catalogo: catalogo.asanas, tecnicas, variante }) : null,
    [catalogo, tecnicas, intencao, ultimo?.id, prefs.duracao, prefs.intensidade, prefs.areas_atencao.join(), variante, feitas.length, favs.join()]) // eslint-disable-line react-hooks/exhaustive-deps
  const diasMes = new Set(feitas.filter((s) => s.concluida_em!.slice(0, 7) === hojeStr.slice(0, 7)).map((s) => s.concluida_em!.slice(0, 10))).size
  const h = new Date().getHours(); const saud = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'
  const semana = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - d.getDay() + i); return d })
  async function guardar() { if (!sug) return; await salvar<Session>('sessions', { titulo: sug.session.titulo, tipo: 'planejada', data_planejada: new Date().toISOString(), concluida_em: null, duracao_min: sug.session.duracao_min, intensidade: sug.session.intensidade, nota: '', blocks: sug.session.blocks } as never, user?.id); nav('/estudio') }
  const nomeDe = (slug: string, tipo: string) => tipo === 'repouso' ? 'Repouso' : tipo === 'asana' ? catalogo?.porSlug.get(slug)?.nome ?? slug : tecnicas.find((t) => t.slug === slug)?.nome ?? slug
  return (
    <div className="pagina">
      <p className="rotulo">{new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <h1 style={{ fontSize: 'clamp(2rem,5vw,3.2rem)' }}>{saud}{perfil?.nome ? `, ${perfil.nome}` : ''}.</h1>
      {!(perfil?.onboarding as { feito?: boolean } | undefined)?.feito && <p className="aviso">Quer que as sugestões combinem mais com você? <Link to="/boas-vindas">Responder 3 perguntas rápidas</Link> (opcional).</p>}
      <div className="grade g2" style={{ alignItems: 'start' }}>
        <section className="cartao meditacao-fundo recorte" aria-labelledby="sug" style={{ padding: '2rem 1.5rem' }}>
          <p className="rotulo" style={{ color: 'var(--ink)' }}>sugestão do dia</p><h2 id="sug">{sug && !oculta ? sug.session.titulo : 'Quando quiser'}</h2>
          <div className="linha" role="group" aria-label="Intenção" style={{ marginBottom: '1rem' }}>
            {INTENCOES.map((i) => <button key={i.id} aria-pressed={intencao === i.id} className={`chip ${intencao === i.id ? 'malva' : ''}`} style={{ minHeight: 44, border: '2px solid var(--forest)', background: intencao === i.id ? 'var(--forest)' : 'var(--linen)', color: intencao === i.id ? 'var(--linen)' : 'var(--ink)' }} onClick={() => { setIntencao(intencao === i.id ? null : i.id); setOculta(false) }}>{i.rotulo}</button>)}
          </div>
          {oculta ? <p>Tudo bem. Quando quiser, há uma prática curta esperando aqui.</p> : sug ? (<>
            <p style={{ fontSize: '1.15rem' }}>{sug.reason}</p>
            <ol style={{ paddingLeft: '1.2rem' }}>{sug.session.blocks.map((b, k) => <li key={k}>{nomeDe(b.slug, b.tipo)} <span className="suave">· {b.minutos} min</span></li>)}</ol>
            <div className="linha"><button className="primario" onClick={() => setPraticando(true)}>Praticar agora</button><button onClick={() => setVariante((v) => v + 1)}>Trocar</button><button onClick={guardar}>Ajustar no Estúdio</button><button onClick={() => setOculta(true)}>Agora não</button></div></>) : <p role="status">Preparando uma sugestão…</p>}
        </section>
        <CheckinForm />
      </div>
      <section aria-labelledby="sem" style={{ margin: '2rem 0' }}><h2 id="sem" style={{ fontSize: '1.5rem' }}>Sua semana</h2>
        <div className="cal" role="list">{semana.map((d, i) => { const ds = d.toISOString().slice(0, 10); const prat = feitas.some((s) => s.concluida_em!.slice(0, 10) === ds); const itens = plano.filter((p) => p.dia === i)
          return <div role="listitem" key={i} className={ds === hojeStr ? 'hoje' : ''} aria-label={`${DIAS[i]} ${d.getDate()}${prat ? ', com prática' : ''}`}><strong>{DIAS[i]} {d.getDate()}</strong>{prat && <div aria-hidden="true">●</div>}{itens.slice(0, 2).map((p) => <div key={p.id} className="suave" style={{ fontSize: '.7rem' }}>{p.titulo}</div>)}</div> })}</div></section>
      <div className="grade g2">
        <section className="cartao" aria-labelledby="prog"><h2 id="prog" style={{ fontSize: '1.3rem' }}>Seu caminho</h2>
          <p>{diasMes > 0 ? `Você praticou em ${diasMes} ${diasMes === 1 ? 'dia' : 'dias'} neste mês.` : 'Quando quiser, há uma prática curta esperando.'}</p></section>
        <section className="cartao" aria-labelledby="rec"><h2 id="rec" style={{ fontSize: '1.3rem' }}>Sessões recentes</h2>
          {feitas.length ? <ul style={{ paddingLeft: '1.1rem', margin: 0 }}>{feitas.slice(0, 4).map((s) => <li key={s.id}>{s.titulo} <span className="suave">· {new Date(s.concluida_em!).toLocaleDateString('pt-BR')} · {s.duracao_min} min</span></li>)}</ul> : <p className="suave">Suas práticas aparecerão aqui.</p>}</section>
        <section className="cartao polaroid" aria-labelledby="med"><p className="rotulo">meditação em destaque</p><h2 id="med" style={{ fontSize: '1.3rem' }}>Respirar por alguns minutos</h2><p>Um círculo que acompanha o ritmo, com instrução em texto. Sem pressa.</p><Link className="btn" to="/respirar">Abrir</Link></section>
      </div>
      {praticando && sug && <PraticarAgora titulo={sug.session.titulo} blocks={sug.session.blocks} intensidade={sug.session.intensidade} onFechar={() => setPraticando(false)} />}
    </div>
  )
}
