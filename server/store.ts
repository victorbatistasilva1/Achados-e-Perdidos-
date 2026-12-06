import fs from 'node:fs';
import path from 'node:path';
import { gerarHashSenhaServidor, hashSha256Hex } from './crypto.ts';
import {
  CAMPUS_ID,
  validarEmail,
  type ItemAchadoServidor,
  type PerfilUsuario,
} from './validation.ts';

export interface UsuarioArmazenado {
  id: string;
  uid: string;
  nome: string;
  email: string;
  matricula?: string;
  cpf?: string;
  identificadorLogin?: string;
  perfil: PerfilUsuario;
  ativo: boolean;
  arquivado: boolean;
  pendenteAprovacao: boolean;
  acessoValidoAte: string | null;
  criadoPor: string;
  criadoEm: string;
  atualizadoEm: string;
  arquivadoEm?: string;
  arquivadoPor?: string;
  senhaHash: string;
  termosAceitosEm?: string;
  versaoTermosAceitos?: string;
}

export interface ResetTokenArmazenado {
  tokenHash: string;
  uid: string;
  email: string;
  tipo: 'ativacao' | 'redefinicao';
  expiraEm: number;
  usado: boolean;
}

export interface SessaoArmazenada {
  tokenHash: string;
  uid: string;
  criadoEm: number;
  expiraEm: number;
  revogada: boolean;
}

export interface EventoAuditoriaServidor {
  id: string;
  criadoEm: string;
  acao: string;
  atorUid: string;
  atorEmail: string;
  atorPerfil: string;
  alvoTipo: string;
  alvoId: string;
  detalhes: string;
}

export type TipoDireitoLgpdServidor =
  | 'confirmacao_acesso'
  | 'correcao'
  | 'eliminacao_anonimizacao'
  | 'revogacao_consentimento'
  | 'informacoes_compartilhamento'
  | 'outro';

export type StatusSolicitacaoLgpdServidor = 'pendente' | 'em_analise' | 'atendida';

export interface SolicitacaoLgpdServidor {
  id: string;
  protocolo: string;
  nome: string;
  emailContato: string;
  identificadorOpcional?: string;
  tipoDireito: TipoDireitoLgpdServidor;
  detalhes: string;
  status: StatusSolicitacaoLgpdServidor;
  observacaoResposta?: string;
  respondidoPor?: string;
  criadoEm: string;
  atualizadoEm: string;
}

export interface EstadoBancoSigap {
  usuarios: UsuarioArmazenado[];
  itens: ItemAchadoServidor[];
  contadorItens: number;
  resetTokens: ResetTokenArmazenado[];
  sessoes: SessaoArmazenada[];
  auditLogs: EventoAuditoriaServidor[];
  lgpdRequests: SolicitacaoLgpdServidor[];
  contadorLgpd: number;
}

