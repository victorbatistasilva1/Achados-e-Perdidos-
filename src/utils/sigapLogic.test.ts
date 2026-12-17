import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calcularDiasNoAcervo,
  caminhoPorAba,
  determinarPerfilInicial,
  deveExibirAnimacaoEntrada,
  deveExibirAtualizacaoAutomatica,
  filtrarItens,
  filtrarItensMaisDe60Dias,
  formatarCpf,
  formatarDataBR,
  formatarDonoItem,
  formatarDonoItemSeguro,
  formatarEncontradoPorItem,
  formatarLocalItem,
  formatarResumoSolicitanteAlegacao,
  gerarChaveSolicitanteAlegacao,
  gerarCsvItens,
  gerarProximoCodigo,
  mascararContato,
  mascararCpf,
  mascararMatricula,
  obterAtualizacaoAtual,
  obterChaveHoraAtualUtc,
  obterDuracaoAnimacaoEntradaMs,
  obterStatusVisualBolsista,
  podeCriarPerfil,
  podeGerenciarUsuario,
  precisaExibirAtualizacao,
  resolverAbaPorCaminho,
  resolverResponsavelSessao,
  rotuloFuncaoUsuario,
  sanitizarTexto,
  sanitizarUrlImagem,
  validarAlegacaoCompleta,
  validarAlteracaoSenha,
  validarCadastroUsuarioAdmin,
  validarContatoExterno,
  validarCpf,
  validarDevolucao,
  validarEmail,
  validarIdentificadorLogin,
  validarMatricula,
  validarNomeSobrenomeAlegacao,
  validarNovoItem,
  validarProvaAlegacao,
  verificarExpiracaoUsuario,
} from './sigapLogic';
import type { ItemAchado } from '../types/sigap';

const itensBase: ItemAchado[] = [
  {
    id: '1',
    codigo: 'SIG-0001',
    nome: 'Casaco cinza do IFRN',
    descricao: 'Tamanho M com capuz',
    local: 'Sala de aula',
    sala: 'D3',
    turno: 'Noturno',
    dataAchado: '2026-11-28',
    status: 'devolvido',
    campus: 'natal-centro-historico',
    registradoPor: 'Secretaria',
    criadoEm: '2026-11-28T20:00:00.000Z',
    donoNome: 'Maria Souza',
    donoMatricula: '20241012345',
    devolvidoEm: '2026-11-29T14:00:00.000Z',
    devolvidoPor: 'Secretaria',
  },
  {
    id: '2',
    codigo: 'SIG-0002',
    nome: 'Calculadora científica Casio fx-82',
    descricao: 'Sem tampa protetora',
    local: 'Biblioteca',
    sala: '',
    turno: 'Vespertino',
    dataAchado: '2026-12-01',
    status: 'aguardando',
    campus: 'natal-centro-historico',
    registradoPor: 'Secretaria',
    criadoEm: '2026-12-01T15:00:00.000Z',
  },
];

test('sanitizarTexto neutraliza injeção de HTML e respeita limite', () => {
  const sujo = '  <script>alert(1)</script><b>Garrafa</b> <img onerror=x>  ';
  assert.equal(sanitizarTexto(sujo), 'Garrafa');
  assert.equal(sanitizarTexto('Texto muito longo', 5), 'Texto');
});

test('sanitizarUrlImagem bloqueia esquemas perigosos, credenciais e URLs inválidas', () => {
  assert.equal(sanitizarUrlImagem('javascript:alert(1)'), undefined);
  assert.equal(sanitizarUrlImagem('data:text/html,<script>'), undefined);
  assert.equal(sanitizarUrlImagem('https://user:pass@cdn.exemplo.edu.br/foto.jpg'), undefined);
  assert.equal(sanitizarUrlImagem('https://cdn.exemplo.edu.br/foto com espaco.jpg'), undefined);
  assert.equal(
    sanitizarUrlImagem(`https://cdn.exemplo.edu.br/${'a'.repeat(500)}.jpg`),
    undefined
  );
  assert.equal(
    sanitizarUrlImagem('https://cdn.exemplo.edu.br/imagens/foto.jpg'),
    'https://cdn.exemplo.edu.br/imagens/foto.jpg'
  );
});

test('validarEmail aceita qualquer domínio válido (Gmail, Outlook, corporativo, educacional)', () => {
  assert.equal(validarEmail('usuario@gmail.com').valido, true);
  assert.equal(validarEmail('pessoa@outlook.com').valido, true);
  assert.equal(validarEmail('contato@universidade.edu.br').valido, true);
  assert.equal(validarEmail('ERICK@EMPRESA.COM.BR').emailNormalizado, 'erick@empresa.com.br');
  assert.equal(validarEmail('').valido, false);
  assert.equal(validarEmail('invalido@semtld').valido, false);
  assert.equal(validarEmail('sem-arroba.com').valido, false);
});

