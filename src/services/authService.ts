import type { UsuarioSessao } from '../types/sigap';
import {
  sanitizarTexto,
  validarAlteracaoSenha,
  validarCpf,
  validarEmail,
  validarForcaSenha,
  validarIdentificadorLogin,
} from '../utils/sigapLogic';
import {
  definirTokenSessao,
  obterTokenSessao,
  purgarDadosSensiveisLocalStorage,
  registrarCallbackSessaoExpirada,
  requisitarApi,
} from './apiClient';
import { limparPreferenciasLocaisNavegador } from './sigapRepo';

export interface ResultadoAuth {
  sessao: UsuarioSessao;
}

export interface StatusBootstrap {
  precisaBootstrap: boolean;
  gerenciadoPorEnv: boolean;
}

type ObservadorSessao = (usuario: UsuarioSessao | null, erroBloqueio?: string) => void;
const observadores = new Set<ObservadorSessao>();
let sessaoEmMemoria: UsuarioSessao | null = null;

function notificarObservadores(usuario: UsuarioSessao | null, erroBloqueio?: string) {
  sessaoEmMemoria = usuario;
  for (const fn of observadores) {
    fn(usuario, erroBloqueio);
  }
}

registrarCallbackSessaoExpirada((mensagem) => {
  if (sessaoEmMemoria !== null) {
    notificarObservadores(null, mensagem);
  }
});

export function observarSessao(aoMudar: ObservadorSessao): () => void {
  purgarDadosSensiveisLocalStorage();
  observadores.add(aoMudar);

  if (sessaoEmMemoria) {
    aoMudar(sessaoEmMemoria);
  } else {
    void requisitarApi<{ sessao: UsuarioSessao }>('/api/auth/session', {
      silencioso401: true,
    })
      .then((res) => {
        if (res?.sessao && typeof res.sessao.uid === 'string') {
          sessaoEmMemoria = res.sessao;
          aoMudar(res.sessao);
        } else {
          aoMudar(null);
        }
      })
      .catch(() => {
        aoMudar(null);
      });
  }

  return () => {
    observadores.delete(aoMudar);
  };
}

export async function consultarStatusBootstrap(): Promise<StatusBootstrap> {
  const res = await requisitarApi<StatusBootstrap>('/api/auth/bootstrap-status', {
    autenticado: false,
  });
  if (typeof res?.precisaBootstrap !== 'boolean') {
    throw new Error('Não foi possível verificar o estado inicial do servidor.');
  }
  return res;
}

export async function configurarSuperAdminInicial(params: {
  nome: string;
  email: string;
  senha: string;
}): Promise<ResultadoAuth> {
  const nome = sanitizarTexto(params.nome, 80);
  if (!nome) {
    throw new Error('Informe seu nome completo.');
  }
  const emailCheck = validarEmail(params.email);
  if (!emailCheck.valido) {
    throw new Error(emailCheck.erro || 'E-mail inválido.');
  }
  const forca = validarForcaSenha(params.senha);
  if (!forca.valido) {
    throw new Error(forca.erro);
  }

  const res = await requisitarApi<{ token: string; sessao: UsuarioSessao }>(
    '/api/auth/bootstrap-superadmin',
    {
      metodo: 'POST',
      autenticado: false,
      corpo: {
        nome,
        email: emailCheck.emailNormalizado,
        senha: params.senha,
      },
    }
  );
  if (
    typeof res?.token !== 'string' ||
    !res.token.trim() ||
    !res.sessao ||
    typeof res.sessao.uid !== 'string'
  ) {
    throw new Error(
      'Resposta de autenticação incompleta recebida do servidor. Recarregue a página e tente novamente.'
    );
  }
  definirTokenSessao(res.token);
  notificarObservadores(res.sessao);
  return { sessao: res.sessao };
}

/**
 * Revalida a sessão ativa diretamente no servidor ao navegar entre abas protegidas.
 */
