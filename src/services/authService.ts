import { SUPERADMIN_EMAIL } from '../config/instituicao';
import type { UsuarioSessao } from '../types/sigap';
import {
  ehSuperAdminEmail,
  validarAlteracaoSenha,
  validarEmail,
  verificarExpiracaoUsuario,
} from '../utils/sigapLogic';
import {
  alterarSenhaLocal,
  concluirRedefinicaoSenhaLocal,
  entrarOuCadastrarLocal,
  obterSessaoLocal,
  sairLocal,
  solicitarRecuperacaoSenhaLocal,
  validarTokenResetLocal,
  verificarSessaoLocalAtual,
} from './localStorageRepo';

export interface ResultadoAuth {
  sessao: UsuarioSessao;
}

const MENSAGEM_RECUPERACAO_PADRAO =
  'Se o e-mail estiver cadastrado, você receberá um link';

export function observarSessao(
  aoMudar: (usuario: UsuarioSessao | null, erroBloqueio?: string) => void
): () => void {
  const statusLocal = verificarSessaoLocalAtual();
  aoMudar(statusLocal.sessao, statusLocal.mensagemBloqueio);
  return () => undefined;
}

/**
 * Revalida se o usuário logado continua ativo e dentro da validade ao acessar views protegidas.
 */
export async function validarAcessoUsuarioAtual(
  usuario: UsuarioSessao
): Promise<{ permitido: boolean; mensagem?: string; sessaoAtualizada?: UsuarioSessao }> {
  if (ehSuperAdminEmail(usuario.email) || usuario.perfil === 'superadmin') {
    return { permitido: true, sessaoAtualizada: usuario };
  }

  const check = verificarSessaoLocalAtual();
  if (!check.sessao) {
    return {
      permitido: false,
      mensagem: check.mensagemBloqueio || 'Sua sessão expirou.',
    };
  }

  const checkDados = verificarExpiracaoUsuario({
    email: check.sessao.email,
    perfil: check.sessao.perfil,
    ativo: check.sessao.ativo,
    acessoValidoAte: check.sessao.acessoValidoAte,
  });

  if (checkDados.bloqueado) {
    sairLocal();
    return { permitido: false, mensagem: checkDados.mensagem };
  }

  return { permitido: true, sessaoAtualizada: check.sessao };
}

export async function entrarComEmailSenha(params: {
  email: string;
  senha: string;
  nome?: string;
  modoCadastro: boolean;
}): Promise<ResultadoAuth> {
  const check = validarEmail(params.email);
  if (!check.valido) {
    throw new Error(check.erro || 'E-mail inválido.');
  }

  if (!params.senha || params.senha.length < 6) {
    throw new Error('A senha deve ter pelo menos 6 caracteres.');
  }

  const sessao = await entrarOuCadastrarLocal({
    email: check.emailNormalizado,
    senha: params.senha,
    nome: params.nome,
    modoCadastro: params.modoCadastro,
  });
  return { sessao };
}

/**
 * Solicita redefinição de senha local mantendo resposta genérica para impedir enumeração de e-mails.
 */
export async function solicitarRecuperacaoSenha(emailBruto: string): Promise<string> {
  const emailCheck = validarEmail(emailBruto);
  if (!emailCheck.valido) {
    throw new Error(emailCheck.erro || 'Informe um e-mail válido.');
  }

  await solicitarRecuperacaoSenhaLocal(emailCheck.emailNormalizado);
  return MENSAGEM_RECUPERACAO_PADRAO;
}

export async function verificarCodigoRedefinicao(params: {
  resetToken?: string | null;
}): Promise<{ email: string }> {
  if (params.resetToken) {
    const email = await validarTokenResetLocal(params.resetToken);
    return { email };
  }

  throw new Error('Link de redefinição inválido.');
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

  if (params.resetToken) {
    await concluirRedefinicaoSenhaLocal({
      token: params.resetToken,
      novaSenha: params.novaSenha,
      confirmarSenha: params.confirmarSenha,
    });
    return;
  }

  throw new Error('Token de redefinição ausente.');
}

/**
 * Permite ao usuário logado alterar a própria senha em "Minha conta".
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

  await alterarSenhaLocal({
    email: params.usuario.email,
    senhaAtual: params.senhaAtual,
    novaSenha: params.novaSenha,
    confirmarSenha: params.confirmarSenha,
  });
}

export async function encerrarSessao(): Promise<void> {
  sairLocal();
}

export { obterSessaoLocal, SUPERADMIN_EMAIL };
