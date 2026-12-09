import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { usePerfil } from '../state/Perfil'
import { useAuth } from '../state/Auth'
import { exportar, importar, nomeArquivo, previa, validar, BackupInvalido, type Backup, type Previa } from '../lib/backup'
import { AREAS_ATENCAO } from '../lib/recommend'
import { db } from '../lib/db'

const baixar = (nome: string, txt: string) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = nome; a.click(); URL.revokeObjectURL(a.href) }
export default function Perfil() {
  const { perfil, prefs, atualizarPrefs, atualizarPerfil } = usePerfil(); const { user, sair, excluirConta, configurado } = useAuth(); const nav = useNavigate()
  const arq = useRef<HTMLInputElement>(null); const [msg, setMsg] = useState(''); const [bk, setBk] = useState<{ b: Backup; p: Previa } | null>(null); const [modo, setModo] = useState<'mesclar' | 'substituir'>('mesclar'); const [conf, setConf] = useState(''); const [excl, setExcl] = useState(false)
  async function lerArquivo(f?: File) {
    if (!f) return; setMsg('')
    try { const b = await validar(await f.text()); setBk({ b, p: await previa(b, user?.id ?? null) }) } catch (e) { setBk(null); setMsg(e instanceof BackupInvalido ? e.message : 'Não foi possível ler o arquivo.') }
  }
  async function aplicar() {
    if (!bk) return; if (modo === 'substituir' && !window.confirm('Substituir vai trocar tudo o que está neste aparelho pelo conteúdo do arquivo. Continuar?')) return
    await importar(bk.b, modo, user?.id ?? null); setMsg('Importação concluída. Nada foi apagado sem a sua escolha.'); setBk(null)
  }
  const area = (id: string) => prefs.areas_atencao.includes(id)
  return (
    <div className="pagina" style={{ maxWidth: 800 }}>
      <p className="rotulo">perfil e preferências</p><h1>Perfil</h1>
      <p>{user ? `Conta: ${user.email}` : configurado ? <>Você está sem conta. <Link to="/entrar">Entrar</Link> para sincronizar.</> : 'Dados salvos neste aparelho.'}</p>
      <section className="cartao" aria-labelledby="pf"><h2 id="pf" style={{ fontSize: '1.3rem' }}>Sobre você</h2>
        <div className="campo"><label htmlFor="nm">Nome de exibição</label><input id="nm" maxLength={80} defaultValue={perfil?.nome ?? ''} onBlur={(e) => atualizarPerfil({ nome: e.target.value })} /></div>
        <div className="grade g2"><div className="campo"><label htmlFor="th">Tema</label><select id="th" value={perfil?.tema ?? 'auto'} onChange={(e) => atualizarPerfil({ tema: e.target.value as never })}><option value="auto">Automático</option><option value="claro">Claro</option><option value="escuro">Escuro</option></select></div>
          <div className="campo"><label htmlFor="tx">Tamanho do texto ({prefs.tamanho_texto}%)</label><input id="tx" type="range" min={90} max={200} step={10} value={prefs.tamanho_texto} onChange={(e) => atualizarPrefs({ tamanho_texto: +e.target.value })} /></div>
          <div className="campo"><label htmlFor="ex">Experiência com yoga</label><select id="ex" value={prefs.experiencia} onChange={(e) => atualizarPrefs({ experiencia: e.target.value as never })}><option value="nova">Estou começando</option><option value="alguma">Já pratiquei um pouco</option><option value="regular">Pratico há bastante tempo</option></select></div>
          <div className="campo"><label htmlFor="du">Duração preferida ({prefs.duracao} min)</label><input id="du" type="range" min={5} max={45} step={5} value={prefs.duracao} onChange={(e) => atualizarPrefs({ duracao: +e.target.value })} /></div>
          <div className="campo"><label htmlFor="it">Intensidade preferida ({prefs.intensidade} de 5)</label><input id="it" type="range" min={1} max={5} value={prefs.intensidade} onChange={(e) => atualizarPrefs({ intensidade: +e.target.value })} /></div></div>
        <label style={{ display: 'flex', gap: '.6rem', alignItems: 'center' }}><input type="checkbox" style={{ width: 24, minHeight: 24 }} checked={prefs.reduzir_movimento} onChange={(e) => atualizarPrefs({ reduzir_movimento: e.target.checked })} />Reduzir movimento e animações</label>
        <label style={{ display: 'flex', gap: '.6rem', alignItems: 'center' }}><input type="checkbox" style={{ width: 24, minHeight: 24 }} checked={prefs.lembretes} onChange={(e) => atualizarPrefs({ lembretes: e.target.checked })} />Aceito lembretes acolhedores (opcional)</label>
        <label style={{ display: 'flex', gap: '.6rem', alignItems: 'center' }}><input type="checkbox" style={{ width: 24, minHeight: 24 }} checked={prefs.limpar_ao_sair} onChange={(e) => atualizarPrefs({ limpar_ao_sair: e.target.checked })} />Limpar os dados deste aparelho ao sair</label></section>
      <section className="cartao" aria-labelledby="ar" style={{ marginTop: '1rem' }}><h2 id="ar" style={{ fontSize: '1.3rem' }}>Áreas que prefiro poupar</h2>
        <p className="suave">Usamos isso só para deixar de fora certas famílias de posturas nas sugestões. Não é orientação médica. Diante de dor, lesão ou condição de saúde, procure um profissional.</p>
        <div className="grade g2">{AREAS_ATENCAO.map((a) => <label key={a.id} style={{ display: 'flex', gap: '.6rem', alignItems: 'center' }}><input type="checkbox" style={{ width: 24, minHeight: 24 }} checked={area(a.id)} onChange={() => atualizarPrefs({ areas_atencao: area(a.id) ? prefs.areas_atencao.filter((x) => x !== a.id) : [...prefs.areas_atencao, a.id] })} />{a.rotulo}</label>)}</div></section>
      <section className="cartao" aria-labelledby="bk" style={{ marginTop: '1rem' }}><h2 id="bk" style={{ fontSize: '1.3rem' }}>Backup</h2>
        <p>Salve seu progresso em um arquivo e recupere quando precisar.</p>
        <div className="linha"><button className="primario" onClick={async () => baixar(nomeArquivo(), JSON.stringify(await exportar(user?.id ?? null)))}>Exportar tudo (JSON)</button><button onClick={() => arq.current?.click()}>Importar arquivo</button><input ref={arq} type="file" accept="application/json,.json" hidden onChange={(e) => void lerArquivo(e.target.files?.[0])} aria-label="Arquivo de backup" /></div>
        {bk && <div className="aviso" role="status" style={{ marginTop: '1rem' }}><p>{bk.p.texto}</p>{bk.p.deOutraConta && <p><strong>Este arquivo parece ser de outra conta.</strong> Os registros serão adicionados à sua.</p>}
          <fieldset style={{ border: 0, padding: 0 }}><legend>Como importar</legend><label style={{ display: 'flex', gap: '.5rem' }}><input type="radio" style={{ width: 24, minHeight: 24 }} checked={modo === 'mesclar'} onChange={() => setModo('mesclar')} />Mesclar (recomendado): adiciona o que falta e mantém o mais recente</label><label style={{ display: 'flex', gap: '.5rem' }}><input type="radio" style={{ width: 24, minHeight: 24 }} checked={modo === 'substituir'} onChange={() => setModo('substituir')} />Substituir tudo neste aparelho</label></fieldset>
          <div className="linha"><button className="primario" onClick={aplicar}>Importar</button><button onClick={() => setBk(null)}>Cancelar</button></div></div>}
        {msg && <p role="alert" style={{ color: 'var(--danger-text)', fontWeight: 600 }}>{msg}</p>}</section>
      <section className="cartao" aria-labelledby="co" style={{ marginTop: '1rem' }}><h2 id="co" style={{ fontSize: '1.3rem' }}>Conta e dados</h2>
        <div className="linha">{user && <button onClick={async () => { await sair(); nav('/sobre') }}>Sair</button>}<Link className="btn" to="/privacidade">Privacidade</Link><Link className="btn" to="/creditos">Créditos</Link><Link className="btn" to="/sobre">Apresentação</Link></div>
        {user && <><button style={{ marginTop: '1rem' }} onClick={() => setExcl(true)}>Excluir minha conta</button>
          {excl && <div className="aviso" role="alertdialog" aria-labelledby="exd" style={{ marginTop: '1rem' }}><p id="exd"><strong>Isto apaga sua conta e todos os dados, no servidor e neste aparelho, e não pode ser desfeito.</strong> Antes, você pode exportar um backup.</p>
            <button onClick={async () => baixar(nomeArquivo(), JSON.stringify(await exportar(user.id)))}>Exportar antes</button>
            <div className="campo" style={{ marginTop: '.6rem' }}><label htmlFor="cf">Digite EXCLUIR para confirmar</label><input id="cf" value={conf} onChange={(e) => setConf(e.target.value)} /></div>
            <div className="linha"><button disabled={conf !== 'EXCLUIR'} className="primario" onClick={async () => { const r = await excluirConta(); if (r) setMsg(r); else nav('/sobre') }}>Excluir definitivamente</button><button onClick={() => setExcl(false)}>Cancelar</button></div></div>}</>}
        {!user && <button style={{ marginTop: '1rem' }} onClick={async () => { if (window.confirm('Apagar todos os dados deste aparelho?')) { await Promise.all(db.tables.map((t) => t.clear())); setMsg('Dados deste aparelho apagados.') } }}>Apagar dados deste aparelho</button>}</section>
    </div>
  )
}