test('determinarPerfilInicial aplica menor privilégio e nunca eleva para superadmin por e-mail', () => {
  assert.equal(
    determinarPerfilInicial('ericksantana.profissional@gmail.com'),
    'bolsista'
  );
  assert.equal(
    determinarPerfilInicial('ERICKSANTANA.PROFISSIONAL@GMAIL.COM'),
    'bolsista'
  );
  assert.equal(determinarPerfilInicial('bolsista@gmail.com'), 'bolsista');
  assert.equal(determinarPerfilInicial('gestor@outlook.com', 'admin'), 'admin');
});

test('verificarExpiracaoUsuario bloqueia bolsista expirado com mensagem padronizada', () => {
  const hojeSimulado = new Date(2026, 11, 4, 10, 0, 0); // 04/12/2026

  const superadmin = verificarExpiracaoUsuario(
    {
      email: 'ericksantana.profissional@gmail.com',
      perfil: 'superadmin',
      ativo: true,
      acessoValidoAte: null,
    },
    hojeSimulado
  );
  assert.equal(superadmin.bloqueado, false);

  const bolsistaValidoHoje = verificarExpiracaoUsuario(
    {
      email: 'bolsista@gmail.com',
      perfil: 'bolsista',
      ativo: true,
      acessoValidoAte: '2026-12-04',
    },
    hojeSimulado
  );
  assert.equal(bolsistaValidoHoje.bloqueado, false);

  const bolsistaExpirado = verificarExpiracaoUsuario(
    {
      email: 'bolsista@gmail.com',
      perfil: 'bolsista',
      ativo: true,
      acessoValidoAte: '2026-12-03',
    },
    hojeSimulado
  );
  assert.equal(bolsistaExpirado.bloqueado, true);
  assert.equal(
    bolsistaExpirado.mensagem,
    'Seu acesso expirou em 03/12/2026. Procure um administrador.'
  );

  const inativo = verificarExpiracaoUsuario(
    {
      email: 'gestor@outlook.com',
      perfil: 'admin',
      ativo: false,
      acessoValidoAte: null,
    },
    hojeSimulado
  );
  assert.equal(inativo.bloqueado, true);
});

test('obterStatusVisualBolsista identifica expirado, perto de expirar e ativo', () => {
  const ref = new Date(2026, 11, 4, 12, 0, 0);
  assert.equal(obterStatusVisualBolsista('2026-12-02', true, ref).status, 'expirado');
  assert.equal(obterStatusVisualBolsista('2026-12-04', true, ref).status, 'perto_expirar');
  assert.equal(obterStatusVisualBolsista('2026-12-08', true, ref).status, 'perto_expirar');
  assert.equal(obterStatusVisualBolsista('2026-12-30', true, ref).status, 'ativo');
  assert.equal(obterStatusVisualBolsista('2026-12-30', false, ref).status, 'inativo');
});

test('podeGerenciarUsuario protege superadmin e restringe permissões de admin', () => {
  const superadmin = {
    email: 'ericksantana.profissional@gmail.com',
    perfil: 'superadmin' as const,
  };
  const admin = { email: 'gestor@outlook.com', perfil: 'admin' as const };
  const bolsista = { email: 'bolsista@gmail.com', perfil: 'bolsista' as const };

  // Ninguém remove ou edita superadmin
  assert.equal(podeGerenciarUsuario(admin, superadmin, 'remover'), false);
  assert.equal(podeGerenciarUsuario(admin, superadmin, 'editar'), false);
  assert.equal(podeGerenciarUsuario(superadmin, superadmin, 'remover'), false);

  // Superadmin gerencia admin e bolsista
  assert.equal(podeGerenciarUsuario(superadmin, admin, 'remover'), true);
  assert.equal(podeGerenciarUsuario(superadmin, bolsista, 'editar'), true);

  // Admin gerencia bolsista, mas não outro admin nem superadmin
  assert.equal(podeGerenciarUsuario(admin, bolsista, 'editar'), true);
  assert.equal(podeGerenciarUsuario(admin, bolsista, 'remover'), true);
  assert.equal(podeGerenciarUsuario(admin, admin, 'remover'), false);
  assert.equal(podeGerenciarUsuario(bolsista, bolsista, 'editar'), false);
});

test('validarCadastroUsuarioAdmin exige CPF/validade para bolsistas e matrícula para administradores', () => {
  const bolsistaSemData = validarCadastroUsuarioAdmin({
    nome: 'Lucas',
    cpf: '52998224725',
    perfil: 'bolsista',
    acessoValidoAte: '',
  });
  assert.equal(bolsistaSemData.valido, false);

  const bolsistaCpfInvalido = validarCadastroUsuarioAdmin({
    nome: 'Lucas',
    cpf: '11111111111',
    perfil: 'bolsista',
    acessoValidoAte: '2026-12-31',
  });
  assert.equal(bolsistaCpfInvalido.valido, false);

  const bolsistaValido = validarCadastroUsuarioAdmin({
    nome: 'Lucas',
    cpf: '52998224725',
    perfil: 'bolsista',
    acessoValidoAte: '2026-12-31',
  });
  assert.equal(bolsistaValido.valido, true);
  assert.equal(bolsistaValido.dadosLimpos?.cpf, '529.982.247-25');
  assert.equal(bolsistaValido.dadosLimpos?.acessoValidoAte, '2026-12-31');

  const adminSemMatricula = validarCadastroUsuarioAdmin({
    nome: 'Carla',
    matricula: '',
    perfil: 'admin',
  });
  assert.equal(adminSemMatricula.valido, false);

  const adminValido = validarCadastroUsuarioAdmin({
    nome: 'Carla',
    matricula: '1234567',
    perfil: 'admin',
    acessoValidoAte: '2026-12-31',
  });
  assert.equal(adminValido.valido, true);
  assert.equal(adminValido.dadosLimpos?.matricula, '1234567');
  assert.equal(adminValido.dadosLimpos?.acessoValidoAte, null);
});

