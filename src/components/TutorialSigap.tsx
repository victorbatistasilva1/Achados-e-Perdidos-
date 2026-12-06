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
        resumo: `Este guia rápido apresenta como funciona o Sistema de Gestão de Achados & Perdidos da ${SETORES_COMPLETOS} (${SALA_ENTREGA}) no ${CAMPUS_NOME}.`,
        detalhes: [
          'No painel lateral recolhível, clique em Menu para navegar entre Objetos, Painel administrativo, Minha conta e Sobre o SIGAP.',
          'Você também pode alternar entre os temas claro e escuro diretamente pelo painel lateral.',
        ],
        dica: 'Você pode rever este tutorial sempre que desejar pelo menu lateral ou em Sobre o SIGAP.',
        icone: 'boas_vindas',
      },
      {
        id: 'registrar',
        titulo: '01. Registrar objeto encontrado',
        resumo:
          'Sempre que um item chegar à SEAC ou à COAPAC, cadastre-o pelo formulário na coluna esquerda da tela Objetos.',
        detalhes: [
          'Informe o nome do objeto, descrição (cor, marca, detalhes), local (com campo para descrever quando for "Outro local"), sala, data e turno.',
          'Selecione obrigatoriamente o vínculo de quem encontrou (Aluno, Servidor ou Terceirizado) e, se desejar, informe o nome, a matrícula (no caso de aluno) e anexe uma foto de até 4 MB.',
          'Ao salvar, o sistema gera automaticamente um código único sequencial (ex.: SIG-0001) e vincula o registro à sua conta conectada.',
        ],
        dica: 'Anote o código gerado em uma etiqueta física no objeto para localizá-lo facilmente na sala D3.',
        icone: 'registrar',
      },
      {
        id: 'buscar',
        titulo: '02. Localizar, filtrar e exportar',
        resumo:
          'Quando um aluno ou servidor procurar um pertence, use a barra de ferramentas para encontrar o item em segundos.',
        detalhes: [
          'Pesquise por nome, código SIG-XXXX, descrição ou local onde foi encontrado.',
          'Alterne entre Todos, Aguardando e Devolvidos ou filtre pelo turno escolar (Matutino, Vespertino, Noturno).',
          'Use o botão Exportar para baixar a listagem filtrada em PDF, PNG, JPG, Excel (.xlsx), CSV, JSON ou página Web (.html).',
        ],
        dica: 'A exportação respeita os filtros ativos no momento do clique.',
        icone: 'buscar',
      },
      {
        id: 'devolver',
        titulo: '03. Confirmar devolução ao dono',
        resumo:
          'Antes de entregar qualquer objeto, confira um documento oficial ou identificação estudantil do solicitante.',
        detalhes: [
          'Clique em "Devolver objeto" no cartão do item desejado e informe o vínculo do dono: Aluno, Servidor, Terceirizado ou Público externo.',
          'Para Aluno, preencha o nome completo e a matrícula; para Servidor ou Terceirizado, informe o nome completo; para Público externo, preencha nome completo, CPF e e-mail ou telefone de contato.',
          'Após confirmar, o cartão passa para o estado Devolvido com recibo visível e data registrada.',
        ],
        dica: 'Itens já devolvidos permanecem no histórico para auditoria e prestação de contas.',
        icone: 'devolver',
      },
      ehGestor
        ? {
            id: 'admin',
            titulo: '04. Painel administrativo e conta',
            resumo:
              'Como administrador, você também gerencia a equipe que opera o SIGAP na SEAC e na COAPAC.',
            detalhes: [
              'Na aba Painel administrativo, cadastre novos administradores e bolsistas e defina a data limite de acesso de cada bolsista.',
              'Você pode ativar, desativar ou renovar a validade de bolsistas a qualquer momento.',
              'Na aba Minha conta, visualize seus dados e altere sua senha pessoal sempre que precisar.',
            ],
            dica: 'Bolsistas com prazo próximo de expirar recebem destaque automático na tabela administrativa.',
            icone: 'conta_admin',
          }
        : {
            id: 'conta',
            titulo: '04. Sua conta e validade de acesso',
            resumo:
              'Acompanhe suas informações de acesso e mantenha sua senha atualizada pelo menu lateral.',
            detalhes: [
              'Na aba Minha conta, verifique seu perfil e a data de validade do seu acesso como bolsista.',
              'Caso o prazo esteja próximo do vencimento, solicite a renovação a um administrador da SEAC ou da COAPAC.',
              'Na aba Sobre o SIGAP, consulte os detalhes do projeto e reveja este guia quando precisar.',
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

          <ul className="tutorial-lista-detalhes">
            {passo.detalhes.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>

          <p className="tutorial-dica">
            <strong>Dica:</strong> {passo.dica}
          </p>
        </div>

        <div className="tutorial-etapas-atalho" role="tablist" aria-label="Etapas do tutorial">
          {passos.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={idx === passoAtual}
              className={`tutorial-etapa-btn ${
                idx === passoAtual ? 'tutorial-etapa-ativa' : ''
              }`}
              onClick={() => setPassoAtual(idx)}
            >
              0{idx + 1}
            </button>
          ))}
        </div>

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
