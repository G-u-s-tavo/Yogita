import { Component, type ReactNode } from 'react'
import { log } from '../lib/logger'
export class ErrorBoundary extends Component<{ children: ReactNode }, { erro: boolean }> {
  state = { erro: false }
  static getDerivedStateFromError() { return { erro: true } }
  componentDidCatch(e: Error) { log.error('Erro de tela: ' + e.message) }
  render() {
    if (!this.state.erro) return this.props.children
    return (<div className="pagina" role="alert"><h2>Algo saiu do lugar</h2><p>Seus dados continuam salvos neste aparelho. Você pode tentar de novo ou voltar para o início.</p>
      <div className="linha"><button className="primario" onClick={() => this.setState({ erro: false })}>Tentar de novo</button><a className="btn" href="#/hoje">Ir para o início</a></div></div>)
  }
}