test('validarIdentificadorLogin aceita e-mail, matrícula numérica e CPF válido', () => {
  assert.equal(validarIdentificadorLogin('admin@ifrn.edu.br').valido, true);
  assert.equal(validarIdentificadorLogin('1234567').valido, true);
  assert.equal(validarIdentificadorLogin('52998224725').identificadorNormalizado, '529.982.247-25');
  assert.equal(validarIdentificadorLogin('usuario_invalido').valido, false);
});

test('validarAlteracaoSenha verifica comprimento e confirmação', () => {
  assert.equal(
    validarAlteracaoSenha({
      senhaAtual: '123456',
      novaSenha: '123',
      confirmarSenha: '123',
      exigirAtual: true,
    }).valido,
    false
  );
  assert.equal(
    validarAlteracaoSenha({
      senhaAtual: '123456',
      novaSenha: 'novaSenha1',
      confirmarSenha: 'outra',
      exigirAtual: true,
    }).valido,
    false
  );
  assert.equal(
    validarAlteracaoSenha({
      senhaAtual: '123456',
      novaSenha: 'novaSenha1',
      confirmarSenha: 'novaSenha1',
      exigirAtual: true,
    }).valido,
    true
  );
});

test('validarMatricula aceita apenas 5 a 15 dígitos numéricos', () => {
  assert.equal(validarMatricula('20241012345').valido, true);
  assert.equal(validarMatricula('12345').valido, true);
  assert.equal(validarMatricula('1234').valido, false);
  assert.equal(validarMatricula('2024abc').erro, 'Use apenas números, de 5 a 15 dígitos.');
  assert.equal(validarMatricula('1234567890123456').valido, false);
});

test('validarNovoItem valida campos obrigatórios e sanitiza entrada', () => {
  const invalido = validarNovoItem({
    nome: '',
    descricao: 'Desc',
    local: '',
    sala: 'D3',
    turno: '',
    dataAchado: '2026-12-04',
  });
  assert.equal(invalido.valido, false);
  assert.ok(invalido.erros.nome);
  assert.ok(invalido.erros.local);
  assert.ok(invalido.erros.turno);
  assert.ok(invalido.erros.encontradoPorTipo);

  const valido = validarNovoItem({
    nome: '<b>Chaveiro</b>',
    descricao: 'Com 2 chaves',
    local: 'Pátio',
    sala: 'B2',
    turno: 'Matutino',
    dataAchado: '2026-12-04',
    encontradoPor: '<i>Pedro Henrique</i>',
    encontradoPorTipo: 'Aluno',
    encontradoPorMatricula: '20241098765',
  });
  assert.equal(valido.valido, true);
  assert.equal(valido.dadosLimpos?.nome, 'Chaveiro');
  assert.equal(valido.dadosLimpos?.encontradoPor, 'Pedro Henrique');
  assert.equal(valido.dadosLimpos?.encontradoPorTipo, 'Aluno');
  assert.equal(valido.dadosLimpos?.encontradoPorMatricula, '20241098765');
  assert.equal('registradoPor' in (valido.dadosLimpos || {}), false);

  const tentativaOutroServidor = validarNovoItem({
    nome: 'Estojo verde',
    descricao: 'Com zíper',
    local: 'Biblioteca',
    sala: '',
    turno: 'Vespertino',
    dataAchado: '2026-12-06',
    encontradoPorTipo: 'Servidor',
    ...({ registradoPor: 'Outro Servidor' } as object),
  });
  assert.equal(tentativaOutroServidor.valido, true);
  assert.equal('registradoPor' in (tentativaOutroServidor.dadosLimpos || {}), false);

  const outroSemTexto = validarNovoItem({
    nome: 'Sombrinha',
    descricao: '',
    local: 'Outro',
    localOutro: '   ',
    sala: '',
    turno: 'Vespertino',
    dataAchado: '2026-12-05',
    encontradoPorTipo: 'Servidor',
  });
  assert.equal(outroSemTexto.valido, false);
  assert.ok(outroSemTexto.erros.localOutro);

  const outroComTexto = validarNovoItem({
    nome: 'Sombrinha',
    descricao: '',
    local: 'Outro',
    localOutro: '  <b>Banco do estacionamento</b> ',
    sala: '',
    turno: 'Vespertino',
    dataAchado: '2026-12-05',
    encontradoPor: 'José Carlos',
    encontradoPorTipo: 'Terceirizado',
    encontradoPorMatricula: '20241099999',
  });
  assert.equal(outroComTexto.valido, true);
  assert.equal(outroComTexto.dadosLimpos?.localOutro, 'Banco do estacionamento');
  assert.equal(outroComTexto.dadosLimpos?.encontradoPorTipo, 'Terceirizado');
  assert.equal(outroComTexto.dadosLimpos?.encontradoPorMatricula, undefined);
});

