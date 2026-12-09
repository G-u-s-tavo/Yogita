import { useEffect, useState } from 'react'
import { db } from '../lib/db'
import { entradas } from '../lib/logger'
import { useAuth } from '../state/Auth'
import { carregarCatalogo, carregarManifesto } from '../lib/content'
import { estadoSync } from '../lib/sync'

export default function Diagnostico() {
  const { user, configurado } = useAuth(); const [r, setR] = useState<Record<string, string | number>>({}); const [copiado, setCopiado] = useState(false)
  useEffect(() => { (async () => {
    const c = await carregarCatalogo(); const man = await carregarManifesto(); const est = navigator.storage?.estimate ? await navigator.storage.estimate() : null
    const conflitos = await db.sync_log.where('tipo').equals('conflito').count().catch(() => 0)
    setR({
      'Servidor configurado': configurado ? 'sim' : 'não', 'Sessão': user ? 'ativa' : 'sem conta', 'Estado de sincronização': estadoSync(), 'Itens na fila': await db.fila.count(), 'Conflitos registrados': conflitos,
      'Esquema local (Dexie)': db.verno, 'Armazenamento usado (KB)': est?.usage ? Math.round(est.usage / 1024) : 'n/d',
      'Posturas': c.asanas.length, 'Posturas sem descrição de execução': c.asanas.filter((a) => !a.descricao).length, 'Fichas pendentes': c.asanas.filter((a) => a.status === 'ficha_pendente').length,
      'Posturas sem imagem livre (usando ilustração)': c.asanas.length - man.length, 'Posturas sem nome IAST': c.asanas.filter((a) => !a.nome_iast).length,
    })
  })() }, [user, configurado])
  const erros = entradas().filter((e) => e.nivel === 'error' || e.nivel === 'warn').slice(-20)
  const relatorio = JSON.stringify({ ...r, erros: erros.map((e) => `${e.t} ${e.msg}`) }, null, 2) // anonimizado: sem e-mail, sem tokens
  return (
    <div className="pagina"><p className="rotulo">painel de diagnóstico</p><h1>Diagnóstico</h1><p className="suave">Sem dados pessoais. Serve para entender o estado do app.</p>
      <dl className="cartao">{Object.entries(r).map(([k, v]) => <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', padding: '.3rem 0', borderBottom: '1px solid var(--line)' }}><dt>{k}</dt><dd style={{ margin: 0, fontFamily: 'var(--font-mono)' }}>{String(v)}</dd></div>)}</dl>
      <h2 style={{ fontSize: '1.3rem', marginTop: '1.5rem' }}>Erros recentes</h2>{erros.length ? <ul>{erros.map((e, i) => <li key={i}><code>{e.t}</code> {e.msg}</li>)}</ul> : <p className="suave">Nenhum.</p>}
      <button className="primario" onClick={async () => { await navigator.clipboard.writeText(relatorio); setCopiado(true) }}>Copiar relatório anonimizado</button>{copiado && <span role="status"> Copiado.</span>}
    </div>
  )
}
