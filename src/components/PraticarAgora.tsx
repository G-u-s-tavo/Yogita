import { useEffect, useState } from 'react'
import type { Block, Session } from '../lib/types'
import { useCatalogo, useTecnicas } from '../lib/useConteudo'
import { BreathCircle, type Padrao } from './BreathCircle'
import { AsanaArt } from './AsanaArt'
import { usePerfil } from '../state/Perfil'
import { useAuth } from '../state/Auth'
import { salvar } from '../lib/db'

const PADRAO_SUAVE: Padrao = [4, 0, 6, 0]

/** Tela limpa que conduz bloco a bloco, com cronômetro; pausa a qualquer momento. */
export function PraticarAgora({ titulo, blocks, intensidade, onFechar, sessaoId }: { titulo: string; blocks: Block[]; intensidade: number; onFechar(): void; sessaoId?: string }) {
  const { catalogo } = useCatalogo(); const tecnicas = useTecnicas(); const { prefs, reduzMovimento } = usePerfil(); const { user } = useAuth()
  const [i, setI] = useState(0); const [pausado, setPausado] = useState(false); const [fim, setFim] = useState(false)
  const [resta, setResta] = useState(blocks[0]?.minutos * 60 || 60); const [nota, setNota] = useState(''); const [inicio] = useState(Date.now())
  const b = blocks[i]
  useEffect(() => { setResta((blocks[i]?.minutos ?? 1) * 60) }, [i]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (pausado || fim) return
    const t = setInterval(() => setResta((r) => { if (r <= 1) { if (i < blocks.length - 1) { setI((x) => x + 1); return 60 } setFim(true); return 0 } return r - 1 }), 1000)
    return () => clearInterval(t)
  }, [pausado, fim, i, blocks.length])
  const tec = b && (b.tipo === 'respiracao' || b.tipo === 'meditacao') ? tecnicas.find((t) => t.slug === b.slug) : undefined
  const asana = b?.tipo === 'asana' ? catalogo?.porSlug.get(b.slug) : undefined
  const mm = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
  async function concluir() {
    const dur = Math.max(1, Math.round((Date.now() - inicio) / 60000))
    await salvar<Session>('sessions', { id: sessaoId, titulo, tipo: 'praticada', data_planejada: null, concluida_em: new Date().toISOString(), duracao_min: dur, intensidade, nota, blocks } as never, user?.id)
    onFechar()
  }
  return (
    <div className="praticar" role="dialog" aria-modal="true" aria-label={`Praticar: ${titulo}`}>
      <div style={{ maxWidth: 560, width: '100%' }} className="centro">
        {fim ? (<>
          <h2>Prática encerrada</h2><p>Se quiser, deixe uma nota sobre como ficou.</p>
          <div className="campo"><label htmlFor="n">Como você está agora? (opcional)</label><textarea id="n" rows={3} value={nota} onChange={(e) => setNota(e.target.value)} /></div>
          <div className="linha" style={{ justifyContent: 'center' }}><button className="primario" onClick={concluir}>Guardar no meu diário</button><button onClick={onFechar}>Sair sem guardar</button></div></>) : (<>
          <p className="rotulo">bloco {i + 1} de {blocks.length}</p>
          {b?.tipo === 'respiracao' || (b?.tipo === 'meditacao' && tec) ? (<><h2>{tec?.nome ?? 'Respiração'}</h2>
            <BreathCircle padrao={tec?.padrao ?? PADRAO_SUAVE} ativo={!pausado} reduzMovimento={reduzMovimento} audio={prefs.audio} haptico={prefs.haptico} />
            {tec?.cuidado && <p className="aviso">{tec.cuidado}</p>}</>) : asana ? (<>
            <div style={{ maxWidth: 260, margin: '0 auto 1rem' }} className="recorte"><AsanaArt a={asana} /></div><h2>{asana.nome}</h2><p className="suave">{asana.nome_pt}</p>
            {b.adaptacao && <p className="aviso">{b.adaptacao}</p>}</>) : (<><h2>{b?.tipo === 'repouso' ? 'Repouso' : 'Pausa'}</h2><p>Deite-se ou sente-se com conforto e deixe a respiração seguir sozinha.</p></>)}
          <p style={{ fontFamily: 'var(--font-mono)', fontSize: '2rem' }} aria-live="off">{mm(resta)}</p>
          <div className="linha" style={{ justifyContent: 'center' }}>
            <button onClick={() => setI((x) => Math.max(0, x - 1))} disabled={i === 0}>Voltar</button>
            <button className="primario" onClick={() => setPausado((p) => !p)}>{pausado ? 'Continuar' : 'Pausar'}</button>
            <button onClick={() => (i < blocks.length - 1 ? setI(i + 1) : setFim(true))}>{i < blocks.length - 1 ? 'Pular bloco' : 'Encerrar'}</button>
            <button onClick={onFechar}>Sair</button></div>
          <p className="suave" style={{ marginTop: '1rem' }}>Se sentir dor, tontura ou falta de ar, pare e descanse.</p></>)}
      </div>
    </div>
  )
}