test('formatarLocalItem e formatarEncontradoPorItem exibem local específico e vínculo', () => {
  assert.equal(
    formatarLocalItem({
      local: 'Outro',
      localOutro: 'Banco do estacionamento',
      sala: '',
    }),
    'Outro · Banco do estacionamento'
  );
  assert.equal(
    formatarLocalItem({
      local: 'Outro',
      localOutro: 'Portaria principal',
      sala: 'Guarita',
    }),
    'Outro · Portaria principal (Guarita)'
  );
  assert.equal(
    formatarEncontradoPorItem({
      encontradoPor: 'José Carlos',
      encontradoPorTipo: 'Terceirizado',
    }),
    'José Carlos (Terceirizado)'
  );
  assert.equal(
    formatarEncontradoPorItem({
      encontradoPor: '',
      encontradoPorTipo: 'Servidor',
    }),
    'Servidor'
  );
});

test('validarCpf e validarContatoExterno validam documentos e contatos externos', () => {
  assert.equal(formatarCpf('52998224725'), '529.982.247-25');
  assert.equal(validarCpf('52998224725').valido, true);
  assert.equal(validarCpf('529.982.247-25').cpfFormatado, '529.982.247-25');
  assert.equal(validarCpf('111.111.111-11').valido, false);
  assert.equal(validarCpf('123.456.789-00').valido, false);

  assert.equal(validarContatoExterno('visitante@gmail.com').valido, true);
  assert.equal(validarContatoExterno('(84) 99999-8888').valido, true);
  assert.equal(validarContatoExterno('invalido@semtld').valido, false);
  assert.equal(validarContatoExterno('123').valido, false);
});

test('validarDevolucao adapta exigências para Aluno, Servidor, Terceirizado e Público externo', () => {
  const semVinculo = validarDevolucao({
    donoTipo: '',
    donoNome: 'João da Silva',
  });
  assert.equal(semVinculo.valido, false);
  assert.ok(semVinculo.erros.donoTipo);

  const alunoSemMatricula = validarDevolucao({
    donoTipo: 'Aluno',
    donoNome: 'João da Silva',
    donoMatricula: '',
  });
  assert.equal(alunoSemMatricula.valido, false);
  assert.ok(alunoSemMatricula.erros.donoMatricula);

  const alunoValido = validarDevolucao({
    donoTipo: 'Aluno',
    donoNome: 'João da Silva',
    donoMatricula: '20241012345',
  });
  assert.equal(alunoValido.valido, true);
  assert.equal(alunoValido.dadosLimpos?.donoTipo, 'Aluno');
  assert.equal(alunoValido.dadosLimpos?.donoMatricula, '20241012345');

  const servidorValido = validarDevolucao({
    donoTipo: 'Servidor',
    donoNome: 'Ana Paula Mendes',
  });
  assert.equal(servidorValido.valido, true);
  assert.equal(servidorValido.dadosLimpos?.donoTipo, 'Servidor');
  assert.equal(servidorValido.dadosLimpos?.donoMatricula, undefined);

  const terceirizadoValido = validarDevolucao({
    donoTipo: 'Terceirizado',
    donoNome: 'José Carlos',
  });
  assert.equal(terceirizadoValido.valido, true);
  assert.equal(terceirizadoValido.dadosLimpos?.donoTipo, 'Terceirizado');

  const externoIncompleto = validarDevolucao({
    donoTipo: 'Público externo',
    donoNome: 'Mariana Costa',
    donoCpf: '123',
    donoContato: '',
  });
  assert.equal(externoIncompleto.valido, false);
  assert.ok(externoIncompleto.erros.donoCpf);
  assert.ok(externoIncompleto.erros.donoContato);

  const externoValido = validarDevolucao({
    donoTipo: 'Público externo',
    donoNome: 'Mariana Costa',
    donoCpf: '52998224725',
    donoContato: '(84) 99988-7766',
  });
  assert.equal(externoValido.valido, true);
  assert.equal(externoValido.dadosLimpos?.donoCpf, '529.982.247-25');
  assert.equal(externoValido.dadosLimpos?.donoContato, '(84) 99988-7766');

  assert.equal(
    formatarDonoItem({
      donoNome: 'Mariana Costa',
      donoTipo: 'Público externo',
      donoCpf: '529.982.247-25',
      donoContato: '(84) 99988-7766',
    }),
    'Mariana Costa (Público externo) · CPF 529.982.247-25 · (84) 99988-7766'
  );
});