export async function validarAcessoUsuarioAtual(
  _usuario: UsuarioSessao
): Promise<{
  permitido: boolean;
  mensagem?: string;
  sessaoAtualizada?: UsuarioSessao;
}> {
  if (!obterTokenSessao() && !sessaoEmMemoria) {
    notificarObservadores(null);
    return { permitido: false, mensagem: 'Sua sessão expirou. Entre novamente.' };
  }

  try {
    const res = await requisitarApi<{ sessao: UsuarioSessao }>('/api/auth/session');
    if (!res?.sessao || typeof res.sessao.uid !== 'string') {
      throw new Error('Sua sessão expirou. Entre novamente.');
    }
    sessaoEmMemoria = res.sessao;
    return { permitido: true, sessaoAtualizada: res.sessao };
  } catch (err) {
    definirTokenSessao(null);
    const msg =
      err instanceof Error ? err.message : 'Sua sessão expirou. Entre novamente.';
    notificarObservadores(null, msg);
    return { permitido: false, mensagem: msg };
  }
}

export async function entrarComEmailSenha(params: {
  identificador?: string;
  email?: string;
  senha: string;
}): Promise<ResultadoAuth> {
  const identCheck = validarIdentificadorLogin(
    params.identificador ?? params.email ?? ''
  );
  if (!identCheck.valido) {
    throw new Error(identCheck.erro || 'Usuário inválido.');
  }
  if (!params.senha) {
    throw new Error('Informe sua senha.');
  }

  const res = await requisitarApi<{ token: string; sessao: UsuarioSessao }>(
    '/api/auth/login',
    {
      metodo: 'POST',
      autenticado: false,
      corpo: {
        identificador: identCheck.identificadorNormalizado,
        senha: params.senha,
      },
    }
  );

  if (
    typeof res?.token !== 'string' ||
    !res.token.trim() ||
    !res.sessao ||
    typeof res.sessao.uid !== 'string'
  ) {
    throw new Error(
      'Resposta de autenticação incompleta recebida do servidor. Recarregue a página e tente novamente.'
    );
  }

  definirTokenSessao(res.token);
  notificarObservadores(res.sessao);
  return { sessao: res.sessao };
}

export async function solicitarPrimeiroAcesso(params: {
  nome: string;
  cpf: string;
  senha: string;
  aceitouTermos: boolean;
}): Promise<{ pendente: boolean; mensagem: string }> {
  const nome = sanitizarTexto(params.nome, 80);
  if (!nome) {
    throw new Error('Informe seu nome completo para solicitar acesso.');
  }
  const cpfCheck = validarCpf(params.cpf);
  if (!cpfCheck.valido) {
    throw new Error(cpfCheck.erro || 'CPF inválido.');
  }
  const forca = validarForcaSenha(params.senha);
  if (!forca.valido) {
    throw new Error(forca.erro);
  }
  if (!params.aceitouTermos) {
    throw new Error(
      'É obrigatório ler e concordar com os Termos de Uso e com a Política de Privacidade.'
    );
  }

  return requisitarApi<{ pendente: boolean; mensagem: string }>(
    '/api/auth/register',
    {
      metodo: 'POST',
      autenticado: false,
      corpo: {
        nome,
        cpf: cpfCheck.cpfFormatado,
        senha: params.senha,
        aceitouTermos: true,
      },
    }
  );
}

/**
 * Solicita redefinição de senha mantendo resposta genérica no servidor.
 */
export async function solicitarRecuperacaoSenha(
  identificadorBruto: string
): Promise<string> {
  const identCheck = validarIdentificadorLogin(identificadorBruto);
  if (!identCheck.valido) {
    throw new Error(
      identCheck.erro || 'Informe seu e-mail, matrícula ou CPF.'
    );
  }

  const res = await requisitarApi<{ mensagem: string }>(
    '/api/auth/forgot-password',
    {
      metodo: 'POST',
      autenticado: false,
      corpo: { identificador: identCheck.identificadorNormalizado },
    }
  );
  return res.mensagem;
}

export async function verificarCodigoRedefinicao(params: {
  resetToken?: string | null;
}): Promise<{ emailMascarado: string; identificadorMascarado?: string }> {
  if (!params.resetToken) {
    throw new Error('Link de redefinição inválido.');
  }

  return requisitarApi<{
    emailMascarado: string;
    identificadorMascarado?: string;
  }>(
    `/api/auth/reset-token/${encodeURIComponent(params.resetToken)}`,
    { autenticado: false }
  );
}

