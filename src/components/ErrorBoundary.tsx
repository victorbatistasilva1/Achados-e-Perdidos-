import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  temErro: boolean;
  mensagem: string;
}

/**
 * Captura falhas inesperadas de renderização e oferece recuperação segura sem expor detalhes internos em produção.
 */
export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { temErro: false, mensagem: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    const mensagemSegura = import.meta.env.DEV
      ? error.message || 'Ocorreu um erro inesperado no sistema.'
      : 'Ocorreu um erro inesperado no sistema. Tente recarregar a página.';
    return {
      temErro: true,
      mensagem: mensagemSegura,
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    if (import.meta.env.DEV) {
      console.error('Erro capturado pelo ErrorBoundary:', error, info);
    }
  }

  render(): ReactNode {
    if (this.state.temErro) {
      return (
        <div className="login-conteudo" role="alert">
          <div className="login-cartao">
            <h2 className="login-titulo">Não foi possível concluir a operação</h2>
            <p className="login-descricao">
              Verifique sua conexão ou suas permissões institucionais e tente atualizar a página.
            </p>
            <div className="alerta-erro">{this.state.mensagem}</div>
            <button
              type="button"
              className="btn-primario"
              onClick={() => window.location.reload()}
            >
              Recarregar sistema
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