test('gerarProximoCodigo é sequencial e nunca repete', () => {
  const res1 = gerarProximoCodigo(itensBase, 0);
  assert.equal(res1.codigo, 'SIG-0003');
  assert.equal(res1.proximoNumero, 3);

  const res2 = gerarProximoCodigo(itensBase, 5);
  assert.equal(res2.codigo, 'SIG-0006');
});

test('formatarDataBR converte datas para dd/mm/aaaa', () => {
  assert.equal(formatarDataBR('2026-12-04'), '04/12/2026');
  assert.equal(formatarDataBR('2026-11-29T14:00:00.000Z').length, 10);
});

test('filtrarItens filtra por busca, situação e turno ordenando mais recentes primeiro', () => {
  const todos = filtrarItens(itensBase, { busca: '', status: 'todos', turno: 'todos' });
  assert.equal(todos[0].codigo, 'SIG-0002');
  assert.equal(todos[1].codigo, 'SIG-0001');

  const porCodigo = filtrarItens(itensBase, { busca: 'SIG-0001', status: 'todos', turno: 'todos' });
  assert.equal(porCodigo.length, 1);
  assert.equal(porCodigo[0].codigo, 'SIG-0001');

  const comOutro = [
    ...itensBase,
    {
      ...itensBase[1],
      id: '3',
      codigo: 'SIG-0003',
      local: 'Outro' as const,
      localOutro: 'Banco do estacionamento',
      encontradoPor: 'José',
      encontradoPorTipo: 'Terceirizado' as const,
    },
  ];
  assert.equal(
    filtrarItens(comOutro, { busca: 'estacionamento', status: 'todos', turno: 'todos' }).length,
    1
  );
  assert.equal(
    filtrarItens(comOutro, { busca: 'terceirizado', status: 'todos', turno: 'todos' }).length,
    1
  );
});

test('gerarCsvItens gera UTF-8 com BOM, separador ponto e vírgula e coluna Foto sanitizada', () => {
  const fotoSegura =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=';
  const csv = gerarCsvItens([
    { ...itensBase[0], fotoUrl: fotoSegura },
    { ...itensBase[1], fotoUrl: 'javascript:alert(1)' },
  ]);
  assert.ok(
    csv.startsWith(
      '\uFEFFCódigo;Objeto;Local;Sala;Turno;Data do achado;Encontrado por;Matrícula (encontrado por);Registrado por;Situação;Nome do dono;Matrícula do dono;Data da devolução;Vínculo do dono;CPF do dono;Contato do dono;Foto'
    )
  );
  assert.ok(csv.includes('SIG-0001;Casaco cinza do IFRN;Sala de aula;D3;Noturno;28/11/2026;;;Secretaria;Devolvido;Maria Souza;20241012345;'));
  assert.ok(csv.includes(fotoSegura));
  assert.ok(!csv.includes('javascript:alert(1)'));
});

test('obterAtualizacaoAtual e precisaExibirAtualizacao detectam novas versões do site', () => {
  const historico = [
    {
      versao: '2.0.0',
      data: '2026-12-05',
      titulo: 'Atualização 2.0.0',
      resumo: 'Resumo',
      itens: [],
    },
    {
      versao: '1.1.0',
      data: '2026-12-03',
      titulo: 'Atualização 1.1.0',
      resumo: 'Resumo anterior',
      itens: [],
    },
  ];

  assert.equal(obterAtualizacaoAtual([]) , null);
  assert.equal(obterAtualizacaoAtual(historico)?.versao, '2.0.0');

  assert.equal(precisaExibirAtualizacao('2.0.0', null), true);
  assert.equal(precisaExibirAtualizacao('2.0.0', undefined), true);
  assert.equal(precisaExibirAtualizacao('2.0.0', ''), true);
  assert.equal(precisaExibirAtualizacao('2.0.0', '1.1.0'), true);
  assert.equal(precisaExibirAtualizacao('2.0.0', '2.0.0'), false);
  assert.equal(precisaExibirAtualizacao('2.0.0', ' 2.0.0 '), false);
  assert.equal(precisaExibirAtualizacao('', '2.0.0'), false);
});