export async function concluirRedefinicaoSenha(params: {
  resetToken?: string | null;
  novaSenha: string;
  confirmarSenha: string;
}): Promise<void> {
  const validacao = validarAlteracaoSenha({
    novaSenha: params.novaSenha,
    confirmarSenha: params.confirmarSenha,
    exigirAtual: false,
  });
  if (!validacao.valido) {
    throw new Error(validacao.erro);
  }
  if (!params.resetToken) {
    throw new Error('Token de redefinição ausente.');
  }

  await requisitarApi<{ mensagem: string }>('/api/auth/reset-password', {
    metodo: 'POST',
    autenticado: false,
    corpo: {
      token: params.resetToken,
      novaSenha: params.novaSenha,
      confirmarSenha: params.confirmarSenha,
    },
  });
}

/**
 * Permite ao usuário autenticado alterar a própria senha em "Minha conta".
 */
export async function alterarSenhaUsuarioAtual(params: {
  usuario: UsuarioSessao;
  senhaAtual: string;
  novaSenha: string;
  confirmarSenha: string;
}): Promise<void> {
  const validacao = validarAlteracaoSenha({
    senhaAtual: params.senhaAtual,
    novaSenha: params.novaSenha,
    confirmarSenha: params.confirmarSenha,
    exigirAtual: true,
  });
  if (!validacao.valido) {
    throw new Error(validacao.erro);
  }

  await requisitarApi<{ mensagem: string }>('/api/auth/change-password', {
    metodo: 'POST',
    corpo: {
      senhaAtual: params.senhaAtual,
      novaSenha: params.novaSenha,
      confirmarSenha: params.confirmarSenha,
    },
  });
}

/**
 * Permite ao usuário autenticado atualizar seu nome de exibição e função em "Minha conta".
 */
export async function atualizarPerfilUsuarioAtual(params: {
  nome: string;
  funcao?: string;
}): Promise<UsuarioSessao> {
  const nome = sanitizarTexto(params.nome, 80);
  const funcao = sanitizarTexto(params.funcao ?? '', 80);
  if (!nome) {
    throw new Error('Informe seu nome completo.');
  }

  const res = await requisitarApi<{ sessao: UsuarioSessao; mensagem?: string }>(
    '/api/auth/perfil',
    {
      metodo: 'PATCH',
      corpo: { nome, funcao },
    }
  );

  if (!res?.sessao || typeof res.sessao.uid !== 'string') {
    throw new Error('Não foi possível confirmar os dados atualizados no servidor.');
  }

  notificarObservadores(res.sessao);
  return res.sessao;
}

export async function excluirPropriaConta(params: {
  senhaAtual: string;
  confirmarExclusao: boolean;
}): Promise<string> {
  if (!params.confirmarExclusao) {
    throw new Error(
      'Confirme que está ciente da exclusão permanente da sua conta e dados pessoais.'
    );
  }
  if (!params.senhaAtual) {
    throw new Error('Informe sua senha atual para confirmar a exclusão.');
  }

  const res = await requisitarApi<{ ok: boolean; mensagem: string }>(
    '/api/auth/conta',
    {
      metodo: 'DELETE',
      corpo: {
        senhaAtual: params.senhaAtual,
        confirmarExclusao: true,
      },
    }
  );

  definirTokenSessao(null);
  purgarDadosSensiveisLocalStorage();
  limparPreferenciasLocaisNavegador();
  notificarObservadores(null);
  return res.mensagem || 'Sua conta e seus dados pessoais foram excluídos com sucesso.';
}

export async function encerrarSessao(): Promise<void> {
  try {
    if (obterTokenSessao() || sessaoEmMemoria) {
      await requisitarApi<{ ok: boolean }>('/api/auth/logout', {
        metodo: 'POST',
        silencioso401: true,
      });
    }
  } catch {
    // Ignora erro caso a sessão já tenha expirado no servidor
  } finally {
    definirTokenSessao(null);
    purgarDadosSensiveisLocalStorage();
    notificarObservadores(null);
  }
}

export function obterSessaoAtualMemoria(): UsuarioSessao | null {
  return sessaoEmMemoria;
}
