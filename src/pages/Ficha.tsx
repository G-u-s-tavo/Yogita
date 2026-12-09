import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useCatalogo } from '../lib/useConteudo'
import { AsanaArt } from '../components/AsanaArt'
import { ROTULO_NIVEL } from './Jardim'
import { db, ativos, salvar, apagar } from '../lib/db'
import { useLive } from '../lib/hooks'
import { useAuth } from '../state/Auth'
import type { Favorite, Session } from '../lib/types'

const ABAS = ['Significado', 'Execução', 'Adaptações', 'Cuidados', 'Simbolismo', 'Variantes', 'Fontes'] as const
export default function Ficha() {
  const { slug } = useParams(); const { catalogo } = useCatalogo(); const [aba, setAba] = useState<(typeof ABAS)[number]>('Significado'); const { user } = useAuth(); const nav = useNavigate()
  const fav = useLive(() => db.favorites.toArray().then((f) => ativos(f).find((x) => x.item_type === 'asana' && x.item_slug === slug)), undefined, [slug])
  if (!catalogo) return <div className="pagina"><p role="status">Carregando…</p></div>
  const a = catalogo.porSlug.get(slug ?? '')
  if (!a) return <div className="pagina"><h1>Postura não encontrada</h1><Link to="/jardim">Voltar ao Jardim</Link></div>
  const familia = catalogo.familias.find((f) => f.id === a.familia)
  const avancada = a.nivel === 'avancada' || a.nivel === 'requer_instrucao'
  const vazio = (t: string) => <p className="suave">{t}</p>
  async function alternarFav() { if (fav) await apagar('favorites', fav.id); else await salvar<Favorite>('favorites', { item_type: 'asana', item_slug: a!.slug } as never, user?.id) }
  async function addEstudio() { await salvar<Session>('sessions', { titulo: `Com ${a!.nome}`, tipo: 'planejada', data_planejada: null, concluida_em: null, duracao_min: 3, intensidade: 2, nota: '', blocks: [{ tipo: 'asana', slug: a!.slug, minutos: 3 }] } as never, user?.id); nav('/estudio') }
  return (
    <div className="pagina">
      <p><Link to="/jardim">← Jardim de ásanas</Link></p>
      <div className="cabeca-asana"><div className="recorte"><AsanaArt a={a} grande /></div>
        <div><p className="rotulo">nº {String(a.ordem).padStart(2, '0')} · {familia?.nome}</p><h1 style={{ fontSize: 'clamp(2rem,5vw,3.4rem)' }}>{a.nome}</h1>
          <p style={{ fontFamily: 'var(--font-display)', fontStyle: 'italic', fontSize: '1.4rem' }}>{a.nome_pt}</p>
          <div className="linha"><span className={`chip ${a.nivel === 'base' ? '' : 'malva'}`}>{ROTULO_NIVEL[a.nivel]}</span>{a.restaurativa && <span className="chip agua">Restaurativa ou apoiada</span>}{a.status === 'ficha_pendente' && <span className="chip argila">Sem ficha na pesquisa</span>}</div>
          <div className="linha" style={{ marginTop: '1rem' }}><button aria-pressed={!!fav} onClick={alternarFav}>{fav ? '♥ Favorita' : '♡ Favoritar'}</button><button className="primario" onClick={addEstudio}>Adicionar ao Estúdio</button></div></div></div>
      {avancada && <p className="aviso" role="note" style={{ marginTop: '1rem' }}>Esta postura está aqui para estudo e reconhecimento, não como meta. Se quiser explorá-la, aprenda presencialmente com orientação qualificada. Diante de dor, lesão ou condição médica, procure um profissional.</p>}
      <div className="abas" role="tablist" aria-label="Seções da ficha">{ABAS.map((x) => <button key={x} role="tab" id={`t-${x}`} aria-selected={aba === x} aria-controls="painel-ficha" onClick={() => setAba(x)}>{x}</button>)}</div>
      <section id="painel-ficha" role="tabpanel" aria-labelledby={`t-${aba}`} className="cartao leitura" tabIndex={0}>
        {aba === 'Significado' && (<>
          {a.nome_iast && a.nome_iast !== a.nome && <p className="suave">Escrita com diacríticos: <strong lang="sa">{a.nome_iast}</strong></p>}
          <p><strong>{a.nome_pt}</strong>{a.significado && a.significado !== a.nome_pt ? `, ${a.significado}` : ''}</p>
          {a.etimologia && <p>{a.etimologia}</p>}
          {a.familia_ficha && <p className="suave">Família: {a.familia_ficha}</p>}
          {a.nota_nomenclatura && <p className="nota-lateral">Nota de nomenclatura: {a.nota_nomenclatura}.</p>}
          {a.aliases.length > 0 && <p>Também conhecida como: {a.aliases.join(', ')}.</p>}
          {familia?.notas?.nomenclatura?.map((t) => <p key={t} className="nota-lateral">{t}</p>)}
          {familia?.foco && <p className="suave">Foco de estudo da família: {familia.foco}</p>}</>)}
        {aba === 'Execução' && (a.descricao ? (<><p>{a.descricao}</p>{a.acoes_regioes && <><h3>Ações e regiões envolvidas</h3><p>{a.acoes_regioes}</p></>}
          {familia?.notas?.como_ler?.map((t) => <p key={t} className="suave" style={{ fontSize: '.95rem' }}><strong>Como ler as fichas:</strong> {t}</p>)}</>) : vazio('Esta postura não tem ficha de execução na pesquisa do projeto. Para praticar, procure uma aula presencial ou um material de profissional qualificado.'))}
        {aba === 'Adaptações' && (<>
          {a.adaptacoes.length ? <ul>{a.adaptacoes.map((x) => <li key={x}>{x}</li>)}</ul> : vazio('As adaptações desta postura ainda não foram incluídas.')}
          {a.versoes?.filter((v) => v.tipo === 'apoiada').map((v) => (<div key={v.titulo} className="aviso" style={{ marginTop: '1rem' }}><h3 style={{ marginTop: 0 }}>{v.titulo}</h3><p>{v.descricao}</p>{v.acoes_regioes && <p className="suave">{v.acoes_regioes}</p>}{v.adaptacoes.length > 0 && <ul>{v.adaptacoes.map((x) => <li key={x}>{x}</li>)}</ul>}</div>))}</>)}
        {aba === 'Cuidados' && (<>
          <p>Adapte a prática ao seu corpo. Interrompa diante de dor aguda, tontura ou falta de ar.</p>
          {familia?.notas?.principio?.map((t) => <p key={t}>{t}</p>)}
          {familia?.notas?.seguranca?.map((t) => <p key={t} className="aviso">{t}</p>)}
          {a.cuidados.length > 0 && <ul>{a.cuidados.map((x) => <li key={x}>{x}</li>)}</ul>}
          {familia?.estudar && <p className="suave">{familia.estudar}</p>}</>)}
        {aba === 'Simbolismo' && (<>
          {a.simbolismo ? <p>{a.simbolismo}</p> : vazio('Sem texto de simbolismo para esta postura.')}
          <p className="nota-lateral">Leitura simbólica e contemplativa de algumas abordagens contemporâneas. Não há correspondência universal entre uma postura e um chakra, nem efeito fisiológico comprovado.</p>
          {familia?.notas?.simbolismo?.map((t) => <p key={t} className="suave" style={{ fontSize: '.95rem' }}>{t}</p>)}</>)}
        {aba === 'Variantes' && (<>
          {a.variantes.length > 0 && <ul>{a.variantes.map((x) => <li key={x}>{x}</li>)}</ul>}
          {a.versoes?.filter((v) => v.tipo !== 'apoiada').map((v) => (<div key={v.titulo} style={{ marginBottom: '1rem' }}><h3>{v.titulo}{v.traducao ? `, ${v.traducao}` : ''}</h3><p>{v.descricao}</p>{v.adaptacoes.length > 0 && <ul>{v.adaptacoes.map((x) => <li key={x}>{x}</li>)}</ul>}</div>))}
          {!a.variantes.length && !a.versoes?.some((v) => v.tipo !== 'apoiada') && vazio('Nenhuma variante registrada além da versão apoiada, quando existe.')}</>)}
        {aba === 'Fontes' && (<ul>{a.fontes.map((f) => <li key={f.titulo}>{f.titulo}{f.url ? <> — <a href={f.url} rel="noopener noreferrer">{f.url}</a></> : ''}</li>)}</ul>)}
      </section>
      <p className="suave" style={{ fontSize: '.9rem', marginTop: '1rem' }}>Ilustração estilizada gerada pelo app (sem imagem de terceiros). <Link to="/creditos">Créditos</Link> · <a href={`mailto:?subject=Reportar imagem ${a.slug}`}>Reportar imagem</a></p>
    </div>
  )
}
