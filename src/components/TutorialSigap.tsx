import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  PackagePlus,
  Search,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CAMPUS_NOME,
  SALA_ENTREGA,
  SETORES_COMPLETOS,
} from '../config/instituicao';
import type { UsuarioSessao } from '../types/sigap';
import { TrilhaEtapasFerroviaria } from './GrafismosSigap';

interface TutorialSigapProps {
  usuario: UsuarioSessao;
  aoConcluir: () => void;
}

interface PassoTutorial {
  id: string;
  titulo: string;
  resumo: string;
  detalhes: string[];
  dica: string;
  icone: 'boas_vindas' | 'registrar' | 'buscar' | 'devolver' | 'conta_admin';
}

/**
 * Tutorial interativo exibido automaticamente no primeiro acesso de cada usuário,
 * apresentando o fluxo completo de operação do SIGAP.
 */
export function TutorialSigap({ usuario, aoConcluir }: TutorialSigapProps) {
  const ehGestor = usuario.perfil === 'superadmin' || usuario.perfil === 'admin';
  const [passoAtual, setPassoAtual] = useState(0);

  const modalRef = useRef<HTMLDivElement | null>(null);
  const btnAvancarRef = useRef<HTMLButtonElement | null>(null);

  const passos = useMemo<PassoTutorial[]>(() => {
    const lista: PassoTutorial[] = [
      {
        id: 'boas-vindas',
        titulo: `Bem-vindo ao SIGAP, ${usuario.nome.split(' ')[0]}`,
        resumo: `Guia rápido do controle de Achados & Perdidos da ${SETORES_COMPLETOS} (${SALA_ENTREGA}) no ${CAMPUS_NOME}.`,
        detalhes: [
          'Use o menu lateral recolhível para alternar entre Objetos, Painel administrativo, Minha conta e Sobre o SIGAP.',
          'Alterne entre o tema claro e escuro diretamente no rodapé do menu lateral.',
        ],
        dica: 'Reveja este tutorial quando quiser pelo menu lateral ou em Sobre o SIGAP.',
        icone: 'boas_vindas',
      },
      {
        id: 'registrar',
        titulo: '01. Registrar objeto encontrado',
        resumo:
          'Cadastre cada pertence recebido pelo formulário da coluna esquerda na tela Objetos.',
        detalhes: [
          'Preencha objeto, descrição opcional, local (ou "Outro local"), sala, data, turno e foto opcional de até 4 MB.',
          'Informe o vínculo de quem encontrou (Aluno, Servidor ou Terceirizado) e salve para gerar o código SIG-XXXX.',
        ],
        dica: 'Anote o código SIG-XXXX na etiqueta física do pertence antes de guardar na Sala D3.',
        icone: 'registrar',
      },
      {
        id: 'buscar',
        titulo: '02. Localizar, filtrar e exportar',
        resumo:
          'Encontre qualquer item em segundos pela barra de busca, situação ou turno.',
        detalhes: [
          'Busque por nome, código SIG-XXXX, descrição ou local; filtre por Aguardando, Devolvidos ou turno.',
          'Use Exportar para baixar a listagem filtrada em PDF, PNG, JPG, Excel, CSV, JSON ou HTML.',
        ],
        dica: 'A exportação respeita automaticamente os filtros ativos na tela.',
        icone: 'buscar',
      },
      {
        id: 'devolver',
        titulo: '03. Confirmar devolução ao dono',
        resumo:
          'Confira documento com foto, crachá ou matrícula antes de liberar o pertence na Sala D3.',
        detalhes: [
          'Clique em "Devolver objeto" no cartão âmbar (ou analise alegações recebidas de Aluno, Servidor, Terceirizado ou Público externo).',
          'Após confirmar a identidade na Sala D3, o cartão muda para verde (Devolvido) com o recibo do destinatário.',
        ],
        dica: 'Itens devolvidos permanecem no catálogo para histórico e conferência.',
        icone: 'devolver',
      },
      ehGestor
        ? {
            id: 'admin',
            titulo: '04. Painel administrativo e conta',
            resumo:
              'Gerencie servidores e bolsistas autorizados da SEAC e da COAPAC.',
            detalhes: [
              'No Painel administrativo, cadastre integrantes, renove prazos de bolsistas e ative ou desative acessos.',
              'Em Minha conta, edite seu nome de exibição, função e altere sua senha pessoal.',
            ],
            dica: 'Bolsistas perto do vencimento recebem destaque visual na listagem.',
            icone: 'conta_admin',
          }
        : {
            id: 'conta',
            titulo: '04. Sua conta e validade de acesso',
            resumo:
              'Acompanhe seu perfil, edite seus dados e monitore o prazo de acesso.',
            detalhes: [
              'Em Minha conta, consulte a data de validade do seu acesso como bolsista e atualize seu nome ou senha.',
              'Solicite renovação a um administrador da SEAC ou COAPAC antes do vencimento.',
            ],
            dica: 'Mantenha seus dados e senha atualizados para evitar interrupções no atendimento.',
            icone: 'conta_admin',
          },
    ];
    return lista;
  }, [ehGestor, usuario.nome]);

  const totalPassos = passos.length;
  const passo = passos[passoAtual];
  const ehPrimeiro = passoAtual === 0;
  const ehUltimo = passoAtual === totalPassos - 1;

  useEffect(() => {
    btnAvancarRef.current?.focus();

    function aoPressionarTecla(evento: KeyboardEvent) {
      if (evento.key === 'Escape') {
        evento.preventDefault();
        aoConcluir();
        return;
      }

      if (evento.key === 'Tab' && modalRef.current) {
        const focaveis = Array.from(
          modalRef.current.querySelectorAll<HTMLElement>(
            'button:not(:disabled), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focaveis.length === 0) return;

        const primeiro = focaveis[0];
        const ultimo = focaveis[focaveis.length - 1];

        if (evento.shiftKey && document.activeElement === primeiro) {
          evento.preventDefault();
          ultimo.focus();
        } else if (!evento.shiftKey && document.activeElement === ultimo) {
          evento.preventDefault();
          primeiro.focus();
        }
      }
    }

    document.addEventListener('keydown', aoPressionarTecla);
    return () => document.removeEventListener('keydown', aoPressionarTecla);
  }, [aoConcluir]);

  function renderizarIcone(tipo: PassoTutorial['icone']) {
    switch (tipo) {
      case 'boas_vindas':
        return <Compass size={22} aria-hidden="true" />;
      case 'registrar':
        return <PackagePlus size={22} aria-hidden="true" />;
      case 'buscar':
        return <Search size={22} aria-hidden="true" />;
      case 'devolver':
        return <CheckCircle2 size={22} aria-hidden="true" />;
      case 'conta_admin':
        return ehGestor ? (
          <ShieldCheck size={22} aria-hidden="true" />
        ) : (
          <UserCheck size={22} aria-hidden="true" />
        );
    }
  }

  function renderizarMiniPreview(tipo: PassoTutorial['icone']) {
    switch (tipo) {
      case 'boas_vindas':
        return (
          <div className="tutorial-preview-palco" aria-hidden="true">
            <div className="tutorial-preview-cabeca">
              <span>Menu lateral · Seções principais</span>
              <span>SEAC · COAPAC</span>
            </div>
            <div className="tutorial-preview-grid">
              <span className="tutorial-preview-chip tutorial-preview-chip-destaque">Objetos</span>
              <span className="tutorial-preview-chip">Minha conta</span>
              <span className="tutorial-preview-chip">Sobre o SIGAP</span>
            </div>
          </div>
        );
      case 'registrar':
        return (
          <div className="tutorial-preview-palco" aria-hidden="true">
            <div className="tutorial-preview-cabeca">
              <span>Trilha de registro</span>
              <span>SIG-XXXX</span>
            </div>
            <div className="tutorial-preview-grid">
              <span className="tutorial-preview-chip tutorial-preview-chip-destaque">01. Objeto</span>
              <span className="tutorial-preview-chip">03. Local</span>
              <span className="tutorial-preview-chip tutorial-preview-chip-amber">Aguardando dono</span>
            </div>
          </div>
        );
      case 'buscar':
        return (
          <div className="tutorial-preview-palco" aria-hidden="true">
            <div className="tutorial-preview-cabeca">
              <span>Filtros ativos + Exportação</span>
              <span>7 formatos</span>
            </div>
            <div className="tutorial-preview-grid">
              <span className="tutorial-preview-chip">Busca rápida</span>
              <span className="tutorial-preview-chip tutorial-preview-chip-amber">Aguardando</span>
              <span className="tutorial-preview-chip tutorial-preview-chip-destaque">PDF · Excel</span>
            </div>
          </div>
        );
      case 'devolver':
        return (
          <div className="tutorial-preview-palco" aria-hidden="true">
            <div className="tutorial-preview-cabeca">
              <span>Fluxo de entrega · Sala D3</span>
              <span>Recibo</span>
            </div>
            <div className="tutorial-preview-grid">
              <span className="tutorial-preview-chip tutorial-preview-chip-amber">Aguardando</span>
              <span className="tutorial-preview-chip">Conferência</span>
              <span className="tutorial-preview-chip tutorial-preview-chip-destaque">Devolvido</span>
            </div>
          </div>
        );
      case 'conta_admin':
        return (
          <div className="tutorial-preview-palco" aria-hidden="true">
            <div className="tutorial-preview-cabeca">
              <span>{ehGestor ? 'Gestão da equipe' : 'Perfil e segurança'}</span>
              <span>{ehGestor ? 'RBAC' : 'Validade'}</span>
            </div>
            <div className="tutorial-preview-grid">
              <span className="tutorial-preview-chip tutorial-preview-chip-destaque">
                {ehGestor ? 'Admins' : 'Perfil ativo'}
              </span>
              <span className="tutorial-preview-chip">
                {ehGestor ? 'Bolsistas' : 'Alterar senha'}
              </span>
              <span className="tutorial-preview-chip">Minha conta</span>
            </div>
          </div>
        );
    }
  }

  return createPortal(
    <div
      className="modal-fundo"
      role="presentation"
      data-testid="tutorial-overlay"
    >
      <div
        ref={modalRef}
        className="modal-cartao tutorial-cartao"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tutorial-titulo"
      >
        <div className="tutorial-topo">
          <span className="tutorial-progresso-texto">
            Etapa {passoAtual + 1} de {totalPassos}
          </span>
          <button
            type="button"
            className="tutorial-btn-fechar"
            aria-label="Fechar tutorial"
            onClick={aoConcluir}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="tutorial-barra-trilha" aria-hidden="true">
          <div
            className={`tutorial-barra-preenchimento tutorial-passo-${passoAtual + 1}`}
          />
        </div>

        <div key={passo.id} className="tutorial-passo-conteudo">
          <div className="tutorial-cabecalho-passo">
            <div className="tutorial-icone-caixa" aria-hidden="true">
              {renderizarIcone(passo.icone)}
            </div>
            <div>
              <h2 id="tutorial-titulo" className="tutorial-titulo">
                {passo.titulo}
              </h2>
              <p className="tutorial-resumo">{passo.resumo}</p>
            </div>
          </div>

          {renderizarMiniPreview(passo.icone)}

          <ul className="tutorial-lista-detalhes">
            {passo.detalhes.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>

          <p className="tutorial-dica">
            <strong>Dica:</strong> {passo.dica}
          </p>
        </div>

        <TrilhaEtapasFerroviaria
          etapas={passos.map((p, idx) => ({
            id: p.id,
            numero: `0${idx + 1}`,
            rotulo:
              idx === 0
                ? 'Início'
                : idx === 1
                  ? 'Registrar'
                  : idx === 2
                    ? 'Buscar'
                    : idx === 3
                      ? 'Devolver'
                      : ehGestor
                        ? 'Painel'
                        : 'Conta',
          }))}
          etapaAtualIndex={passoAtual}
          aoSelecionarEtapa={setPassoAtual}
          compacto
          ariaLabel="Etapas do tutorial"
          className="tutorial-trilha-etapas"
        />

        <div className="tutorial-rodape">
          <button
            type="button"
            className="btn-link-inline tutorial-pular"
            onClick={aoConcluir}
          >
            Pular tutorial
          </button>

          <div className="tutorial-navegacao">
            {!ehPrimeiro && (
              <button
                type="button"
                className="btn-secundario"
                onClick={() => setPassoAtual((prev) => Math.max(0, prev - 1))}
              >
                <ArrowLeft size={15} aria-hidden="true" />
                <span>Anterior</span>
              </button>
            )}

            {ehUltimo ? (
              <button
                ref={btnAvancarRef}
                type="button"
                className="btn-primario btn-primario-auto"
                onClick={aoConcluir}
                data-testid="tutorial-concluir"
              >
                <CheckCircle2 size={16} aria-hidden="true" />
                <span>Concluir e começar</span>
              </button>
            ) : (
              <button
                ref={btnAvancarRef}
                type="button"
                className="btn-primario btn-primario-auto"
                onClick={() =>
                  setPassoAtual((prev) => Math.min(totalPassos - 1, prev + 1))
                }
                data-testid="tutorial-proximo"
              >
                <span>Próximo</span>
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
