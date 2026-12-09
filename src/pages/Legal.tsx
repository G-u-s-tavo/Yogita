import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { carregarManifesto, type ManifestoImg } from '../lib/content'

export function Privacidade() {
  return (
    <div className="pagina"><p className="rotulo">política de privacidade</p><h1>Privacidade, em linguagem simples</h1>
      <div className="leitura">
        <p>O Yogita guarda o mínimo possível.</p>
        <h2>O que guardamos</h2>
        <p>Com conta: e-mail, nome de exibição (se você informar), preferências, práticas, check-ins (energia, conforto, humor), registros reflexivos, favoritos e, se você declarar, áreas do corpo que prefere poupar. Esses dados podem ser sensíveis, por isso coletamos só o necessário para o app funcionar e para as sugestões fazerem sentido.</p>
        <h2>Onde fica</h2>
        <p>Primeiro no seu aparelho (IndexedDB). Se você tem conta, uma cópia é sincronizada com nosso banco no Supabase, protegido por regras que impedem qualquer pessoa de ler dados de outra. Visitantes sem conta não enviam nada.</p>
        <h2>O que não fazemos</h2>
        <p>Não vendemos nem compartilhamos dados, não exibimos anúncios e não usamos rastreadores de terceiros. Fontes, ilustrações e sons são servidos pelo próprio app.</p>
        <h2>Base legal e seus direitos (LGPD)</h2>
        <p>Tratamos os dados com base no seu consentimento, dado ao criar a conta, e para executar o serviço que você pediu. Você pode a qualquer momento confirmar o tratamento, acessar, corrigir, exportar (JSON ou CSV), revogar o consentimento e excluir tudo, em <Link to="/perfil">Perfil</Link>. A exclusão da conta apaga banco e arquivos.</p>
        <h2>Idade mínima</h2><p>O Yogita é para maiores de 18 anos.</p>
        <h2>Dados neste aparelho</h2><p>O que fica no navegador permanece até você apagar. Em aparelhos compartilhados, ative “limpar dados ao sair” no Perfil.</p>
        <h2>Aviso de saúde</h2><p>O Yogita não é aconselhamento médico e não faz diagnóstico nem promessa de cura. Diante de lesão, dor ou condição médica, procure um profissional.</p>
        <p className="suave">Dúvidas sobre dados: use o contato do repositório do projeto.</p>
      </div></div>
  )
}
export function Creditos() {
  const [m, setM] = useState<ManifestoImg[] | null>(null)
  useEffect(() => { carregarManifesto().then(setM) }, [])
  return (
    <div className="pagina"><p className="rotulo">créditos</p><h1>Créditos</h1>
      <div className="leitura">
        <h2>Imagens</h2>
        {m && m.length ? <ul>{m.map((i) => <li key={i.slug}>{i.texto_atribuicao} <a href={i.url_origem} rel="noopener noreferrer">origem</a> · <a href={i.url_licenca} rel="noopener noreferrer">licença {i.licenca}</a>{i.modificacoes ? ` · ${i.modificacoes}` : ''}</li>)}</ul>
          : <p>Nenhuma imagem de terceiros é usada nesta versão. Todas as posturas aparecem com ilustrações estilizadas geradas pelo próprio app. A curadoria automática de imagens livres (CC0, domínio público, CC BY e CC BY-SA) está disponível e, quando rodar, as atribuições aparecerão aqui.</p>}
        <h2>Tipografia</h2><p>Fraunces, Newsreader, DM Sans e DM Mono, todas sob licença SIL OFL, hospedadas no próprio site.</p>
        <h2>Conteúdo</h2><p>Textos de estudo vêm do currículo “Yoga &amp; Eu — Arquivo Mestre”, do autor do projeto.</p>
        <p>Para pedir a remoção de uma imagem, use “Reportar imagem” na ficha da postura.</p></div></div>
  )
}
export function NaoEncontrada() { return <div className="pagina"><h1>Página não encontrada</h1><p><Link to="/hoje">Voltar ao início</Link></p></div> }