test('deveExibirAtualizacaoAutomatica exibe apenas para usuários autenticados com versão não vista', () => {
  // Visitante não autenticado (novo ou recorrente) nunca recebe exibição automática
  assert.equal(
    deveExibirAtualizacaoAutomatica({
      usuarioUid: null,
      versaoAtual: '4.0.0',
      versaoVistaUsuario: null,
    }),
    false
  );
  assert.equal(
    deveExibirAtualizacaoAutomatica({
      usuarioUid: '',
      versaoAtual: '4.0.0',
      versaoVistaUsuario: '3.0.0',
    }),
    false
  );

  // Usuário autenticado com versão ainda não vista recebe modal automático
  assert.equal(
    deveExibirAtualizacaoAutomatica({
      usuarioUid: 'usr-123',
      versaoAtual: '4.0.0',
      versaoVistaUsuario: null,
    }),
    true
  );
  assert.equal(
    deveExibirAtualizacaoAutomatica({
      usuarioUid: 'usr-123',
      versaoAtual: '4.0.0',
      versaoVistaUsuario: '3.17.0',
    }),
    true
  );

  // Usuário autenticado que já visualizou a versão atual não recebe novamente
  assert.equal(
    deveExibirAtualizacaoAutomatica({
      usuarioUid: 'usr-123',
      versaoAtual: '4.0.0',
      versaoVistaUsuario: '4.0.0',
    }),
    false
  );

  // Não exibe sobre tutorial pendente, fluxo de redefinição de senha, rota pública direta ou autostart
  assert.equal(
    deveExibirAtualizacaoAutomatica({
      usuarioUid: 'usr-123',
      versaoAtual: '4.0.0',
      versaoVistaUsuario: null,
      tutorialPendente: true,
    }),
    false
  );
  assert.equal(
    deveExibirAtualizacaoAutomatica({
      usuarioUid: 'usr-123',
      versaoAtual: '4.0.0',
      versaoVistaUsuario: null,
      resetToken: 'tok-abc',
    }),
    false
  );
  assert.equal(
    deveExibirAtualizacaoAutomatica({
      usuarioUid: 'usr-123',
      versaoAtual: '4.0.0',
      versaoVistaUsuario: null,
      rotaPublicaDireta: true,
    }),
    false
  );
  assert.equal(
    deveExibirAtualizacaoAutomatica({
      usuarioUid: 'usr-123',
      versaoAtual: '4.0.0',
      versaoVistaUsuario: null,
      autostart: true,
    }),
    false
  );
});

test('deveExibirAnimacaoEntrada e obterDuracaoAnimacaoEntradaMs controlam a abertura', () => {
  assert.equal(deveExibirAnimacaoEntrada({}), true);
  assert.equal(deveExibirAnimacaoEntrada({ autostart: null, resetToken: null }), true);
  assert.equal(deveExibirAnimacaoEntrada({ jaExibidaSessao: false }), true);
  assert.equal(deveExibirAnimacaoEntrada({ jaExibidaSessao: true }), false);
  assert.equal(deveExibirAnimacaoEntrada({ autostart: '1' }), false);
  assert.equal(deveExibirAnimacaoEntrada({ autostart: true }), false);
  assert.equal(deveExibirAnimacaoEntrada({ resetToken: 'abc123' }), false);

  assert.equal(obterDuracaoAnimacaoEntradaMs(false), 2500);
  assert.equal(obterDuracaoAnimacaoEntradaMs(true), 700);
});

test('mascaramento de dados sensíveis preserva exibição para administradores e protege para bolsistas', () => {
  assert.equal(mascararMatricula('20241012345', true), '20241012345');
  assert.equal(mascararMatricula('20241012345', false), '•••••••2345');

  assert.equal(mascararCpf('529.982.247-25', true), '529.982.247-25');
  assert.equal(mascararCpf('529.982.247-25', false), '•••.•••.••7-25');

  assert.equal(mascararContato('visitante@gmail.com', false), 'vi•••@gmail.com');
  assert.equal(mascararContato('(84) 99988-7766', false), '••••-7766');

  const item = {
    donoNome: 'Mariana Costa',
    donoTipo: 'Público externo' as const,
    donoCpf: '529.982.247-25',
    donoContato: '(84) 99988-7766',
  };
  assert.equal(
    formatarDonoItemSeguro(item, true),
    'Mariana Costa (Público externo) · CPF 529.982.247-25 · (84) 99988-7766'
  );
  assert.equal(
    formatarDonoItemSeguro(item, false),
    'Mariana Costa (Público externo) · CPF •••.•••.••7-25 · ••••-7766'
  );
});

test('resolverResponsavelSessao atribui automaticamente o usuário logado com sanitização', () => {
  assert.equal(
    resolverResponsavelSessao({ nome: '  <b>Erick Santana</b> ', email: 'erick@ifrn.edu.br' }),
    'Erick Santana'
  );
  assert.equal(
    resolverResponsavelSessao({ nome: '   ', cpf: '529.982.247-25' }),
    '529.982.247-25'
  );
  assert.equal(
    resolverResponsavelSessao({ nome: '   ', matricula: '1234567' }),
    '1234567'
  );
  assert.equal(resolverResponsavelSessao({}), '');
});

test('validarNovoItem rejeita formulário vazio e datas de calendário inexistentes (ex.: 31 de fevereiro)', () => {
  const vazio = validarNovoItem({
    nome: '',
    descricao: '',
    local: '' as never,
    sala: '',
    turno: '' as never,
    dataAchado: '',
    encontradoPor: '',
    encontradoPorTipo: '' as never,
  });
  assert.equal(vazio.valido, false);
  assert.ok(vazio.erros.nome);
  assert.ok(vazio.erros.local);
  assert.ok(vazio.erros.dataAchado);
  assert.ok(vazio.erros.turno);
  assert.ok(vazio.erros.encontradoPorTipo);

  const dataImpossivel = validarNovoItem({
    nome: 'Garrafa térmica azul',
    descricao: 'Tampa preta',
    local: 'Sala de aula',
    sala: 'D3',
    turno: 'Matutino',
    dataAchado: '2026-02-31',
    encontradoPor: 'Maria',
    encontradoPorTipo: 'Aluno',
    encontradoPorMatricula: '20241012345',
  });
  assert.equal(dataImpossivel.valido, false);
  assert.equal(dataImpossivel.erros.dataAchado, 'Informe uma data válida.');
});