function criarItensIniciais(): ItemAchadoServidor[] {
  return [
    {
      id: 'seed-sig-0001',
      codigo: 'SIG-0001',
      nome: 'Casaco cinza do IFRN',
      descricao: 'Casaco de moletom cinza com brasão do IFRN no peito.',
      local: 'Sala de aula',
      sala: 'D3',
      turno: 'Noturno',
      dataAchado: '2026-12-02',
      status: 'devolvido',
      campus: CAMPUS_ID,
      encontradoPor: 'Carlos Lima',
      encontradoPorTipo: 'Aluno',
      encontradoPorMatricula: '20241045120',
      registradoPor: 'Secretaria Acadêmica',
      criadoEm: '2026-12-02T21:15:00.000Z',
      donoNome: 'Maria Souza',
      donoTipo: 'Aluno',
      donoMatricula: '20241012345',
      devolvidoEm: '2026-12-03T14:20:00.000Z',
      devolvidoPor: 'Secretaria Acadêmica',
    },
    {
      id: 'seed-sig-0002',
      codigo: 'SIG-0002',
      nome: 'Calculadora científica Casio fx-82',
      descricao: 'Modelo preto sem capa protetora, deixada sobre a mesa de estudos.',
      local: 'Biblioteca',
      sala: '',
      turno: 'Vespertino',
      dataAchado: '2026-12-03',
      status: 'aguardando',
      campus: CAMPUS_ID,
      encontradoPor: 'Ana Beatriz',
      encontradoPorTipo: 'Servidor',
      registradoPor: 'Secretaria Acadêmica',
      criadoEm: '2026-12-03T16:40:00.000Z',
    },
    {
      id: 'seed-sig-0003',
      codigo: 'SIG-0003',
      nome: 'Garrafa térmica azul com adesivo de coqueiro',
      descricao: 'Garrafa metálica azul de 500 ml com tampa preta.',
      local: 'Pátio',
      sala: '',
      turno: 'Matutino',
      dataAchado: '2026-12-04',
      status: 'aguardando',
      campus: CAMPUS_ID,
      encontradoPor: 'Lucas Ferreira',
      encontradoPorTipo: 'Aluno',
      encontradoPorMatricula: '20251038410',
      registradoPor: 'Secretaria Acadêmica',
      criadoEm: '2026-12-04T09:10:00.000Z',
    },
  ];
}

export class StoreSigap {
  private readonly arquivo: string;
  private estado: EstadoBancoSigap;
  private fila: Promise<unknown> = Promise.resolve();

  constructor(arquivoStore?: string) {
    this.arquivo =
      arquivoStore ||
      path.resolve(process.cwd(), '.sigap-data', 'sigap-store.json');
    this.estado = this.carregarOuInicializar();
  }

  private carregarOuInicializar(): EstadoBancoSigap {
    const dir = path.dirname(this.arquivo);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    }

    if (fs.existsSync(this.arquivo)) {
      try {
        const bruto = fs.readFileSync(this.arquivo, 'utf8');
        const parsed = JSON.parse(bruto) as Partial<EstadoBancoSigap>;
        return {
          usuarios: Array.isArray(parsed.usuarios) ? parsed.usuarios : [],
          itens: Array.isArray(parsed.itens) ? parsed.itens : criarItensIniciais(),
          contadorItens:
            typeof parsed.contadorItens === 'number' ? parsed.contadorItens : 3,
          resetTokens: Array.isArray(parsed.resetTokens) ? parsed.resetTokens : [],
          sessoes: Array.isArray(parsed.sessoes) ? parsed.sessoes : [],
          auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
          lgpdRequests: Array.isArray(parsed.lgpdRequests) ? parsed.lgpdRequests : [],
          contadorLgpd:
            typeof parsed.contadorLgpd === 'number' ? parsed.contadorLgpd : 0,
        };
      } catch {
        // fallback controlado se arquivo estiver corrompido
      }
    }

