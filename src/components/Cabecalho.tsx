import {
  CheckCircle2,
  Clock,
  Info,
  LogOut,
  Moon,
  Package,
  Shield,
  Sun,
  User,
} from 'lucide-react';
import type { UsuarioSessao } from '../types/sigap';
import { formatarDataBR, rotuloPerfil } from '../utils/sigapLogic';
import { ParticulasDecorativas } from './Ilustracoes3D';
import { LogoSigap } from './LogoSigap';

export type AbaSigap = 'objetos' | 'admin' | 'conta' | 'sobre';
export type TemaSigap = 'claro' | 'escuro';

interface CabecalhoProps {
  aguardando: number;
  devolvidos: number;
  usuario?: UsuarioSessao | null;
  abaAtiva?: AbaSigap;
  aoMudarAba?: (aba: AbaSigap) => void;
  aoSair?: () => void;
  tema: TemaSigap;
  aoAlternarTema: () => void;
}

/**
 * Cabeçalho institucional do SIGAP com logo oficial do campus,
 * alternância de tema claro/escuro e navegação contextual por perfil de acesso.
 */
export function Cabecalho({
  aguardando,
  devolvidos,
  usuario,
  abaAtiva = 'objetos',
  aoMudarAba,
  aoSair,
  tema,
  aoAlternarTema,
}: CabecalhoProps) {
  const podeVerPainelAdmin =
    Boolean(usuario) &&
    (usuario!.perfil === 'superadmin' || usuario!.perfil === 'admin');

  const podeNavegar = Boolean(usuario);
  const temaEscuro = tema === 'escuro';

  return (
    <>
      <header className="cabecalho">
        <ParticulasDecorativas variante="clara" />
        <div className="cabecalho-interno">
          <div className="cabecalho-marca">
            <div className="cabecalho-identidade">
              <img
                src="/assets/logos/logo-campus-negativa.png"
                alt="IFRN Campus Natal - Centro Histórico"
                className="cabecalho-logo-ifrn"
                referrerPolicy="no-referrer"
              />
              <span className="cabecalho-divisor" aria-hidden="true" />
              <div className="cabecalho-sigap-marca">
                <LogoSigap modo="emblema" variante="clara" tamanho="sm" />
                <div className="cabecalho-sistema">
                  <h1 className="cabecalho-titulo">SIGAP</h1>
                  <p className="cabecalho-legenda">
                    Sistema de Gestão de Achados &amp; Perdidos · Sala D3
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="cabecalho-direita">
            {usuario && (
              <>
                <div className="contadores" aria-label="Resumo dos objetos registrados">
                  <div className="contador contador-aguardando">
                    <span className="contador-numero" data-testid="contador-aguardando">
                      {aguardando}
                    </span>
                    <span className="contador-rotulo">
                      <Clock size={12} aria-hidden="true" />
                      <span>Aguardando dono</span>
                    </span>
                  </div>
                  <div className="contador contador-devolvidos">
                    <span className="contador-numero" data-testid="contador-devolvidos">
                      {devolvidos}
                    </span>
                    <span className="contador-rotulo">
                      <CheckCircle2 size={12} aria-hidden="true" />
                      <span>Devolvidos</span>
                    </span>
                  </div>
                </div>

                <div className="usuario-barra">
                  <div className="usuario-info">
                    <span className="usuario-nome" title={usuario.email}>
                      {usuario.nome}
                    </span>
                    <span className="usuario-perfil-sub">
                      {rotuloPerfil(usuario.perfil)}
                      {usuario.perfil === 'bolsista' && usuario.acessoValidoAte
                        ? ` · até ${formatarDataBR(usuario.acessoValidoAte)}`
                        : ''}
                    </span>
                  </div>
                  {aoSair && (
                    <button type="button" className="btn-sair" onClick={aoSair}>
                      <LogOut size={15} aria-hidden="true" />
                      <span>Sair</span>
                    </button>
                  )}
                </div>
              </>
            )}

            <button
              type="button"
              className="btn-tema"
              onClick={aoAlternarTema}
              aria-label={temaEscuro ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
              aria-pressed={temaEscuro}
              data-testid="btn-alternar-tema"
            >
              {temaEscuro ? (
                <Sun size={15} aria-hidden="true" />
              ) : (
                <Moon size={15} aria-hidden="true" />
              )}
              <span>{temaEscuro ? 'Tema claro' : 'Tema escuro'}</span>
            </button>
          </div>
        </div>
      </header>

      {podeNavegar && aoMudarAba && (
        <nav className="nav-principal" aria-label="Navegação do sistema">
          <div className="nav-principal-interno">
            <button
              type="button"
              className={`nav-aba ${abaAtiva === 'objetos' ? 'nav-aba-ativa' : ''}`}
              onClick={() => aoMudarAba('objetos')}
            >
              <Package size={15} aria-hidden="true" />
              <span>Objetos</span>
            </button>

            {podeVerPainelAdmin && (
              <button
                type="button"
                className={`nav-aba ${abaAtiva === 'admin' ? 'nav-aba-ativa' : ''}`}
                onClick={() => aoMudarAba('admin')}
                data-testid="nav-painel-admin"
              >
                <Shield size={15} aria-hidden="true" />
                <span>Painel administrativo</span>
              </button>
            )}

            <button
              type="button"
              className={`nav-aba ${abaAtiva === 'conta' ? 'nav-aba-ativa' : ''}`}
              onClick={() => aoMudarAba('conta')}
              data-testid="nav-minha-conta"
            >
              <User size={15} aria-hidden="true" />
              <span>Minha conta</span>
            </button>

            <button
              type="button"
              className={`nav-aba ${abaAtiva === 'sobre' ? 'nav-aba-ativa' : ''}`}
              onClick={() => aoMudarAba('sobre')}
              data-testid="nav-sobre"
            >
              <Info size={15} aria-hidden="true" />
              <span>Sobre o SIGAP</span>
            </button>
          </div>
        </nav>
      )}
    </>
  );
}