test('podeCriarPerfil restringe criação de administrador apenas ao Administrador Geral', () => {
  assert.equal(podeCriarPerfil('superadmin', 'admin'), true);
  assert.equal(podeCriarPerfil('superadmin', 'bolsista'), true);
  assert.equal(podeCriarPerfil('admin', 'admin'), false);
  assert.equal(podeCriarPerfil('admin', 'bolsista'), true);
  assert.equal(podeCriarPerfil('bolsista', 'admin'), false);
  assert.equal(podeCriarPerfil('bolsista', 'bolsista'), false);
});

test('resolverAbaPorCaminho e caminhoPorAba mapeiam /privacidade, /termos e /titular corretamente', () => {
  assert.equal(resolverAbaPorCaminho('/privacidade'), 'privacidade');
  assert.equal(resolverAbaPorCaminho('/privacidade/'), 'privacidade');
  assert.equal(resolverAbaPorCaminho('/TERMOS'), 'termos');
  assert.equal(resolverAbaPorCaminho('/titular'), 'titular');
  assert.equal(resolverAbaPorCaminho('/sobre'), 'sobre');
  assert.equal(resolverAbaPorCaminho('/conta'), 'conta');
  assert.equal(resolverAbaPorCaminho('/admin'), 'admin');
  assert.equal(resolverAbaPorCaminho('/desconhecida'), 'objetos');
  assert.equal(resolverAbaPorCaminho('/'), 'objetos');

  assert.equal(caminhoPorAba('privacidade'), '/privacidade');
  assert.equal(caminhoPorAba('termos'), '/termos');
  assert.equal(caminhoPorAba('titular'), '/titular');
  assert.equal(caminhoPorAba('objetos'), '/');
});

test('rotuloFuncaoUsuario prioriza função personalizada e usa perfil como fallback', () => {
  assert.equal(
    rotuloFuncaoUsuario({ perfil: 'superadmin', funcao: 'Desenvolvedor e Administrador Geral' }),
    'Desenvolvedor e Administrador Geral'
  );
  assert.equal(
    rotuloFuncaoUsuario({ perfil: 'superadmin', funcao: '   ' }),
    'Administrador geral'
  );
  assert.equal(rotuloFuncaoUsuario({ perfil: 'admin' }), 'Administrador');
  assert.equal(rotuloFuncaoUsuario({ perfil: 'bolsista' }), 'Bolsista');
});

test('resolverAbaPorCaminho e caminhoPorAba mapeiam /acervo corretamente', () => {
  assert.equal(resolverAbaPorCaminho('/acervo'), 'acervo');
  assert.equal(resolverAbaPorCaminho('/ACERVO/'), 'acervo');
  assert.equal(caminhoPorAba('acervo'), '/acervo');
});

test('validação de alegação pública exige nome completo, matrícula numérica, prova de 10-300 caracteres e declaração', () => {
  assert.equal(validarNomeSobrenomeAlegacao('Maria').valido, false);
  assert.equal(validarNomeSobrenomeAlegacao('A B').valido, false);
  assert.equal(validarNomeSobrenomeAlegacao('  <b>Maria</b>   Silva ').nomeLimpo, 'Maria Silva');

  assert.equal(validarProvaAlegacao('curta').valido, false);
  assert.equal(validarProvaAlegacao('a'.repeat(301)).valido, false);
  assert.equal(
    validarProvaAlegacao('Tem um adesivo do curso de Informática atrás da capa.').valido,
    true
  );

  const invalida = validarAlegacaoCompleta({
    nome: 'João',
    matricula: '12AB',
    prova: 'oi',
    declarouVerdade: false,
  });
  assert.equal(invalida.valido, false);
  assert.equal(invalida.erros.length, 4);

  const valida = validarAlegacaoCompleta({
    nome: 'João Pedro Souza',
    matricula: '20241012345',
    prova: 'Possui chaveiro vermelho com meu nome gravado.',
    declarouVerdade: true,
  });
  assert.equal(valida.valido, true);
  assert.equal(valida.dadosLimpos?.tipo, 'Aluno');
  assert.equal(valida.dadosLimpos?.nome, 'João Pedro Souza');
  assert.equal(valida.dadosLimpos?.matricula, '20241012345');
  assert.equal(
    valida.dadosLimpos?.prova,
    'Possui chaveiro vermelho com meu nome gravado.'
  );
  assert.equal(valida.dadosLimpos?.chaveSolicitante, 'aluno_20241012345');
});