    const inicial: EstadoBancoSigap = {
      usuarios: [],
      itens: criarItensIniciais(),
      contadorItens: 3,
      resetTokens: [],
      sessoes: [],
      auditLogs: [],
      lgpdRequests: [],
      contadorLgpd: 0,
    };
    this.persistirSincrono(inicial);
    return inicial;
  }

  private persistirSincrono(estado: EstadoBancoSigap): void {
    const dir = path.dirname(this.arquivo);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    }
    const tmp = `${this.arquivo}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(estado, null, 2), {
      encoding: 'utf8',
      mode: 0o600,
    });
    fs.renameSync(tmp, this.arquivo);
  }

  async executarExclusivo<T>(
    fn: (estado: EstadoBancoSigap) => Promise<T> | T
  ): Promise<T> {
    const tarefa = this.fila.then(async () => {
      const resultado = await fn(this.estado);
      // Limita retenção de sessões expiradas e logs em memória/arquivo
      const agora = Date.now();
      this.estado.sessoes = this.estado.sessoes.filter(
        (s) => !s.revogada && s.expiraEm > agora
      );
      this.estado.resetTokens = this.estado.resetTokens.filter(
        (t) => !t.usado && t.expiraEm > agora
      );
      if (this.estado.auditLogs.length > 2000) {
        this.estado.auditLogs = this.estado.auditLogs.slice(0, 2000);
      }
      if (!Array.isArray(this.estado.lgpdRequests)) {
        this.estado.lgpdRequests = [];
      }
      if (this.estado.lgpdRequests.length > 500) {
        this.estado.lgpdRequests = this.estado.lgpdRequests.slice(0, 500);
      }
      this.persistirSincrono(this.estado);
      return resultado;
    });

    this.fila = tarefa.catch(() => undefined);
    return tarefa;
  }

  obterSnapshot(): Readonly<EstadoBancoSigap> {
    return this.estado;
  }

  registrarAuditoria(
    estado: EstadoBancoSigap,
    evento: Omit<EventoAuditoriaServidor, 'id' | 'criadoEm'>
  ): void {
    const registro: EventoAuditoriaServidor = {
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      criadoEm: new Date().toISOString(),
      ...evento,
    };
    estado.auditLogs.unshift(registro);
  }

  async sincronizarSuperAdminDeEnv(): Promise<void> {
    const emailBruto = (process.env.SIGAP_SUPERADMIN_EMAIL || '').trim();
    const senhaEnv = process.env.SIGAP_SUPERADMIN_PASSWORD || '';
    if (!emailBruto && !senhaEnv) {
      return;
    }
    const emailCheck = validarEmail(emailBruto);
    if (
      !emailCheck.valido ||
      senhaEnv.length < 8 ||
      !/[A-Za-z]/.test(senhaEnv) ||
      !/[0-9]/.test(senhaEnv)
    ) {
      console.warn(
        '[SIGAP] Configuração SIGAP_SUPERADMIN_EMAIL / SIGAP_SUPERADMIN_PASSWORD inválida (exige e-mail válido e senha com mínimo 8 caracteres contendo letras e números). Sincronização ignorada.'
      );
      return;
    }

    const emailEnv = emailCheck.emailNormalizado;

    await this.executarExclusivo(async (estado) => {
      const agora = new Date().toISOString();
      const hash = await gerarHashSenhaServidor(senhaEnv);
      const existente = estado.usuarios.find(
        (u) => u.perfil === 'superadmin' && !u.arquivado
      );
      const superUid = existente?.uid || `usr-${hashSha256Hex(emailEnv).slice(0, 16)}`;

      for (const u of estado.usuarios) {
        if (!u.arquivado && u.uid !== superUid && u.email === emailEnv) {
          u.arquivado = true;
          u.ativo = false;
          u.arquivadoEm = agora;
          u.arquivadoPor = 'env';
          u.atualizadoEm = agora;
        }
      }

      if (existente) {
        existente.email = emailEnv;
        existente.id = emailEnv;
        existente.identificadorLogin = emailEnv;
        existente.ativo = true;
        existente.arquivado = false;
        existente.pendenteAprovacao = false;
        existente.senhaHash = hash;
        existente.atualizadoEm = agora;
      } else {
        estado.usuarios.push({
          id: emailEnv,
          uid: superUid,
          nome: 'Administrador Geral',
          email: emailEnv,
          identificadorLogin: emailEnv,
          perfil: 'superadmin',
          ativo: true,
          arquivado: false,
          pendenteAprovacao: false,
          acessoValidoAte: null,
          criadoPor: 'env',
          criadoEm: agora,
          atualizadoEm: agora,
          senhaHash: hash,
        });
      }
      this.registrarAuditoria(estado, {
        acao: 'SUPERADMIN_SINCRONIZADO_ENV',
        atorUid: 'sistema',
        atorEmail: emailEnv,
        atorPerfil: 'sistema',
        alvoTipo: 'usuario',
        alvoId: emailEnv,
        detalhes: 'Administrador geral sincronizado a partir de variáveis de ambiente.',
      });
    });
  }
}
