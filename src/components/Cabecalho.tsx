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
import { MarcaGeometricaIFRN, ParticulasDecorativas } from './Ilustracoes3D';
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

function obterIniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return 'SG';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

/**
 * Cabeçalho institucional do SIGAP com gradiente verde-floresta/esmeralda,
 * motivos geométricos do IFRN, indicadores operacionais e navegação contextual.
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
        <MarcaGeometricaIFRN className="cabecalho-ifrn-geometria" />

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
                  <div className="cabecalho-titulo-linha">
                    <h1 className="cabecalho-titulo">SIGAP</h1>
                  </div>
                  <p className="cabecalho-legenda">
                    Secretaria Acadêmica · Sala D3 · Achados &amp; Perdidos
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
                    <span className="contador-icone-wrap" aria-hidden="true">
                      <Clock size={15} />
                    </span>
                    <div className="contador-dados">
                      <span className="contador-numero" data-testid="contador-aguardando">
                        {aguardando}
                      </span>
                      <span className="contador-rotulo">Aguardando dono</span>
                    </div>
                  </div>

                  <div className="contador contador-devolvidos">
                    <span className="contador-icone-wrap" aria-hidden="true">
                      <CheckCircle2 size={15} />
                    </span>
                    <div className="contador-dados">
                      <span className="contador-numero" data-testid="contador-devolvidos">
                        {devolvidos}
                      </span>
                      <span className="contador-rotulo">Devolvidos</span>
                    </div>
                  </div>
                </div>

                <div className="usuario-barra">
                  <div className="usuario-chip">
                    <span className="usuario-avatar" aria-hidden="true">
                      {obterIniciais(usuario.nome || usuario.email)}
                    </span>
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
                  </div>

                  <div className="cabecalho-acoes-compactas">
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

                    {aoSair && (
                      <button type="button" className="btn-sair" onClick={aoSair}>
                        <LogOut size={15} aria-hidden="true" />
                        <span>Sair</span>
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}

            {!usuario && (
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
            )}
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
              <Package size={16} aria-hidden="true" />
              <span>Objetos</span>
            </button>

            {podeVerPainelAdmin && (
              <button
                type="button"
                className={`nav-aba ${abaAtiva === 'admin' ? 'nav-aba-ativa' : ''}`}
                onClick={() => aoMudarAba('admin')}
                data-testid="nav-painel-admin"
              >
                <Shield size={16} aria-hidden="true" />
                <span>Painel administrativo</span>
              </button>
            )}

            <button
              type="button"
              className={`nav-aba ${abaAtiva === 'conta' ? 'nav-aba-ativa' : ''}`}
              onClick={() => aoMudarAba('conta')}
              data-testid="nav-minha-conta"
            >
              <User size={16} aria-hidden="true" />
              <span>Minha conta</span>
            </button>

            <button
              type="button"
              className={`nav-aba ${abaAtiva === 'sobre' ? 'nav-aba-ativa' : ''}`}
              onClick={() => aoMudarAba('sobre')}
              data-testid="nav-sobre"
            >
              <Info size={16} aria-hidden="true" />
              <span>Sobre o SIGAP</span>
            </button>
          </div>
        </nav>
      )}
    </>
  );
}
