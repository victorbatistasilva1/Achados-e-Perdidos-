import {
  BellRing,
  ChevronRight,
  Compass,
  ExternalLink,
  FileText,
  Info,
  Loader2,
  LogIn,
  LogOut,
  Mail,
  Menu,
  Moon,
  Package,
  Search,
  Shield,
  ShieldCheck,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { VERSAO_ATUAL_SIGAP } from '../config/atualizacoes';
import {
  HORARIO_ATENDIMENTO,
  PORTAL_CAMPUS_URL,
  SALA_ENTREGA,
  SETORES_SIGLA,
} from '../config/instituicao';
import type { UsuarioSessao } from '../types/sigap';
import { baixarGuiaIdentidadeVisualPdf } from '../utils/exportLogoSigap';
import { formatarDataBR, rotuloFuncaoUsuario } from '../utils/sigapLogic';
import { LogoSigap } from './LogoSigap';
import { PWAInstallButton } from './PWAInstallButton';

export type AbaSigap =
  | 'objetos'
  | 'acervo'
  | 'admin'
  | 'conta'
  | 'sobre'
  | 'privacidade'
  | 'termos'
  | 'titular';
export type TemaSigap = 'claro' | 'escuro';

interface MenuLateralProps {
  usuario?: UsuarioSessao | null;
  abaAtiva?: AbaSigap;
  aoMudarAba: (aba: AbaSigap) => void;
  aoAbrirTutorial?: () => void;
  aoAbrirAtualizacoes?: () => void;
  aoSair?: () => void;
  tema: TemaSigap;
  aoAlternarTema: () => void;
  menuAberto?: boolean;
  aoAlterarMenuAberto?: (aberto: boolean) => void;
  btnMobileRef?: RefObject<HTMLButtonElement | null>;
}

function obterIniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return 'SG';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

/**
 * Painel lateral de navegação sem cabeçalho superior.
 * Permanece recolhido na lateral esquerda em telas amplas e abre como gaveta móvel via cabeçalho no smartphone.
 */
export function MenuLateral({
  usuario,
  abaAtiva = 'objetos',
  aoMudarAba,
  aoAbrirTutorial,
  aoAbrirAtualizacoes,
  aoSair,
  tema,
  aoAlternarTema,
  menuAberto: menuAbertoProp,
  aoAlterarMenuAberto,
  btnMobileRef,
}: MenuLateralProps) {
  const [menuAbertoInterno, setMenuAbertoInterno] = useState(false);
  const [baixandoGuiaPdf, setBaixandoGuiaPdf] = useState(false);
  const btnMenuRef = useRef<HTMLButtonElement | null>(null);

  const menuAberto = menuAbertoProp ?? menuAbertoInterno;
  const definirMenuAberto = (proximo: boolean) => {
    if (aoAlterarMenuAberto) {
      aoAlterarMenuAberto(proximo);
    } else {
      setMenuAbertoInterno(proximo);
    }
  };

  const podeVerPainelAdmin =
    Boolean(usuario) &&
    (usuario!.perfil === 'superadmin' || usuario!.perfil === 'admin');
  const temaEscuro = tema === 'escuro';

  useEffect(() => {
    if (!menuAberto) return;

    function aoPressionarEsc(evento: KeyboardEvent) {
      if (evento.key === 'Escape') {
        if (
          evento.defaultPrevented ||
          document.querySelector('[role="dialog"], [role="alertdialog"]')
        ) {
          return;
        }
        evento.preventDefault();
        if (aoAlterarMenuAberto) {
          aoAlterarMenuAberto(false);
        } else {
          setMenuAbertoInterno(false);
        }
        window.setTimeout(() => {
          if (window.innerWidth <= 860) {
            btnMobileRef?.current?.focus();
          } else {
            btnMenuRef.current?.focus();
          }
        }, 0);
      }
    }

    document.addEventListener('keydown', aoPressionarEsc);
    return () => document.removeEventListener('keydown', aoPressionarEsc);
  }, [menuAberto, aoAlterarMenuAberto, btnMobileRef]);

  function alternarMenu() {
    definirMenuAberto(!menuAberto);
  }

  function fecharMenu() {
    definirMenuAberto(false);
  }

  function navegarPara(aba: AbaSigap) {
    aoMudarAba(aba);
    if (window.innerWidth <= 860) {
      definirMenuAberto(false);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <>
      {menuAberto && (
        <div
          className="painel-lateral-fundo"
          role="presentation"
          onClick={fecharMenu}
        />
      )}

      <aside
        id="painel-lateral-sigap"
        className={`painel-lateral ${
          menuAberto ? 'painel-lateral-aberto' : 'painel-lateral-recolhido'
        }`}
        aria-label="Menu lateral de navegação"
      >
        <div className="painel-lateral-topo">
          <div className="painel-lateral-marca">
            <LogoSigap
              modo="emblema"
              variante="clara"
              tamanho="sm"
              simplificado={!menuAberto}
            />
            {menuAberto && (
              <div className="painel-lateral-marca-textos">
                <strong className="painel-lateral-sigla">SIGAP</strong>
                <span className="painel-lateral-setor">
                  {SETORES_SIGLA} · {SALA_ENTREGA}
                </span>
              </div>
            )}
          </div>

          <button
            ref={btnMenuRef}
            type="button"
            className="painel-lateral-btn-menu"
            onClick={alternarMenu}
            aria-expanded={menuAberto}
            aria-controls="menu-lateral-opcoes"
            aria-label={menuAberto ? 'Recolher menu lateral' : 'Abrir opções do menu'}
            data-testid="btn-menu-principal"
          >
            {menuAberto ? (
              <>
                <X size={18} aria-hidden="true" />
                <span>Fechar</span>
              </>
            ) : (
              <>
                <Menu size={19} aria-hidden="true" />
                <span>Menu</span>
              </>
            )}
          </button>
        </div>

        {menuAberto ? (
          <div id="menu-lateral-opcoes" className="painel-lateral-corpo">
            {usuario && (
              <div className="painel-lateral-usuario">
                <span className="painel-lateral-avatar" aria-hidden="true">
                  {obterIniciais(usuario.nome || usuario.identificadorLogin || usuario.email)}
                </span>
                <div className="painel-lateral-usuario-info">
                  <p
                    className="painel-lateral-usuario-nome"
                    title={usuario.identificadorLogin || usuario.email}
                  >
                    {usuario.nome}
                  </p>
                  <p className="painel-lateral-usuario-perfil">
                    {rotuloFuncaoUsuario(usuario)}
                    {usuario.perfil === 'bolsista' && usuario.acessoValidoAte
                      ? ` · até ${formatarDataBR(usuario.acessoValidoAte)}`
                      : ''}
                  </p>
                </div>
              </div>
            )}

            <nav className="painel-lateral-nav" aria-label="Navegação principal">
              <p className="painel-lateral-grupo-titulo">Navegação</p>

              {usuario ? (
                <>
                  <button
                    type="button"
                    className={`painel-lateral-item ${
                      abaAtiva === 'objetos' ? 'painel-lateral-item-ativo' : ''
                    }`}
                    aria-current={abaAtiva === 'objetos' ? 'page' : undefined}
                    onClick={() => navegarPara('objetos')}
                  >
                    <span className="painel-lateral-item-esq">
                      <Package size={17} aria-hidden="true" />
                      <span>Objetos</span>
                    </span>
                    <ChevronRight size={14} aria-hidden="true" />
                  </button>

                  {podeVerPainelAdmin && (
                    <button
                      type="button"
                      className={`painel-lateral-item ${
                        abaAtiva === 'admin' ? 'painel-lateral-item-ativo' : ''
                      }`}
                      aria-current={abaAtiva === 'admin' ? 'page' : undefined}
                      onClick={() => navegarPara('admin')}
                      data-testid="nav-painel-admin"
                    >
                      <span className="painel-lateral-item-esq">
                        <Shield size={17} aria-hidden="true" />
                        <span>Painel administrativo</span>
                      </span>
                      <ChevronRight size={14} aria-hidden="true" />
                    </button>
                  )}

                  <button
                    type="button"
                    className={`painel-lateral-item ${
                      abaAtiva === 'conta' ? 'painel-lateral-item-ativo' : ''
                    }`}
                    aria-current={abaAtiva === 'conta' ? 'page' : undefined}
                    onClick={() => navegarPara('conta')}
                    data-testid="nav-minha-conta"
                  >
                    <span className="painel-lateral-item-esq">
                      <User size={17} aria-hidden="true" />
                      <span>Minha conta</span>
                    </span>
                    <ChevronRight size={14} aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    className={`painel-lateral-item ${
                      abaAtiva === 'acervo' ? 'painel-lateral-item-ativo' : ''
                    }`}
                    aria-current={abaAtiva === 'acervo' ? 'page' : undefined}
                    onClick={() => navegarPara('acervo')}
                    data-testid="nav-acervo-publico"
                  >
                    <span className="painel-lateral-item-esq">
                      <Search size={17} aria-hidden="true" />
                      <span>Acervo público</span>
                    </span>
                    <ChevronRight size={14} aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    className={`painel-lateral-item ${
                      abaAtiva === 'sobre' ? 'painel-lateral-item-ativo' : ''
                    }`}
                    aria-current={abaAtiva === 'sobre' ? 'page' : undefined}
                    onClick={() => navegarPara('sobre')}
                    data-testid="nav-sobre"
                  >
                    <span className="painel-lateral-item-esq">
                      <Info size={17} aria-hidden="true" />
                      <span>Sobre o SIGAP</span>
                    </span>
                    <ChevronRight size={14} aria-hidden="true" />
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className={`painel-lateral-item ${
                      abaAtiva === 'acervo' ? 'painel-lateral-item-ativo' : ''
                    }`}
                    aria-current={abaAtiva === 'acervo' ? 'page' : undefined}
                    onClick={() => navegarPara('acervo')}
                    data-testid="nav-acervo-publico"
                  >
                    <span className="painel-lateral-item-esq">
                      <Search size={17} aria-hidden="true" />
                      <span>Acervo público</span>
                    </span>
                    <ChevronRight size={14} aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    className={`painel-lateral-item ${
                      abaAtiva === 'objetos' ? 'painel-lateral-item-ativo' : ''
                    }`}
                    aria-current={abaAtiva === 'objetos' ? 'page' : undefined}
                    onClick={() => navegarPara('objetos')}
                    data-testid="nav-acesso-login"
                  >
                    <span className="painel-lateral-item-esq">
                      <LogIn size={17} aria-hidden="true" />
                      <span>Acesso ao SIGAP</span>
                    </span>
                    <ChevronRight size={14} aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    className={`painel-lateral-item ${
                      abaAtiva === 'sobre' ? 'painel-lateral-item-ativo' : ''
                    }`}
                    aria-current={abaAtiva === 'sobre' ? 'page' : undefined}
                    onClick={() => navegarPara('sobre')}
                    data-testid="nav-sobre"
                  >
                    <span className="painel-lateral-item-esq">
                      <Info size={17} aria-hidden="true" />
                      <span>Sobre o SIGAP</span>
                    </span>
                    <ChevronRight size={14} aria-hidden="true" />
                  </button>
                </>
              )}
            </nav>

            <div className="painel-lateral-nav" role="group" aria-label="Privacidade e termos">
              <p className="painel-lateral-grupo-titulo">Privacidade e LGPD</p>

              <button
                type="button"
                className={`painel-lateral-item ${
                  abaAtiva === 'privacidade' ? 'painel-lateral-item-ativo' : ''
                }`}
                aria-current={abaAtiva === 'privacidade' ? 'page' : undefined}
                onClick={() => navegarPara('privacidade')}
                data-testid="nav-privacidade"
              >
                <span className="painel-lateral-item-esq">
                  <ShieldCheck size={17} aria-hidden="true" />
                  <span>Política de Privacidade</span>
                </span>
                <ChevronRight size={14} aria-hidden="true" />
              </button>

              <button
                type="button"
                className={`painel-lateral-item ${
                  abaAtiva === 'termos' ? 'painel-lateral-item-ativo' : ''
                }`}
                aria-current={abaAtiva === 'termos' ? 'page' : undefined}
                onClick={() => navegarPara('termos')}
                data-testid="nav-termos"
              >
                <span className="painel-lateral-item-esq">
                  <FileText size={17} aria-hidden="true" />
                  <span>Termos de Uso</span>
                </span>
                <ChevronRight size={14} aria-hidden="true" />
              </button>

              <button
                type="button"
                className={`painel-lateral-item ${
                  abaAtiva === 'titular' ? 'painel-lateral-item-ativo' : ''
                }`}
                aria-current={abaAtiva === 'titular' ? 'page' : undefined}
                onClick={() => navegarPara('titular')}
                data-testid="nav-titular"
              >
                <span className="painel-lateral-item-esq">
                  <Mail size={17} aria-hidden="true" />
                  <span>Canal do Titular</span>
                </span>
                <ChevronRight size={14} aria-hidden="true" />
              </button>
            </div>

            <div className="painel-lateral-nav" role="group" aria-label="Recursos e ajuda">
              <p className="painel-lateral-grupo-titulo">Recursos</p>

              {aoAbrirAtualizacoes && (
                <button
                  type="button"
                  className="painel-lateral-item"
                  onClick={() => {
                    if (window.innerWidth <= 860) definirMenuAberto(false);
                    aoAbrirAtualizacoes();
                  }}
                >
                  <span className="painel-lateral-item-esq">
                    <BellRing size={17} aria-hidden="true" />
                    <span>Novidades (v{VERSAO_ATUAL_SIGAP})</span>
                  </span>
                  <ChevronRight size={14} aria-hidden="true" />
                </button>
              )}

              {usuario && aoAbrirTutorial && (
                <button
                  type="button"
                  className="painel-lateral-item"
                  onClick={() => {
                    if (window.innerWidth <= 860) definirMenuAberto(false);
                    aoAbrirTutorial();
                  }}
                >
                  <span className="painel-lateral-item-esq">
                    <Compass size={17} aria-hidden="true" />
                    <span>Tutorial de uso</span>
                  </span>
                  <ChevronRight size={14} aria-hidden="true" />
                </button>
              )}

              <button
                type="button"
                className="painel-lateral-item"
                disabled={baixandoGuiaPdf}
                data-testid="menu-btn-identidade-visual-pdf"
                onClick={async () => {
                  setBaixandoGuiaPdf(true);
                  try {
                    await baixarGuiaIdentidadeVisualPdf();
                  } finally {
                    setBaixandoGuiaPdf(false);
                  }
                }}
              >
                <span className="painel-lateral-item-esq">
                  {baixandoGuiaPdf ? (
                    <Loader2 size={17} className="girando" aria-hidden="true" />
                  ) : (
                    <FileText size={17} aria-hidden="true" />
                  )}
                  <span>
                    {baixandoGuiaPdf
                      ? 'Baixando identidade (PDF)…'
                      : 'Identidade Visual (PDF)'}
                  </span>
                </span>
                <ChevronRight size={14} aria-hidden="true" />
              </button>

              <PWAInstallButton variante="menu" />

              <a
                className="painel-lateral-item"
                href={PORTAL_CAMPUS_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span className="painel-lateral-item-esq">
                  <ExternalLink size={17} aria-hidden="true" />
                  <span>Portal do Campus</span>
                </span>
              </a>
            </div>

            <div className="painel-lateral-rodape">
              <button
                type="button"
                className="painel-lateral-item"
                onClick={aoAlternarTema}
                aria-label={temaEscuro ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
                aria-pressed={temaEscuro}
                data-testid="btn-alternar-tema"
              >
                <span className="painel-lateral-item-esq">
                  {temaEscuro ? (
                    <Sun size={17} aria-hidden="true" />
                  ) : (
                    <Moon size={17} aria-hidden="true" />
                  )}
                  <span>{temaEscuro ? 'Tema claro' : 'Tema escuro'}</span>
                </span>
              </button>

              {usuario && aoSair && (
                <button
                  type="button"
                  className="painel-lateral-item painel-lateral-item-sair"
                  onClick={() => {
                    definirMenuAberto(false);
                    aoSair();
                  }}
                >
                  <span className="painel-lateral-item-esq">
                    <LogOut size={17} aria-hidden="true" />
                    <span>Sair do sistema</span>
                  </span>
                </button>
              )}

              <p className="painel-lateral-nota">
                {SALA_ENTREGA} · {HORARIO_ATENDIMENTO}
              </p>
              <p className="painel-lateral-conceito">Entre Trilhos e Memórias</p>
            </div>
          </div>
        ) : (
          <div className="painel-lateral-rodape-recolhido">
            {usuario && (
              <span
                className="painel-lateral-avatar painel-lateral-avatar-compacto"
                title={`${usuario.nome} (${rotuloFuncaoUsuario(usuario)})`}
                aria-hidden="true"
              >
                {obterIniciais(usuario.nome || usuario.identificadorLogin || usuario.email)}
              </span>
            )}

            <PWAInstallButton variante="icone" />

            <button
              type="button"
              className="painel-lateral-btn-icone"
              onClick={aoAlternarTema}
              aria-label={temaEscuro ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
              aria-pressed={temaEscuro}
              title={temaEscuro ? 'Tema claro' : 'Tema escuro'}
              data-testid="btn-alternar-tema"
            >
              {temaEscuro ? (
                <Sun size={17} aria-hidden="true" />
              ) : (
                <Moon size={17} aria-hidden="true" />
              )}
            </button>

            {usuario && aoSair && (
              <button
                type="button"
                className="painel-lateral-btn-icone"
                onClick={aoSair}
                aria-label="Sair do sistema"
                title="Sair"
              >
                <LogOut size={17} aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </aside>
    </>
  );
}
