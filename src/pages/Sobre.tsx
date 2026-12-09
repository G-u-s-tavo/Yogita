import { Link } from 'react-router-dom'
import { FolhaDeco } from '../components/Leaf'
import { useAuth } from '../state/Auth'

export default function Sobre() {
  const { user } = useAuth()
  return (
    <div className="pagina pontilhado" style={{ maxWidth: 1000 }}>
      <header className="hero">
        <FolhaDeco />
        <p className="rotulo">nº 00 · apresentação</p>
        <h1>Yoga, no seu tempo.</h1>
        <p style={{ fontSize: '1.3rem', maxWidth: '40ch' }}>Um lugar para organizar a prática, entender o que você pratica e acompanhar a própria jornada, sem cobrança e sem competição.</p>
        <div className="linha">{user ? <Link className="btn primario" to="/hoje">Ir para o app</Link> : <><Link className="btn primario" to="/entrar?modo=criar">Criar conta</Link><Link className="btn" to="/entrar">Entrar</Link></>}
          <Link className="btn" to="/jardim">Explorar sem conta</Link></div>
      </header>

      <section aria-labelledby="proposito" style={{ margin: '3rem 0' }}>
        <div className="secao-capa recorte"><p className="rotulo">nº 01</p><h2 id="proposito">Por que o Yogita existe</h2>
          <p>Para que a yoga tenha lugar na vida cotidiana, qualquer que seja a sua experiência ou rotina. A ideia é que você volte porque a prática lhe faz bem.</p></div>
      </section>

      <section aria-labelledby="areas" style={{ margin: '3rem 0' }}>
        <h2 id="areas">Um caderno com seis áreas</h2>
        <div className="grade g2">
          {[['Hoje', 'Um olhar gentil sobre o dia: check-in, sugestão com motivo e meditação em destaque.'], ['Estúdio', 'Monte sessões e rotinas, planeje a semana e pratique bloco a bloco.'], ['Jardim de ásanas', '164 posturas para pesquisar, com famílias, nomes, níveis e cuidados.'],
            ['Respirar e meditar', 'Pranayama e meditação com um círculo que acompanha o ritmo.'], ['Conhecimento', 'História, filosofia, corpo sutil, mantras e vida cotidiana.'], ['Jornada', 'Seus registros ao longo do tempo, descritos com calma.']].map(([t, d], i) => (
            <article key={t} className="cartao polaroid"><p className="num">nº 0{i + 2}</p><h3>{t}</h3><p style={{ margin: 0 }}>{d}</p></article>))}
        </div>
      </section>

      <section aria-labelledby="sem-cobranca" style={{ margin: '3rem 0' }}>
        <h2 id="sem-cobranca">Sem cobrança</h2>
        <p className="leitura">O Yogita não conta sequências de dias, não marca metas perdidas e não avisa de culpa. Um dia sem prática continua sendo só um dia. Quando você volta, encontra um convite: <span className="marca">quando quiser, existe uma prática curta esperando</span>.</p>
        <p className="leitura">Toda trilha começa pelas versões acessíveis. As posturas avançadas ficam no Jardim como material de estudo.</p>
      </section>

      <section aria-labelledby="dados" style={{ margin: '3rem 0' }}>
        <h2 id="dados">Seus dados</h2>
        <p className="leitura">Tudo é salvo primeiro no seu aparelho. Com uma conta, o app sincroniza para você trocar de dispositivo. Nada é vendido ou compartilhado, não há anúncios nem rastreadores de terceiros. Você pode exportar e excluir tudo quando quiser. <Link to="/privacidade">Ler a política de privacidade</Link>.</p>
        <p className="aviso">O Yogita é para maiores de 18 anos e não é aconselhamento médico. Chakras, kundalini e correspondências energéticas são leituras simbólicas e contemplativas, não efeitos fisiológicos comprovados.</p>
      </section>
      <p className="centro">{user ? <Link className="btn primario" to="/hoje">Ir para o app</Link> : <Link className="btn primario" to="/entrar?modo=criar">Começar</Link>}</p>
    </div>
  )
}