test('validarAlegacaoCompleta suporta os 4 vínculos (Aluno, Servidor, Terceirizado e Público externo)', () => {
  const semVinculo = validarAlegacaoCompleta({
    tipo: '',
    nome: 'Maria Clara Souza',
    prova: 'Possui etiqueta interna com meu nome completo.',
    declarouVerdade: true,
  });
  assert.equal(semVinculo.valido, false);
  assert.ok(semVinculo.errosCampos.tipo);

  const servidorValido = validarAlegacaoCompleta({
    tipo: 'Servidor',
    nome: 'Carlos Eduardo Lima',
    matricula: '999999', // deve ser ignorada quando tipo != Aluno
    cpf: '529.982.247-25', // deve ser ignorado quando tipo != Público externo
    prova: 'Tem crachá funcional guardado no bolso frontal.',
    declarouVerdade: true,
  });
  assert.equal(servidorValido.valido, true);
  assert.equal(servidorValido.dadosLimpos?.tipo, 'Servidor');
  assert.equal(servidorValido.dadosLimpos?.matricula, undefined);
  assert.equal(servidorValido.dadosLimpos?.cpf, undefined);
  assert.match(servidorValido.dadosLimpos?.chaveSolicitante || '', /^servidor_[0-9a-f]{16}$/);

  const terceirizadoValido = validarAlegacaoCompleta({
    tipo: 'Terceirizado',
    nome: 'José Roberto Santos',
    prova: 'Marmita azul com tampa travada e colher inox dentro.',
    declarouVerdade: true,
  });
  assert.equal(terceirizadoValido.valido, true);
  assert.equal(terceirizadoValido.dadosLimpos?.tipo, 'Terceirizado');
  assert.match(
    terceirizadoValido.dadosLimpos?.chaveSolicitante || '',
    /^terceirizado_[0-9a-f]{16}$/
  );

  const externoInvalido = validarAlegacaoCompleta({
    tipo: 'Público externo',
    nome: 'Mariana Costa Dias',
    cpf: '111.111.111-11',
    contato: '12',
    prova: 'Guarda-chuva preto com cabo de madeira.',
    declarouVerdade: true,
  });
  assert.equal(externoInvalido.valido, false);
  assert.ok(externoInvalido.errosCampos.cpf);
  assert.ok(externoInvalido.errosCampos.contato);

  const externoValido = validarAlegacaoCompleta({
    tipo: 'Público externo',
    nome: 'Mariana Costa Dias',
    cpf: '52998224725',
    contato: '(84) 99988-7766',
    prova: 'Guarda-chuva preto com cabo de madeira.',
    declarouVerdade: true,
  });
  assert.equal(externoValido.valido, true);
  assert.equal(externoValido.dadosLimpos?.tipo, 'Público externo');
  assert.equal(externoValido.dadosLimpos?.cpf, '529.982.247-25');
  assert.equal(externoValido.dadosLimpos?.contato, '(84) 99988-7766');
  assert.equal(externoValido.dadosLimpos?.chaveSolicitante, 'externo_52998224725');

  // Mesma pessoa com acentuação diferente gera mesma chave para Servidor/Terceirizado
  assert.equal(
    gerarChaveSolicitanteAlegacao({ tipo: 'Servidor', nome: 'José André Silva' }),
    gerarChaveSolicitanteAlegacao({ tipo: 'Servidor', nome: 'jose  andre silva' })
  );

  assert.equal(
    formatarResumoSolicitanteAlegacao({
      tipo: 'Público externo',
      nome: 'Mariana Costa Dias',
      cpf: '529.982.247-25',
      contato: '(84) 99988-7766',
    }),
    'Mariana Costa Dias (Público externo) · CPF 529.982.247-25 · (84) 99988-7766'
  );
  assert.equal(
    formatarResumoSolicitanteAlegacao({
      tipo: 'Servidor',
      nome: 'Carlos Eduardo Lima',
    }),
    'Carlos Eduardo Lima (Servidor)'
  );
});

test('obterChaveHoraAtualUtc e filtrarItensMaisDe60Dias calculam janela UTC e itens antigos em espera', () => {
  const ref = new Date(Date.UTC(2026, 6, 15, 14, 22, 0));
  assert.equal(obterChaveHoraAtualUtc(ref), '2026_7_15_14');

  assert.equal(calcularDiasNoAcervo('2026-01-01', '2026-03-03'), 61);
  assert.equal(calcularDiasNoAcervo('2026-03-01', '2026-03-03'), 2);

  const antigos = filtrarItensMaisDe60Dias(
    [
      { ...itensBase[0], id: 'antigo', status: 'aguardando', dataAchado: '2026-01-01' },
      { ...itensBase[0], id: 'recente', status: 'aguardando', dataAchado: '2026-02-15' },
      { ...itensBase[0], id: 'devolvido', status: 'devolvido', dataAchado: '2025-10-01' },
    ],
    '2026-03-05'
  );
  assert.deepEqual(
    antigos.map((i) => i.id),
    ['antigo']
  );
});
