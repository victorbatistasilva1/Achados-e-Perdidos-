import { LogOut, Package, Shield, User } from 'lucide-react';
import type { UsuarioSessao } from '../types/sigap';
import { formatarDataBR, rotuloPerfil } from '../utils/sigapLogic';

export type AbaSigap = 'objetos' | 'admin' | 'conta';

interface CabecalhoProps {
  aguardando: number;
  devolvidos: number;
  usuario?: UsuarioSessao | null;
  abaAtiva?: AbaSigap;
  aoMudarAba?: (aba: AbaSigap) => void;
  aoSair?: () => void;
}

/**
 * Cabeçalho institucional minimalista do SIGAP com logo oficial do campus
 * e navegação contextual por perfil de acesso.
 */
export function Cabecalho({
  aguardando,
  devolvidos,
  usuario,
  abaAtiva = 'objetos',
  aoMudarAba,
  aoSair,
}: CabecalhoProps) {
  const podeVerPainelAdmin =
    Boolean(usuario) &&
    (usuario!.perfil === 'superadmin' || usuario!.perfil === 'admin');

  const podeNavegar = Boolean(usuario);

  return (
    <>
      <header className="cabecalho">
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
              <div className="cabecalho-sistema">
                <h1 className="cabecalho-titulo">SIGAP</h1>
                <p className="cabecalho-legenda">
                  Sistema de Gestão de Achados &amp; Perdidos · Sala D3
                </p>
              </div>
            </div>
          </div>

          {usuario && (
            <div className="cabecalho-direita">
              <div className="contadores" aria-label="Resumo dos objetos registrados">
                <div className="contador contador-aguardando">
                  <span className="contador-numero" data-testid="contador-aguardando">
                    {aguardando}
                  </span>
                  <span className="contador-rotulo">Aguardando dono</span>
                </div>
                <div className="contador contador-devolvidos">
                  <span className="contador-numero" data-testid="contador-devolvidos">
                    {devolvidos}
                  </span>
                  <span className="contador-rotulo">Devolvidos</span>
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
            </div>
          )}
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
          </div>
        </nav>
      )}
    </>
  );
}
