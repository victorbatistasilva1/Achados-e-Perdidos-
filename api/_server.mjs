// server/app.ts
import express from "express";
import helmet from "helmet";
import fs2 from "node:fs";
import net from "node:net";
import path2 from "node:path";
import { gzipSync } from "node:zlib";

// src/config/identidadeVisual.ts
var VERSAO_IDENTIDADE_VISUAL = "4.0.0";
var ARQUIVO_MANUAL_IDENTIDADE_PDF = `SIGAP-Identidade-Visual-v${VERSAO_IDENTIDADE_VISUAL}.pdf`;
function hexParaRgbTupla(hex) {
  const limpo = hex.replace("#", "").trim();
  const expandido = limpo.length === 3 ? limpo.split("").map((c) => c + c).join("") : limpo;
  const num = Number.parseInt(expandido, 16);
  if (Number.isNaN(num)) return [16, 44, 34];
  return [num >> 16 & 255, num >> 8 & 255, num & 255];
}
var PALETA_SIGAP = {
  // Verdes dominantes
  verdeProfundo: "#102C22",
  verdeHistorico: "#174C36",
  verdeAcao: "#2E8B3C",
  verdePrincipalBotao: "#237432",
  verdeTextoClaro: "#1E6B2D",
  verdeSuave: "#EDF6EF",
  verdeSuaveHover: "#DFEFE3",
  verdeClaroBorda: "#B4D7BC",
  verdeClaroMarca: "#D5E8DA",
  verdeDestaqueEscuro: "#7EE3A8",
  verdeUiEscuro: "#9EEAB9",
  verdeAcaoEscuro: "#247834",
  // Vermelhos institucionais (acento complementar e erro — nunca sucesso)
  vermelhoInstitucional: "#C52B40",
  vermelhoComplementar: "#A61B2B",
  vermelhoClaro: "#F87171",
  vermelhoClaroTexto: "#FCA5A5",
  vermelhoSuave: "#FDF2F4",
  vermelhoBorda: "#F2BCC4",
  // Complementares e superfícies neutras
  azulPatrimonio: "#25638D",
  azulPatrimonioTexto: "#1A4E73",
  azulPatrimonioSuave: "#EFF6FB",
  azulPatrimonioBorda: "#B8D5EA",
  azulPatrimonioEscuro: "#60A5FA",
  azulPatrimonioEscuroInfo: "#BAE6FD",
  branco: "#FFFFFF",
  cinzaNeutro: "#F4F6F8",
  fundoSutil: "#E9EDF1",
  areiaArquitetonica: "#D9D3BD",
  papelArquitetonico: "#F7F5EE",
  papelBorda: "#C8DDD0",
  papelBordaForte: "#97C7A9",
  papelSuave: "#EBF5EE",
  papelTextoSecundario: "#2E4B3E",
  // Semântica funcional (Aguardando / Atenção em âmbar; Devolvido / Sucesso em verde)
  ambar: "#B45309",
  ambarTexto: "#8A3D06",
  ambarSuave: "#FDF7EB",
  ambarBorda: "#E6C98E",
  ambarEscuro: "#F59E0B",
  // Tipografia, bordas e tema escuro
  textoPrincipal: "#102C22",
  textoSecundario: "#2C443A",
  textoSuave: "#4A6058",
  borda: "#D4DCE2",
  bordaForte: "#AEB9C2",
  bordaDivisoria: "#E3E8EC",
  escuroFundo: "#0A1B15",
  escuroCabecalho: "#0E251D",
  escuroSutil: "#153629",
  escuroBorda: "#1F4A39",
  escuroTextoSuave: "#CCD8D1",
  escuroTextoDiscreto: "#A7BAB0",
  pretoOficio: "#111827"
};
var PALETA_SIGAP_RGB = {
  verdeProfundo: hexParaRgbTupla(PALETA_SIGAP.verdeProfundo),
  verdeHistorico: hexParaRgbTupla(PALETA_SIGAP.verdeHistorico),
  verdeAcao: hexParaRgbTupla(PALETA_SIGAP.verdeAcao),
  verdePrincipalBotao: hexParaRgbTupla(PALETA_SIGAP.verdePrincipalBotao),
  verdeTextoClaro: hexParaRgbTupla(PALETA_SIGAP.verdeTextoClaro),
  verdeSuave: hexParaRgbTupla(PALETA_SIGAP.verdeSuave),
  verdeClaroBorda: hexParaRgbTupla(PALETA_SIGAP.verdeClaroBorda),
  verdeClaroMarca: hexParaRgbTupla(PALETA_SIGAP.verdeClaroMarca),
  verdeDestaqueEscuro: hexParaRgbTupla(PALETA_SIGAP.verdeDestaqueEscuro),
  verdeUiEscuro: hexParaRgbTupla(PALETA_SIGAP.verdeUiEscuro),
  verdeAcaoEscuro: hexParaRgbTupla(PALETA_SIGAP.verdeAcaoEscuro),
  vermelhoInstitucional: hexParaRgbTupla(PALETA_SIGAP.vermelhoInstitucional),
  vermelhoComplementar: hexParaRgbTupla(PALETA_SIGAP.vermelhoComplementar),
  vermelhoClaro: hexParaRgbTupla(PALETA_SIGAP.vermelhoClaro),
  vermelhoSuave: hexParaRgbTupla(PALETA_SIGAP.vermelhoSuave),
  vermelhoBorda: hexParaRgbTupla(PALETA_SIGAP.vermelhoBorda),
  azulPatrimonio: hexParaRgbTupla(PALETA_SIGAP.azulPatrimonio),
  azulPatrimonioSuave: hexParaRgbTupla(PALETA_SIGAP.azulPatrimonioSuave),
  azulPatrimonioEscuro: hexParaRgbTupla(PALETA_SIGAP.azulPatrimonioEscuro),
  branco: hexParaRgbTupla(PALETA_SIGAP.branco),
  cinzaNeutro: hexParaRgbTupla(PALETA_SIGAP.cinzaNeutro),
  fundoSutil: hexParaRgbTupla(PALETA_SIGAP.fundoSutil),
  areiaArquitetonica: hexParaRgbTupla(PALETA_SIGAP.areiaArquitetonica),
  papelArquitetonico: hexParaRgbTupla(PALETA_SIGAP.papelArquitetonico),
  ambar: hexParaRgbTupla(PALETA_SIGAP.ambar),
  ambarTexto: hexParaRgbTupla(PALETA_SIGAP.ambarTexto),
  ambarSuave: hexParaRgbTupla(PALETA_SIGAP.ambarSuave),
  ambarBorda: hexParaRgbTupla(PALETA_SIGAP.ambarBorda),
  ambarEscuro: hexParaRgbTupla(PALETA_SIGAP.ambarEscuro),
  textoPrincipal: hexParaRgbTupla(PALETA_SIGAP.textoPrincipal),
  textoSecundario: hexParaRgbTupla(PALETA_SIGAP.textoSecundario),
  textoSuave: hexParaRgbTupla(PALETA_SIGAP.textoSuave),
  borda: hexParaRgbTupla(PALETA_SIGAP.borda),
  bordaForte: hexParaRgbTupla(PALETA_SIGAP.bordaForte),
  bordaDivisoria: hexParaRgbTupla(PALETA_SIGAP.bordaDivisoria),
  escuroFundo: hexParaRgbTupla(PALETA_SIGAP.escuroFundo),
  escuroSutil: hexParaRgbTupla(PALETA_SIGAP.escuroSutil),
  escuroBorda: hexParaRgbTupla(PALETA_SIGAP.escuroBorda),
  escuroTextoSuave: hexParaRgbTupla(PALETA_SIGAP.escuroTextoSuave),
  pretoOficio: hexParaRgbTupla(PALETA_SIGAP.pretoOficio)
};
var FILETE_TRICOLOR_SIGAP = [
  { proporcao: 0.78, percentual: "78%", cor: PALETA_SIGAP.verdeAcao, nome: "Verde de a\xE7\xE3o" },
  { proporcao: 0.12, percentual: "12%", cor: PALETA_SIGAP.areiaArquitetonica, nome: "Areia arquitet\xF4nica" },
  { proporcao: 0.1, percentual: "10%", cor: PALETA_SIGAP.vermelhoInstitucional, nome: "Vermelho institucional" }
];
var TIPOGRAFIA_SIGAP = {
  marca: {
    familia: "Plus Jakarta Sans",
    pesos: "800",
    token: "--fonte-marca",
    stack: "'Plus Jakarta Sans', 'Manrope', system-ui, sans-serif",
    papel: "Exclusiva para o nome SIGAP na logomarca, abertura e esp\xE9cimes da marca."
  },
  titulo: {
    familia: "Manrope",
    pesos: "600 \xB7 700 \xB7 800",
    token: "--fonte-titulo",
    stack: "'Manrope', system-ui, sans-serif",
    papel: "800 em t\xEDtulos principais, 700 em se\xE7\xF5es e indicadores, 600 em subt\xEDtulos e cards."
  },
  corpo: {
    familia: "Inter",
    pesos: "400 \xB7 500 \xB7 600 \xB7 700",
    token: "--fonte-corpo",
    stack: "'Inter', system-ui, sans-serif",
    papel: "Leitura (400, lh 1.45\u20131.65), metadados (400/500), formul\xE1rios, tabelas e bot\xF5es (600) e destaques operacionais/editoriais (700)."
  },
  mono: {
    familia: "JetBrains Mono",
    pesos: "500 \xB7 600",
    token: "--fonte-mono",
    stack: "'JetBrains Mono', ui-monospace, monospace",
    papel: "Restrita a c\xF3digos SIG-XXXX, identificadores, vers\xF5es, hex de cores e n\xFAmeros t\xE9cnicos."
  },
  editorial: {
    familia: "Fraunces",
    pesos: "500 Italic",
    token: "--fonte-editorial",
    stack: "'Fraunces', Georgia, serif",
    papel: 'Assinatura editorial restrita exclusivamente \xE0 express\xE3o "Entre Trilhos e Mem\xF3rias".'
  },
  hospedagem: "local (@fontsource)"
};
var TOKENS_POST_INSTAGRAM_SIGAP = {
  dimensoes: {
    quadrado: { largura: 1080, altura: 1080 },
    retrato: { largura: 1080, altura: 1350 },
    story: { largura: 1080, altura: 1920 },
    paisagem: { largura: 1080, altura: 566 }
  },
  zonasSeguras: {
    story: { topoPx: 250, basePx: 350, lateralPx: 64 },
    quadrado: { topoPx: 56, basePx: 44, lateralPx: 64 },
    retrato: { topoPx: 64, basePx: 52, lateralPx: 72 },
    paisagem: { topoPx: 26, basePx: 20, lateralPx: 56 }
  },
  superficies: {
    claro: {
      fundoBase: PALETA_SIGAP.cinzaNeutro,
      cartao: PALETA_SIGAP.branco,
      modulo: PALETA_SIGAP.cinzaNeutro,
      papelArquitetonico: PALETA_SIGAP.papelArquitetonico,
      papelBorda: PALETA_SIGAP.papelBorda,
      borda: PALETA_SIGAP.borda,
      bordaDivisoria: PALETA_SIGAP.bordaDivisoria,
      textoPrincipal: PALETA_SIGAP.textoPrincipal,
      textoSecundario: PALETA_SIGAP.textoSecundario,
      textoSuave: PALETA_SIGAP.textoSuave,
      gradeArquitetonica: PALETA_SIGAP.verdeProfundo,
      tracoArquitetonico: PALETA_SIGAP.verdeHistorico,
      cruzPrancheta: PALETA_SIGAP.vermelhoInstitucional
    },
    escuro: {
      fundoBase: PALETA_SIGAP.escuroFundo,
      cabecalho: PALETA_SIGAP.escuroCabecalho,
      superficieSutil: PALETA_SIGAP.escuroSutil,
      borda: PALETA_SIGAP.escuroBorda,
      textoPrincipal: PALETA_SIGAP.branco,
      textoSecundario: PALETA_SIGAP.escuroTextoSuave,
      textoDiscreto: PALETA_SIGAP.escuroTextoDiscreto,
      destaqueVerde: PALETA_SIGAP.verdeDestaqueEscuro,
      destaqueUi: PALETA_SIGAP.verdeUiEscuro,
      vermelhoClaro: PALETA_SIGAP.vermelhoClaro,
      gradeArquitetonica: PALETA_SIGAP.areiaArquitetonica,
      tracoArquitetonico: PALETA_SIGAP.areiaArquitetonica,
      cruzPrancheta: PALETA_SIGAP.areiaArquitetonica
    }
  },
  seloCodigo: {
    claro: {
      fundo: PALETA_SIGAP.verdeSuave,
      borda: PALETA_SIGAP.verdeClaroBorda,
      texto: PALETA_SIGAP.verdeHistorico
    },
    escuro: {
      fundo: PALETA_SIGAP.escuroSutil,
      borda: PALETA_SIGAP.escuroBorda,
      texto: PALETA_SIGAP.verdeDestaqueEscuro
    }
  },
  barraTopoCard: {
    proporcaoPrincipal: 0.78,
    proporcaoAcento: 0.22,
    corPrincipalPadrao: PALETA_SIGAP.verdeHistorico,
    corPrincipalDevolvido: PALETA_SIGAP.verdeAcao,
    corAcento: PALETA_SIGAP.vermelhoInstitucional
  },
  fileteTricolor: FILETE_TRICOLOR_SIGAP,
  modulos: {
    fundoClaro: PALETA_SIGAP.cinzaNeutro,
    bordaClara: PALETA_SIGAP.borda,
    fundoEscuro: PALETA_SIGAP.escuroSutil,
    bordaEscura: PALETA_SIGAP.escuroBorda,
    acentoVerde: PALETA_SIGAP.verdeAcao,
    acentoVermelho: PALETA_SIGAP.vermelhoInstitucional,
    acentoAzulPatrimonio: PALETA_SIGAP.azulPatrimonio,
    acentoAmbar: PALETA_SIGAP.ambar
  },
  semaforoStatus: {
    aguardando: {
      fundoClaro: PALETA_SIGAP.ambarSuave,
      bordaClara: PALETA_SIGAP.ambarBorda,
      textoClaro: PALETA_SIGAP.ambarTexto,
      acento: PALETA_SIGAP.ambar,
      fundoEscuro: PALETA_SIGAP.escuroSutil,
      textoEscuro: PALETA_SIGAP.ambarEscuro
    },
    devolvido: {
      fundoClaro: PALETA_SIGAP.verdeSuave,
      bordaClara: PALETA_SIGAP.verdeClaroBorda,
      textoClaro: PALETA_SIGAP.verdeTextoClaro,
      acento: PALETA_SIGAP.verdeAcao,
      fundoEscuro: PALETA_SIGAP.escuroSutil,
      textoEscuro: PALETA_SIGAP.verdeDestaqueEscuro
    }
  },
  grafismos: {
    opacidadeGradeClara: 0.055,
    opacidadeGradeEscura: 0.065,
    opacidadeArcosClara: 0.12,
    opacidadeArcosEscura: 0.13,
    opacidadeFachadasClara: 0.13,
    opacidadeFachadasEscura: 0.14,
    opacidadeCruzetas: 0.45,
    opacidadeLineArtPrincipal: 1,
    opacidadeLineArtSecundario: 0.82,
    opacidadeLineArtDetalhe: 0.68
  },
  tipografia: {
    marca: TIPOGRAFIA_SIGAP.marca.familia,
    titulo: TIPOGRAFIA_SIGAP.titulo.familia,
    corpo: TIPOGRAFIA_SIGAP.corpo.familia,
    mono: TIPOGRAFIA_SIGAP.mono.familia,
    editorial: TIPOGRAFIA_SIGAP.editorial.familia
  }
};
var PWA_SIGAP_CONFIG = {
  nomeCompleto: "SIGAP \u2014 Achados & Perdidos | IFRN",
  nomeCurto: "SIGAP",
  themeColor: PALETA_SIGAP.verdeProfundo,
  themeColorEscuro: PALETA_SIGAP.escuroFundo,
  backgroundColor: PALETA_SIGAP.verdeProfundo
};
var LOGO_INSTAGRAM_SIGAP_CONFIG = {
  identificador: "logo-instagram",
  nomeApresentacao: "Vers\xE3o para perfil de Instagram",
  dimensaoPx: 1080,
  proporcao: "1:1",
  diametroAreaSeguraRatio: 0.8,
  diametroAreaSeguraPx: 864,
  raioAreaSeguraPx: 432,
  escalaEmblema: 6.5,
  emblemaOffsetX: 153.71,
  emblemaOffsetY: 184.78,
  fundoPrincipal: PALETA_SIGAP.verdeProfundo,
  fundoContrasteClaro: PALETA_SIGAP.branco,
  coresOficiais: [
    PALETA_SIGAP.verdeProfundo,
    PALETA_SIGAP.verdeHistorico,
    PALETA_SIGAP.verdeAcao,
    PALETA_SIGAP.branco,
    PALETA_SIGAP.areiaArquitetonica
  ]
};

// server/crypto.ts
import {
  createHash,
  randomBytes,
  scrypt,
  timingSafeEqual
} from "node:crypto";
import { promisify } from "node:util";
var scryptAsync = promisify(scrypt);
var SCRYPT_KEY_LEN = 64;
async function gerarHashSenhaServidor(senha) {
  const salt = randomBytes(16).toString("hex");
  const derivado = await scryptAsync(senha, salt, SCRYPT_KEY_LEN);
  return `scrypt$${salt}$${derivado.toString("hex")}`;
}
async function verificarHashSenhaServidor(senha, hashArmazenado) {
  if (!senha || !hashArmazenado || !hashArmazenado.startsWith("scrypt$")) {
    return false;
  }
  const partes = hashArmazenado.split("$");
  if (partes.length !== 3) {
    return false;
  }
  const [, salt, esperadoHex] = partes;
  if (!salt || !esperadoHex || !/^[a-f0-9]+$/i.test(esperadoHex)) {
    return false;
  }
  const esperadoBuf = Buffer.from(esperadoHex, "hex");
  const derivado = await scryptAsync(senha, salt, esperadoBuf.length);
  if (derivado.length !== esperadoBuf.length) {
    return false;
  }
  return timingSafeEqual(derivado, esperadoBuf);
}
function gerarTokenAleatorioHex(bytes = 32) {
  return randomBytes(bytes).toString("hex");
}
function hashSha256Hex(valor) {
  return createHash("sha256").update(valor, "utf8").digest("hex");
}
function compararHashConstante(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

// server/store.ts
import fs from "node:fs";
import path from "node:path";
import pg from "pg";

// server/validation.ts
var CAMPUS_ID = "natal-centro-historico";
var TAMANHO_MINIMO_SENHA = 8;
var LOCAIS_OPCOES = [
  "Biblioteca",
  "P\xE1tio",
  "Cantina",
  "Quadra",
  "Corredor",
  "Banheiro",
  "Sala de aula",
  "Audit\xF3rio",
  "Outro"
];
var TURNOS_OPCOES = ["Matutino", "Vespertino", "Noturno"];
var VINCULOS_ENCONTRADO_POR = [
  "Aluno",
  "Servidor",
  "Terceirizado"
];
var VINCULOS_DONO = [
  "Aluno",
  "Servidor",
  "Terceirizado",
  "P\xFAblico externo"
];
function sanitizarTexto(valor, maxLength) {
  if (typeof valor !== "string") return "";
  let limpo = valor.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "").replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "").replace(/<[^>]*>/g, "").replace(/[<>]/g, "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
  if (typeof maxLength === "number" && maxLength >= 0) {
    limpo = limpo.slice(0, maxLength);
  }
  return limpo;
}
function normalizarEmail(emailBruto) {
  return sanitizarTexto(emailBruto, 160).toLowerCase();
}
function validarEmail(emailBruto) {
  const email = normalizarEmail(emailBruto);
  if (!email) {
    return { valido: false, emailNormalizado: "", erro: "Informe seu e-mail." };
  }
  const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!regexEmail.test(email)) {
    return {
      valido: false,
      emailNormalizado: email,
      erro: "Digite um endere\xE7o de e-mail v\xE1lido."
    };
  }
  return { valido: true, emailNormalizado: email };
}
function analisarIdentificadorLoginServidor(bruto) {
  const limpo = sanitizarTexto(bruto, 160);
  if (!limpo) {
    return {
      valido: false,
      erro: "Informe seu usu\xE1rio (e-mail do Administrador Geral, matr\xEDcula ou CPF)."
    };
  }
  if (limpo.includes("@")) {
    const emailRes = validarEmail(limpo);
    if (!emailRes.valido) {
      return {
        valido: false,
        erro: emailRes.erro || "Digite um endere\xE7o de e-mail v\xE1lido."
      };
    }
    return {
      valido: true,
      modo: "email",
      emailNormalizado: emailRes.emailNormalizado
    };
  }
  if (!/^[0-9.\-\s]+$/.test(limpo)) {
    return {
      valido: false,
      erro: "Informe um e-mail (Admin Geral), matr\xEDcula num\xE9rica (Admin) ou CPF v\xE1lido (Bolsista)."
    };
  }
  const digitos = limpo.replace(/\D/g, "");
  if (digitos.length < 5 || digitos.length > 15) {
    return {
      valido: false,
      erro: "Matr\xEDcula (5 a 15 d\xEDgitos) ou CPF (11 d\xEDgitos) inv\xE1lido."
    };
  }
  const cpfCheck = digitos.length === 11 ? validarCpf(digitos) : null;
  return {
    valido: true,
    modo: "numerico",
    digitos,
    ehCpfValido: Boolean(cpfCheck?.valido),
    ...cpfCheck?.valido ? { cpfFormatado: cpfCheck.cpfFormatado } : {}
  };
}
function validarForcaSenha(senha) {
  if (typeof senha !== "string" || senha.length < TAMANHO_MINIMO_SENHA) {
    return {
      valido: false,
      erro: `A senha deve ter pelo menos ${TAMANHO_MINIMO_SENHA} caracteres.`
    };
  }
  if (senha.length > 128) {
    return { valido: false, erro: "A senha deve ter no m\xE1ximo 128 caracteres." };
  }
  if (!/[A-Za-z]/.test(senha) || !/[0-9]/.test(senha)) {
    return {
      valido: false,
      erro: "A senha deve combinar letras e n\xFAmeros."
    };
  }
  return { valido: true };
}
function obterDataHojeISO(agora = /* @__PURE__ */ new Date()) {
  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, "0");
  const dia = String(agora.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}
function parseDataLocalISO(dataISO) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dataISO.trim());
  if (!match) return null;
  const ano = Number(match[1]);
  const mes = Number(match[2]);
  const dia = Number(match[3]);
  const dt = new Date(ano, mes - 1, dia);
  if (dt.getFullYear() !== ano || dt.getMonth() !== mes - 1 || dt.getDate() !== dia) {
    return null;
  }
  return dt;
}
function formatarDataBR(valor) {
  if (!valor) return "";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor.trim());
  if (match) {
    return `${match[3]}/${match[2]}/${match[1]}`;
  }
  const dt = new Date(valor);
  if (Number.isNaN(dt.getTime())) return "";
  return `${String(dt.getDate()).padStart(2, "0")}/${String(dt.getMonth() + 1).padStart(2, "0")}/${dt.getFullYear()}`;
}
function verificarExpiracaoUsuarioServidor(usuario, agora = /* @__PURE__ */ new Date()) {
  if (usuario.arquivado) {
    return {
      bloqueado: true,
      mensagem: "Esta conta foi desativada ou arquivada. Procure um administrador."
    };
  }
  if (usuario.pendenteAprovacao) {
    return {
      bloqueado: true,
      mensagem: "Sua solicita\xE7\xE3o aguarda aprova\xE7\xE3o e ativa\xE7\xE3o de um administrador da SEAC ou COAPAC."
    };
  }
  if (usuario.perfil === "superadmin") {
    return { bloqueado: false };
  }
  if (!usuario.ativo) {
    return {
      bloqueado: true,
      mensagem: "Sua conta foi desativada. Procure um administrador."
    };
  }
  if (usuario.perfil === "admin") {
    return { bloqueado: false };
  }
  if (!usuario.acessoValidoAte || !parseDataLocalISO(usuario.acessoValidoAte)) {
    return {
      bloqueado: true,
      mensagem: "Seu acesso de bolsista n\xE3o possui data de validade definida. Procure um administrador."
    };
  }
  const hoje = obterDataHojeISO(agora);
  if (hoje > usuario.acessoValidoAte) {
    return {
      bloqueado: true,
      mensagem: `Seu acesso expirou em ${formatarDataBR(usuario.acessoValidoAte)}. Procure um administrador.`
    };
  }
  return { bloqueado: false };
}
function podeCriarPerfilServidor(atorPerfil, alvoPerfil) {
  if (atorPerfil === "superadmin") {
    return alvoPerfil === "admin" || alvoPerfil === "bolsista";
  }
  if (atorPerfil === "admin") {
    return alvoPerfil === "bolsista";
  }
  return false;
}
function podeGerenciarUsuarioServidor(atorPerfil, alvoPerfil) {
  if (atorPerfil !== "superadmin" && atorPerfil !== "admin") return false;
  if (alvoPerfil === "superadmin") return false;
  if (atorPerfil === "superadmin") return true;
  return alvoPerfil === "bolsista";
}
function sanitizarFotoUrlServidor(url) {
  if (url === void 0 || url === null || url === "") {
    return { valido: true, url: void 0 };
  }
  if (typeof url !== "string") {
    return { valido: false, erro: "Formato de imagem inv\xE1lido." };
  }
  const aparada = url.trim();
  if (!aparada) return { valido: true, url: void 0 };
  if (/^https:\/\//i.test(aparada)) {
    if (aparada.length > 500 || /[\s\u0000-\u001F\u007F]/.test(aparada)) {
      return {
        valido: false,
        erro: "A URL HTTPS da imagem \xE9 inv\xE1lida ou excede 500 caracteres."
      };
    }
    try {
      const parsed = new URL(aparada);
      if (parsed.protocol !== "https:" || parsed.username || parsed.password || !parsed.hostname) {
        return {
          valido: false,
          erro: "Informe uma URL HTTPS v\xE1lida sem credenciais embutidas."
        };
      }
      return { valido: true, url: parsed.toString() };
    } catch {
      return { valido: false, erro: "URL HTTPS da imagem inv\xE1lida." };
    }
  }
  const matchData = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/i.exec(
    aparada
  );
  if (!matchData) {
    return {
      valido: false,
      erro: "Somente imagens PNG, JPEG ou WebP v\xE1lidas (ou URL HTTPS) s\xE3o permitidas."
    };
  }
  if (aparada.length > 2e6) {
    return {
      valido: false,
      erro: "A imagem comprimida excede o limite m\xE1ximo permitido."
    };
  }
  const bytes = Buffer.from(matchData[2].slice(0, 32), "base64");
  const tipo = matchData[1].toLowerCase();
  const ehPng = bytes.length >= 8 && bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71;
  const ehJpg = bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  const ehWebp = bytes.length >= 12 && bytes[0] === 82 && bytes[1] === 73 && bytes[2] === 70 && bytes[3] === 70 && bytes[8] === 87 && bytes[9] === 69 && bytes[10] === 66 && bytes[11] === 80;
  if (tipo === "png" && !ehPng || (tipo === "jpeg" || tipo === "jpg") && !ehJpg || tipo === "webp" && !ehWebp) {
    return {
      valido: false,
      erro: "O conte\xFAdo bin\xE1rio da imagem n\xE3o corresponde a PNG, JPEG ou WebP v\xE1lido."
    };
  }
  return { valido: true, url: aparada };
}
function validarMatricula(matriculaBruta) {
  const matricula = sanitizarTexto(matriculaBruta, 30);
  if (!/^[0-9]{5,15}$/.test(matricula)) {
    return {
      valido: false,
      matriculaLimpa: matricula,
      erro: "Use apenas n\xFAmeros, de 5 a 15 d\xEDgitos."
    };
  }
  return { valido: true, matriculaLimpa: matricula };
}
function formatarCpf(cpfBruto) {
  const digitos = String(cpfBruto || "").replace(/\D/g, "").slice(0, 11);
  if (digitos.length <= 3) return digitos;
  if (digitos.length <= 6) return `${digitos.slice(0, 3)}.${digitos.slice(3)}`;
  if (digitos.length <= 9) {
    return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6)}`;
  }
  return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6, 9)}-${digitos.slice(9)}`;
}
function validarCpf(cpfBruto) {
  const digitos = String(cpfBruto || "").replace(/\D/g, "");
  if (digitos.length !== 11 || /^(\d)\1{10}$/.test(digitos)) {
    return {
      valido: false,
      cpfFormatado: formatarCpf(digitos),
      erro: "Informe um CPF v\xE1lido com 11 d\xEDgitos."
    };
  }
  let soma = 0;
  for (let i = 0; i < 9; i += 1) soma += Number(digitos[i]) * (10 - i);
  let resto = soma * 10 % 11;
  if (resto === 10) resto = 0;
  if (resto !== Number(digitos[9])) {
    return {
      valido: false,
      cpfFormatado: formatarCpf(digitos),
      erro: "O CPF informado n\xE3o \xE9 v\xE1lido."
    };
  }
  soma = 0;
  for (let i = 0; i < 10; i += 1) soma += Number(digitos[i]) * (11 - i);
  resto = soma * 10 % 11;
  if (resto === 10) resto = 0;
  if (resto !== Number(digitos[10])) {
    return {
      valido: false,
      cpfFormatado: formatarCpf(digitos),
      erro: "O CPF informado n\xE3o \xE9 v\xE1lido."
    };
  }
  return { valido: true, cpfFormatado: formatarCpf(digitos) };
}
function validarContatoExterno(contatoBruto) {
  const contato = sanitizarTexto(contatoBruto, 160);
  if (!contato) {
    return {
      valido: false,
      contatoLimpo: "",
      erro: "Informe um e-mail ou telefone para contato."
    };
  }
  if (contato.includes("@")) {
    const res = validarEmail(contato);
    if (!res.valido) {
      return {
        valido: false,
        contatoLimpo: contato,
        erro: "Informe um e-mail v\xE1lido ou telefone com DDD."
      };
    }
    return { valido: true, contatoLimpo: res.emailNormalizado };
  }
  const digitos = contato.replace(/\D/g, "");
  if (!/^[0-9()\s+\-.]+$/.test(contato) || digitos.length < 8 || digitos.length > 13) {
    return {
      valido: false,
      contatoLimpo: contato,
      erro: "Informe um e-mail v\xE1lido ou telefone com DDD."
    };
  }
  return { valido: true, contatoLimpo: contato };
}
function mascararMatricula(matricula) {
  const limpa = String(matricula || "").trim();
  if (!limpa) return "";
  if (limpa.length <= 4) return "\u2022\u2022\u2022\u2022";
  return `${"\u2022".repeat(limpa.length - 4)}${limpa.slice(-4)}`;
}
function mascararCpf(cpf) {
  const limpo = String(cpf || "").trim();
  if (!limpo) return "";
  const digitos = limpo.replace(/\D/g, "");
  if (digitos.length === 11) {
    return `\u2022\u2022\u2022.\u2022\u2022\u2022.\u2022\u2022${digitos.slice(8, 9)}-${digitos.slice(9, 11)}`;
  }
  return "\u2022\u2022\u2022.\u2022\u2022\u2022.\u2022\u2022\u2022-\u2022\u2022";
}
function mascararContato(contato) {
  const limpo = String(contato || "").trim();
  if (!limpo) return "";
  if (limpo.includes("@")) {
    const [usuario, dominio] = limpo.split("@");
    const prefixo = usuario.slice(0, Math.min(2, usuario.length));
    return `${prefixo}\u2022\u2022\u2022@${dominio || "\u2022\u2022\u2022"}`;
  }
  const digitos = limpo.replace(/\D/g, "");
  if (digitos.length >= 4) {
    return `\u2022\u2022\u2022\u2022-${digitos.slice(-4)}`;
  }
  return "contato restrito";
}
function mascararIdentificadorUsuario(usuario) {
  if (usuario.perfil === "superadmin") {
    return mascararContato(usuario.email || usuario.identificadorLogin);
  }
  if (usuario.perfil === "admin") {
    return mascararMatricula(usuario.matricula || usuario.identificadorLogin);
  }
  return mascararCpf(usuario.cpf || usuario.identificadorLogin);
}
function projetarItemParaPerfil(item, perfil) {
  if (perfil === "superadmin" || perfil === "admin") {
    return item;
  }
  return {
    ...item,
    ...item.encontradoPorMatricula ? { encontradoPorMatricula: mascararMatricula(item.encontradoPorMatricula) } : {},
    ...item.donoMatricula ? { donoMatricula: mascararMatricula(item.donoMatricula) } : {},
    ...item.donoCpf ? { donoCpf: mascararCpf(item.donoCpf) } : {},
    ...item.donoContato ? { donoContato: mascararContato(item.donoContato) } : {}
  };
}
function gerarHashHex64Servidor(texto) {
  let h1 = 2166136261;
  let h2 = 16777619;
  for (let i = 0; i < texto.length; i += 1) {
    const c = texto.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 16777619) >>> 0;
    h2 ^= c + i;
    h2 = Math.imul(h2, 2246822507) >>> 0;
  }
  return `${h1.toString(16).padStart(8, "0")}${h2.toString(16).padStart(8, "0")}`;
}
function normalizarNomeChaveServidor(nome) {
  return sanitizarTexto(nome, 80).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
}
function gerarChaveSolicitanteServidor(params) {
  const tipoEfetivo = params.tipo && VINCULOS_DONO.includes(params.tipo) ? params.tipo : "Aluno";
  if (tipoEfetivo === "Aluno") {
    const mat = sanitizarTexto(params.matricula || "", 30).replace(/\D/g, "");
    return `aluno_${mat}`;
  }
  if (tipoEfetivo === "P\xFAblico externo") {
    const cpfDigitos = String(params.cpf || "").replace(/\D/g, "");
    return `externo_${cpfDigitos}`;
  }
  const prefixo = tipoEfetivo === "Servidor" ? "servidor" : "terceirizado";
  return `${prefixo}_${gerarHashHex64Servidor(`${prefixo}:${normalizarNomeChaveServidor(params.nome)}`)}`;
}
function validarAlegacaoServidor(input) {
  let tipo;
  if (input.tipo === void 0) {
    tipo = "Aluno";
  } else if (typeof input.tipo === "string" && VINCULOS_DONO.includes(input.tipo)) {
    tipo = input.tipo;
  } else {
    return {
      valido: false,
      erro: "Selecione seu v\xEDnculo (Aluno, Servidor, Terceirizado ou P\xFAblico externo)."
    };
  }
  const nome = sanitizarTexto(input.nome, 80).replace(/\s+/g, " ");
  const palavrasNome = nome.split(" ").filter((p) => p.length >= 2);
  if (nome.length < 4 || palavrasNome.length < 2) {
    return {
      valido: false,
      erro: "Informe seu nome completo (pelo menos nome e sobrenome)."
    };
  }
  let matricula;
  let cpf;
  let contato;
  if (tipo === "Aluno") {
    const matRes = validarMatricula(input.matricula);
    if (!matRes.valido) {
      return {
        valido: false,
        erro: matRes.erro || "Use apenas n\xFAmeros, de 5 a 15 d\xEDgitos."
      };
    }
    matricula = matRes.matriculaLimpa;
  } else if (tipo === "P\xFAblico externo") {
    const cpfRes = validarCpf(input.cpf);
    if (!cpfRes.valido) {
      return {
        valido: false,
        erro: cpfRes.erro || "Informe um CPF v\xE1lido com 11 d\xEDgitos."
      };
    }
    cpf = cpfRes.cpfFormatado;
    const contatoRes = validarContatoExterno(input.contato);
    if (!contatoRes.valido) {
      return {
        valido: false,
        erro: contatoRes.erro || "Informe um e-mail ou telefone para contato."
      };
    }
    contato = contatoRes.contatoLimpo;
  }
  const prova = sanitizarTexto(input.prova, 300);
  if (prova.length < 10) {
    return {
      valido: false,
      erro: "Descreva como prova que \xE9 o dono com pelo menos 10 caracteres."
    };
  }
  if (input.declarouVerdade !== true) {
    return {
      valido: false,
      erro: "Confirme a declara\xE7\xE3o de veracidade antes de enviar."
    };
  }
  const chaveSolicitante = gerarChaveSolicitanteServidor({
    tipo,
    nome,
    matricula,
    cpf
  });
  return {
    valido: true,
    dadosLimpos: {
      tipo,
      nome,
      ...matricula ? { matricula } : {},
      ...cpf ? { cpf } : {},
      ...contato ? { contato } : {},
      chaveSolicitante,
      prova
    }
  };
}
function podeEditarItemServidor(conta, item) {
  if (conta.perfil === "superadmin" || conta.perfil === "admin") {
    return true;
  }
  return Boolean(item.registradoPorUid) && item.registradoPorUid === conta.uid;
}
function podeEditarDataAchadoServidor(perfil) {
  return perfil === "superadmin" || perfil === "admin";
}
function obterVersaoConcorrenciaItemServidor(item) {
  return item.atualizadoEm || item.criadoEm;
}
function formatarValorCampoParaAuditoria(campo, valor) {
  const texto = String(valor ?? "").trim();
  if (!texto) return "N\xE3o informado";
  if (campo === "dataAchado") {
    return formatarDataBR(texto) || texto;
  }
  if (campo === "local") {
    return texto === "Outro" ? "Outro local" : texto;
  }
  return texto;
}
function calcularAlteracoesItemServidor(antes, depois) {
  const alteracoes = [];
  const camposTexto = [
    { campo: "nome", rotulo: "Nome do objeto" },
    { campo: "descricao", rotulo: "Descri\xE7\xE3o e caracter\xEDsticas" },
    { campo: "local", rotulo: "Local" },
    { campo: "localOutro", rotulo: "Outro local (especifica\xE7\xE3o)" },
    { campo: "sala", rotulo: "Sala" },
    { campo: "turno", rotulo: "Turno" },
    { campo: "dataAchado", rotulo: "Data do achado" },
    { campo: "encontradoPor", rotulo: "Encontrado por" },
    { campo: "encontradoPorTipo", rotulo: "V\xEDnculo de quem encontrou" },
    { campo: "encontradoPorMatricula", rotulo: "Matr\xEDcula de quem encontrou" }
  ];
  for (const { campo, rotulo } of camposTexto) {
    const valAntes = String(antes[campo] ?? "").trim();
    const valDepois = String(depois[campo] ?? "").trim();
    if (valAntes !== valDepois) {
      alteracoes.push({
        campo,
        rotulo,
        valorAnterior: formatarValorCampoParaAuditoria(campo, valAntes),
        valorNovo: formatarValorCampoParaAuditoria(campo, valDepois)
      });
    }
  }
  const fotoAntes = String(antes.fotoUrl ?? "").trim();
  const fotoDepois = String(depois.fotoUrl ?? "").trim();
  if (fotoAntes !== fotoDepois) {
    alteracoes.push({
      campo: "fotoUrl",
      rotulo: "Fotografia do objeto",
      valorAnterior: fotoAntes ? "Fotografia anexada" : "Sem fotografia",
      valorNovo: fotoDepois ? fotoAntes ? "Nova fotografia anexada" : "Fotografia adicionada" : "Fotografia removida"
    });
  }
  return alteracoes;
}
function projetarAlteracoesHistoricoParaPerfil(alteracoes, perfil) {
  if (!Array.isArray(alteracoes) || alteracoes.length === 0) {
    return void 0;
  }
  if (perfil === "superadmin" || perfil === "admin") {
    return alteracoes;
  }
  return alteracoes.map((alt) => {
    if (alt.campo !== "encontradoPorMatricula") {
      return alt;
    }
    const mascarar = (v) => v && v !== "N\xE3o informado" ? mascararMatricula(v) : v;
    return {
      ...alt,
      valorAnterior: mascarar(alt.valorAnterior),
      valorNovo: mascarar(alt.valorNovo)
    };
  });
}

// server/store.ts
var { Pool: PgPool } = pg;
var ErroBancoSigap = class extends Error {
  constructor(mensagem, status = 503) {
    super(mensagem);
    this.name = "ErroBancoSigap";
    this.status = status;
  }
};
var PG_ADVISORY_LOCK_KEY = 74829103;
var globalPg = globalThis;
function obterPgPoolSeConfigurado(usarArquivoExplicito = false) {
  if (usarArquivoExplicito) return null;
  const databaseUrl = (process.env.DATABASE_URL || "").trim();
  if (!databaseUrl) return null;
  try {
    new URL(databaseUrl);
  } catch {
    return null;
  }
  if (globalPg.__sigapPgPool && globalPg.__sigapPgDatabaseUrl === databaseUrl) {
    return globalPg.__sigapPgPool;
  }
  const ehLocalDb = databaseUrl.includes("localhost") || databaseUrl.includes("127.0.0.1") || databaseUrl.includes("sslmode=disable");
  const pool = new PgPool({
    connectionString: databaseUrl,
    max: 5,
    idleTimeoutMillis: 1e4,
    connectionTimeoutMillis: 5e3,
    ...ehLocalDb ? {} : { ssl: { rejectUnauthorized: false } }
  });
  pool.on("error", (err) => {
    console.error("[SIGAP] Erro inesperado no pool PostgreSQL:", err.message);
  });
  globalPg.__sigapPgPool = pool;
  globalPg.__sigapPgDatabaseUrl = databaseUrl;
  globalPg.__sigapPgInitPromise = void 0;
  return pool;
}
function criarItensIniciais() {
  return [
    {
      id: "seed-sig-0001",
      codigo: "SIG-0001",
      nome: "Casaco cinza do IFRN",
      descricao: "Casaco de moletom cinza com bras\xE3o do IFRN no peito.",
      local: "Sala de aula",
      sala: "D3",
      turno: "Noturno",
      dataAchado: "2026-12-02",
      status: "devolvido",
      campus: CAMPUS_ID,
      encontradoPor: "Carlos Lima",
      encontradoPorTipo: "Aluno",
      encontradoPorMatricula: "20241045120",
      registradoPor: "Secretaria Acad\xEAmica",
      criadoEm: "2026-12-02T21:15:00.000Z",
      donoNome: "Maria Souza",
      donoTipo: "Aluno",
      donoMatricula: "20241012345",
      devolvidoEm: "2026-12-03T14:20:00.000Z",
      devolvidoPor: "Secretaria Acad\xEAmica"
    },
    {
      id: "seed-sig-0002",
      codigo: "SIG-0002",
      nome: "Calculadora cient\xEDfica Casio fx-82",
      descricao: "Modelo preto sem capa protetora, deixada sobre a mesa de estudos.",
      local: "Biblioteca",
      sala: "",
      turno: "Vespertino",
      dataAchado: "2026-12-03",
      status: "aguardando",
      campus: CAMPUS_ID,
      encontradoPor: "Ana Beatriz",
      encontradoPorTipo: "Servidor",
      registradoPor: "Secretaria Acad\xEAmica",
      criadoEm: "2026-12-03T16:40:00.000Z"
    },
    {
      id: "seed-sig-0003",
      codigo: "SIG-0003",
      nome: "Garrafa t\xE9rmica azul com adesivo de coqueiro",
      descricao: "Garrafa met\xE1lica azul de 500 ml com tampa preta.",
      local: "P\xE1tio",
      sala: "",
      turno: "Matutino",
      dataAchado: "2026-12-04",
      status: "aguardando",
      campus: CAMPUS_ID,
      encontradoPor: "Lucas Ferreira",
      encontradoPorTipo: "Aluno",
      encontradoPorMatricula: "20251038410",
      registradoPor: "Secretaria Acad\xEAmica",
      criadoEm: "2026-12-04T09:10:00.000Z"
    }
  ];
}
function criarEstadoVazio() {
  return {
    usuarios: [],
    itens: [],
    alegacoes: [],
    contadorItens: 0,
    resetTokens: [],
    sessoes: [],
    auditLogs: [],
    lgpdRequests: [],
    contadorLgpd: 0
  };
}
function clonarEstado(estado) {
  return JSON.parse(JSON.stringify(estado));
}
function podarRetencaoEstado(estado) {
  const agora = Date.now();
  estado.sessoes = estado.sessoes.filter((s) => !s.revogada && s.expiraEm > agora);
  estado.resetTokens = estado.resetTokens.filter((t) => !t.usado && t.expiraEm > agora);
  if (estado.auditLogs.length > 2e3) {
    let eventosOperacionaisMantidos = 0;
    estado.auditLogs = estado.auditLogs.filter((ev) => {
      if (ev.alvoTipo === "item") return true;
      if (eventosOperacionaisMantidos < 2e3) {
        eventosOperacionaisMantidos += 1;
        return true;
      }
      return false;
    });
  }
  if (!Array.isArray(estado.alegacoes)) {
    estado.alegacoes = [];
  }
  if (estado.alegacoes.length > 1e3) {
    estado.alegacoes = estado.alegacoes.slice(0, 1e3);
  }
  if (!Array.isArray(estado.lgpdRequests)) {
    estado.lgpdRequests = [];
  }
  if (estado.lgpdRequests.length > 500) {
    estado.lgpdRequests = estado.lgpdRequests.slice(0, 500);
  }
}
function mapearAuditLogRowPg(r) {
  let alteracoes;
  if (typeof r.alteracoes_json === "string" && r.alteracoes_json.trim()) {
    try {
      const parsed = JSON.parse(r.alteracoes_json);
      if (Array.isArray(parsed)) {
        alteracoes = parsed;
      }
    } catch {
    }
  }
  return {
    id: String(r.id),
    criadoEm: String(r.criado_em),
    acao: String(r.acao),
    atorUid: String(r.ator_uid),
    atorEmail: String(r.ator_email),
    atorPerfil: String(r.ator_perfil),
    alvoTipo: String(r.alvo_tipo),
    alvoId: String(r.alvo_id),
    detalhes: String(r.detalhes),
    ...alteracoes ? { alteracoes } : {}
  };
}
var StoreSigap = class {
  constructor(opcoes) {
    this.arquivoCarregado = false;
    this.fila = Promise.resolve();
    const opts = typeof opcoes === "string" ? { storePath: opcoes } : opcoes || {};
    this.usarArquivoExplicito = Boolean(opts.storePath);
    this.serverless = Boolean(opts.serverless || process.env.VERCEL);
    this.arquivo = opts.storePath || path.resolve(process.cwd(), ".sigap-data", "sigap-store.json");
    this.estado = criarEstadoVazio();
  }
  obterPool() {
    return obterPgPoolSeConfigurado(this.usarArquivoExplicito);
  }
  garantirArquivoLocalCarregado() {
    if (this.serverless || this.arquivoCarregado) return;
    this.estado = this.carregarOuInicializarArquivo();
    this.arquivoCarregado = true;
  }
  usaPostgres() {
    return Boolean(this.obterPool());
  }
  async inicializar() {
    const pool = this.obterPool();
    if (!pool) {
      if (this.serverless) {
        return;
      }
      this.garantirArquivoLocalCarregado();
      return;
    }
    if (!globalPg.__sigapPgInitPromise) {
      globalPg.__sigapPgInitPromise = this.garantirSchemaESeedPg(pool).catch((err) => {
        globalPg.__sigapPgInitPromise = void 0;
        throw err;
      });
    }
    await globalPg.__sigapPgInitPromise;
    this.estado = await this.carregarEstadoPg(pool);
  }
  async garantirSchemaESeedPg(pool) {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("SELECT pg_advisory_xact_lock($1)", [PG_ADVISORY_LOCK_KEY]);
      await client.query(`
        CREATE TABLE IF NOT EXISTS sigap_usuarios (
          uid TEXT PRIMARY KEY,
          id TEXT NOT NULL,
          nome TEXT NOT NULL,
          funcao TEXT,
          email TEXT NOT NULL DEFAULT '',
          matricula TEXT,
          cpf TEXT,
          identificador_login TEXT,
          perfil TEXT NOT NULL,
          ativo BOOLEAN NOT NULL DEFAULT TRUE,
          arquivado BOOLEAN NOT NULL DEFAULT FALSE,
          pendente_aprovacao BOOLEAN NOT NULL DEFAULT FALSE,
          acesso_valido_ate TEXT,
          criado_por TEXT NOT NULL,
          criado_em TEXT NOT NULL,
          atualizado_em TEXT NOT NULL,
          arquivado_em TEXT,
          arquivado_por TEXT,
          senha_hash TEXT NOT NULL,
          termos_aceitos_em TEXT,
          versao_termos_aceitos TEXT
        );

        ALTER TABLE sigap_usuarios ADD COLUMN IF NOT EXISTS funcao TEXT;

        CREATE TABLE IF NOT EXISTS sigap_itens (
          id TEXT PRIMARY KEY,
          codigo TEXT UNIQUE NOT NULL,
          nome TEXT NOT NULL,
          descricao TEXT NOT NULL DEFAULT '',
          local TEXT NOT NULL,
          local_outro TEXT,
          sala TEXT NOT NULL DEFAULT '',
          turno TEXT NOT NULL,
          data_achado TEXT NOT NULL,
          status TEXT NOT NULL,
          foto_url TEXT,
          campus TEXT NOT NULL,
          encontrado_por TEXT,
          encontrado_por_tipo TEXT,
          encontrado_por_matricula TEXT,
          registrado_por TEXT NOT NULL,
          registrado_por_uid TEXT,
          criado_em TEXT NOT NULL,
          dono_nome TEXT,
          dono_tipo TEXT,
          dono_matricula TEXT,
          dono_cpf TEXT,
          dono_contato TEXT,
          devolvido_em TEXT,
          devolvido_por TEXT,
          devolvido_por_uid TEXT,
          baixado_em TEXT,
          baixado_por TEXT
        );

        ALTER TABLE sigap_itens ADD COLUMN IF NOT EXISTS baixado_em TEXT;
        ALTER TABLE sigap_itens ADD COLUMN IF NOT EXISTS baixado_por TEXT;
        ALTER TABLE sigap_itens ADD COLUMN IF NOT EXISTS atualizado_em TEXT;
        ALTER TABLE sigap_itens ADD COLUMN IF NOT EXISTS atualizado_por TEXT;
        ALTER TABLE sigap_itens ADD COLUMN IF NOT EXISTS atualizado_por_uid TEXT;

        CREATE TABLE IF NOT EXISTS sigap_sessoes (
          token_hash TEXT PRIMARY KEY,
          uid TEXT NOT NULL,
          criado_em BIGINT NOT NULL,
          expira_em BIGINT NOT NULL,
          revogada BOOLEAN NOT NULL DEFAULT FALSE
        );

        CREATE TABLE IF NOT EXISTS sigap_reset_tokens (
          token_hash TEXT PRIMARY KEY,
          uid TEXT NOT NULL,
          email TEXT NOT NULL,
          tipo TEXT NOT NULL,
          expira_em BIGINT NOT NULL,
          usado BOOLEAN NOT NULL DEFAULT FALSE
        );

        CREATE TABLE IF NOT EXISTS sigap_audit_logs (
          id TEXT PRIMARY KEY,
          criado_em TEXT NOT NULL,
          acao TEXT NOT NULL,
          ator_uid TEXT NOT NULL,
          ator_email TEXT NOT NULL,
          ator_perfil TEXT NOT NULL,
          alvo_tipo TEXT NOT NULL,
          alvo_id TEXT NOT NULL,
          detalhes TEXT NOT NULL,
          alteracoes_json TEXT
        );

        ALTER TABLE sigap_audit_logs ADD COLUMN IF NOT EXISTS alteracoes_json TEXT;

        CREATE TABLE IF NOT EXISTS sigap_lgpd_requests (
          id TEXT PRIMARY KEY,
          protocolo TEXT UNIQUE NOT NULL,
          nome TEXT NOT NULL,
          email_contato TEXT NOT NULL,
          identificador_opcional TEXT,
          tipo_direito TEXT NOT NULL,
          detalhes TEXT NOT NULL,
          status TEXT NOT NULL,
          observacao_resposta TEXT,
          respondido_por TEXT,
          criado_em TEXT NOT NULL,
          atualizado_em TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS sigap_alegacoes (
          id TEXT PRIMARY KEY,
          item_id TEXT NOT NULL,
          codigo_item TEXT NOT NULL,
          nome_item TEXT NOT NULL,
          tipo_vinculo TEXT,
          nome TEXT NOT NULL,
          matricula TEXT,
          cpf TEXT,
          contato TEXT,
          chave_solicitante TEXT,
          prova TEXT NOT NULL,
          criado_em TEXT NOT NULL,
          situacao TEXT NOT NULL,
          analisada_por TEXT,
          analisada_em TEXT,
          motivo_recusa TEXT
        );

        ALTER TABLE sigap_alegacoes ADD COLUMN IF NOT EXISTS tipo_vinculo TEXT;
        ALTER TABLE sigap_alegacoes ADD COLUMN IF NOT EXISTS cpf TEXT;
        ALTER TABLE sigap_alegacoes ADD COLUMN IF NOT EXISTS contato TEXT;
        ALTER TABLE sigap_alegacoes ADD COLUMN IF NOT EXISTS chave_solicitante TEXT;
        ALTER TABLE sigap_alegacoes ALTER COLUMN matricula DROP NOT NULL;

        CREATE TABLE IF NOT EXISTS sigap_contadores (
          chave TEXT PRIMARY KEY,
          valor BIGINT NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS sigap_rate_limits (
          chave TEXT PRIMARY KEY,
          timestamps JSONB NOT NULL DEFAULT '[]'::jsonb,
          atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_sigap_sessoes_uid ON sigap_sessoes(uid);
        CREATE INDEX IF NOT EXISTS idx_sigap_itens_criado_em ON sigap_itens(criado_em DESC);
        CREATE INDEX IF NOT EXISTS idx_sigap_audit_criado_em ON sigap_audit_logs(criado_em DESC);
        CREATE INDEX IF NOT EXISTS idx_sigap_audit_alvo ON sigap_audit_logs(alvo_tipo, alvo_id, criado_em DESC);
        CREATE INDEX IF NOT EXISTS idx_sigap_alegacoes_criado_em ON sigap_alegacoes(criado_em DESC);
        CREATE INDEX IF NOT EXISTS idx_sigap_alegacoes_item_id ON sigap_alegacoes(item_id);
      `);
      const seedCheck = await client.query(
        "SELECT valor FROM sigap_contadores WHERE chave = $1",
        ["itens_seeded"]
      );
      if (seedCheck.rowCount === 0) {
        const countItens = await client.query(
          "SELECT COUNT(*)::text AS total FROM sigap_itens"
        );
        if (Number.parseInt(countItens.rows[0]?.total || "0", 10) === 0) {
          for (const item of criarItensIniciais()) {
            await this.upsertItemPg(client, item);
          }
          await client.query(
            `INSERT INTO sigap_contadores (chave, valor)
             VALUES ($1, $2)
             ON CONFLICT (chave) DO NOTHING`,
            ["itens", 3]
          );
        }
        await client.query(
          `INSERT INTO sigap_contadores (chave, valor)
           VALUES ($1, 1)
           ON CONFLICT (chave) DO NOTHING`,
          ["itens_seeded"]
        );
      }
      await client.query(
        `INSERT INTO sigap_contadores (chave, valor) VALUES ('itens', 0) ON CONFLICT (chave) DO NOTHING`
      );
      await client.query(
        `INSERT INTO sigap_contadores (chave, valor) VALUES ('lgpd', 0) ON CONFLICT (chave) DO NOTHING`
      );
      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK").catch(() => void 0);
      throw err;
    } finally {
      client.release();
    }
  }
  async carregarEstadoPg(executor) {
    const [
      usuariosRes,
      itensRes,
      alegacoesRes,
      sessoesRes,
      resetsRes,
      auditRes,
      lgpdRes,
      contadoresRes
    ] = await Promise.all([
      executor.query(
        "SELECT * FROM sigap_usuarios ORDER BY criado_em ASC"
      ),
      executor.query(
        "SELECT * FROM sigap_itens ORDER BY criado_em DESC"
      ),
      executor.query(
        "SELECT * FROM sigap_alegacoes ORDER BY criado_em DESC LIMIT 1000"
      ),
      executor.query("SELECT * FROM sigap_sessoes"),
      executor.query("SELECT * FROM sigap_reset_tokens"),
      executor.query(
        "SELECT * FROM sigap_audit_logs ORDER BY criado_em DESC LIMIT 2000"
      ),
      executor.query(
        "SELECT * FROM sigap_lgpd_requests ORDER BY criado_em DESC LIMIT 500"
      ),
      executor.query(
        "SELECT chave, valor FROM sigap_contadores"
      )
    ]);
    const usuarios = usuariosRes.rows.map((r) => ({
      uid: String(r.uid),
      id: String(r.id),
      nome: String(r.nome),
      ...r.funcao != null && String(r.funcao).trim() ? { funcao: String(r.funcao).trim() } : {},
      email: String(r.email || ""),
      ...r.matricula != null ? { matricula: String(r.matricula) } : {},
      ...r.cpf != null ? { cpf: String(r.cpf) } : {},
      ...r.identificador_login != null ? { identificadorLogin: String(r.identificador_login) } : {},
      perfil: r.perfil,
      ativo: Boolean(r.ativo),
      arquivado: Boolean(r.arquivado),
      pendenteAprovacao: Boolean(r.pendente_aprovacao),
      acessoValidoAte: r.acesso_valido_ate != null ? String(r.acesso_valido_ate) : null,
      criadoPor: String(r.criado_por),
      criadoEm: String(r.criado_em),
      atualizadoEm: String(r.atualizado_em),
      ...r.arquivado_em != null ? { arquivadoEm: String(r.arquivado_em) } : {},
      ...r.arquivado_por != null ? { arquivadoPor: String(r.arquivado_por) } : {},
      senhaHash: String(r.senha_hash),
      ...r.termos_aceitos_em != null ? { termosAceitosEm: String(r.termos_aceitos_em) } : {},
      ...r.versao_termos_aceitos != null ? { versaoTermosAceitos: String(r.versao_termos_aceitos) } : {}
    }));
    const itens = itensRes.rows.map((r) => ({
      id: String(r.id),
      codigo: String(r.codigo),
      nome: String(r.nome),
      descricao: String(r.descricao || ""),
      local: r.local,
      ...r.local_outro != null ? { localOutro: String(r.local_outro) } : {},
      sala: String(r.sala || ""),
      turno: r.turno,
      dataAchado: String(r.data_achado),
      status: r.status,
      ...r.foto_url != null ? { fotoUrl: String(r.foto_url) } : {},
      campus: String(r.campus),
      ...r.encontrado_por != null ? { encontradoPor: String(r.encontrado_por) } : {},
      ...r.encontrado_por_tipo != null ? { encontradoPorTipo: r.encontrado_por_tipo } : {},
      ...r.encontrado_por_matricula != null ? { encontradoPorMatricula: String(r.encontrado_por_matricula) } : {},
      registradoPor: String(r.registrado_por),
      ...r.registrado_por_uid != null ? { registradoPorUid: String(r.registrado_por_uid) } : {},
      criadoEm: String(r.criado_em),
      ...r.atualizado_em != null ? { atualizadoEm: String(r.atualizado_em) } : {},
      ...r.atualizado_por != null ? { atualizadoPor: String(r.atualizado_por) } : {},
      ...r.atualizado_por_uid != null ? { atualizadoPorUid: String(r.atualizado_por_uid) } : {},
      ...r.dono_nome != null ? { donoNome: String(r.dono_nome) } : {},
      ...r.dono_tipo != null ? { donoTipo: r.dono_tipo } : {},
      ...r.dono_matricula != null ? { donoMatricula: String(r.dono_matricula) } : {},
      ...r.dono_cpf != null ? { donoCpf: String(r.dono_cpf) } : {},
      ...r.dono_contato != null ? { donoContato: String(r.dono_contato) } : {},
      ...r.devolvido_em != null ? { devolvidoEm: String(r.devolvido_em) } : {},
      ...r.devolvido_por != null ? { devolvidoPor: String(r.devolvido_por) } : {},
      ...r.devolvido_por_uid != null ? { devolvidoPorUid: String(r.devolvido_por_uid) } : {},
      ...r.baixado_em != null ? { baixadoEm: String(r.baixado_em) } : {},
      ...r.baixado_por != null ? { baixadoPor: String(r.baixado_por) } : {}
    }));
    const sessoes = sessoesRes.rows.map((r) => ({
      tokenHash: String(r.token_hash),
      uid: String(r.uid),
      criadoEm: Number(r.criado_em),
      expiraEm: Number(r.expira_em),
      revogada: Boolean(r.revogada)
    }));
    const resetTokens = resetsRes.rows.map((r) => ({
      tokenHash: String(r.token_hash),
      uid: String(r.uid),
      email: String(r.email),
      tipo: r.tipo,
      expiraEm: Number(r.expira_em),
      usado: Boolean(r.usado)
    }));
    const auditLogs = auditRes.rows.map(
      mapearAuditLogRowPg
    );
    const lgpdRequests = lgpdRes.rows.map((r) => ({
      id: String(r.id),
      protocolo: String(r.protocolo),
      nome: String(r.nome),
      emailContato: String(r.email_contato),
      ...r.identificador_opcional != null ? { identificadorOpcional: String(r.identificador_opcional) } : {},
      tipoDireito: r.tipo_direito,
      detalhes: String(r.detalhes),
      status: r.status,
      ...r.observacao_resposta != null ? { observacaoResposta: String(r.observacao_resposta) } : {},
      ...r.respondido_por != null ? { respondidoPor: String(r.respondido_por) } : {},
      criadoEm: String(r.criado_em),
      atualizadoEm: String(r.atualizado_em)
    }));
    let contadorItens = 0;
    let contadorLgpd = 0;
    for (const row of contadoresRes.rows) {
      if (row.chave === "itens") {
        contadorItens = Number.parseInt(String(row.valor), 10) || 0;
      } else if (row.chave === "lgpd") {
        contadorLgpd = Number.parseInt(String(row.valor), 10) || 0;
      }
    }
    const alegacoes = alegacoesRes.rows.map((r) => ({
      id: String(r.id),
      itemId: String(r.item_id),
      codigoItem: String(r.codigo_item),
      nomeItem: String(r.nome_item),
      ...r.tipo_vinculo != null ? { tipo: r.tipo_vinculo } : {},
      nome: String(r.nome),
      ...r.matricula != null && String(r.matricula) !== "" ? { matricula: String(r.matricula) } : {},
      ...r.cpf != null ? { cpf: String(r.cpf) } : {},
      ...r.contato != null ? { contato: String(r.contato) } : {},
      ...r.chave_solicitante != null ? { chaveSolicitante: String(r.chave_solicitante) } : {},
      prova: String(r.prova),
      criadoEm: String(r.criado_em),
      situacao: r.situacao || "pendente",
      ...r.analisada_por != null ? { analisadaPor: String(r.analisada_por) } : {},
      ...r.analisada_em != null ? { analisadaEm: String(r.analisada_em) } : {},
      ...r.motivo_recusa != null ? { motivoRecusa: String(r.motivo_recusa) } : {}
    }));
    return {
      usuarios,
      itens,
      alegacoes,
      contadorItens,
      resetTokens,
      sessoes,
      auditLogs,
      lgpdRequests,
      contadorLgpd
    };
  }
  async upsertUsuarioPg(client, u) {
    await client.query(
      `INSERT INTO sigap_usuarios (
        uid, id, nome, funcao, email, matricula, cpf, identificador_login, perfil,
        ativo, arquivado, pendente_aprovacao, acesso_valido_ate, criado_por,
        criado_em, atualizado_em, arquivado_em, arquivado_por, senha_hash,
        termos_aceitos_em, versao_termos_aceitos
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9,
        $10, $11, $12, $13, $14,
        $15, $16, $17, $18, $19,
        $20, $21
      )
      ON CONFLICT (uid) DO UPDATE SET
        id = EXCLUDED.id,
        nome = EXCLUDED.nome,
        funcao = EXCLUDED.funcao,
        email = EXCLUDED.email,
        matricula = EXCLUDED.matricula,
        cpf = EXCLUDED.cpf,
        identificador_login = EXCLUDED.identificador_login,
        perfil = EXCLUDED.perfil,
        ativo = EXCLUDED.ativo,
        arquivado = EXCLUDED.arquivado,
        pendente_aprovacao = EXCLUDED.pendente_aprovacao,
        acesso_valido_ate = EXCLUDED.acesso_valido_ate,
        criado_por = EXCLUDED.criado_por,
        criado_em = EXCLUDED.criado_em,
        atualizado_em = EXCLUDED.atualizado_em,
        arquivado_em = EXCLUDED.arquivado_em,
        arquivado_por = EXCLUDED.arquivado_por,
        senha_hash = EXCLUDED.senha_hash,
        termos_aceitos_em = EXCLUDED.termos_aceitos_em,
        versao_termos_aceitos = EXCLUDED.versao_termos_aceitos`,
      [
        u.uid,
        u.id,
        u.nome,
        u.funcao ?? null,
        u.email || "",
        u.matricula ?? null,
        u.cpf ?? null,
        u.identificadorLogin ?? null,
        u.perfil,
        u.ativo,
        u.arquivado,
        u.pendenteAprovacao,
        u.acessoValidoAte ?? null,
        u.criadoPor,
        u.criadoEm,
        u.atualizadoEm,
        u.arquivadoEm ?? null,
        u.arquivadoPor ?? null,
        u.senhaHash,
        u.termosAceitosEm ?? null,
        u.versaoTermosAceitos ?? null
      ]
    );
  }
  async upsertItemPg(client, i) {
    await client.query(
      `INSERT INTO sigap_itens (
        id, codigo, nome, descricao, local, local_outro, sala, turno,
        data_achado, status, foto_url, campus, encontrado_por,
        encontrado_por_tipo, encontrado_por_matricula, registrado_por,
        registrado_por_uid, criado_em, atualizado_em, atualizado_por, atualizado_por_uid,
        dono_nome, dono_tipo, dono_matricula,
        dono_cpf, dono_contato, devolvido_em, devolvido_por, devolvido_por_uid,
        baixado_em, baixado_por
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8,
        $9, $10, $11, $12, $13,
        $14, $15, $16,
        $17, $18, $19, $20, $21,
        $22, $23, $24,
        $25, $26, $27, $28, $29,
        $30, $31
      )
      ON CONFLICT (id) DO UPDATE SET
        codigo = EXCLUDED.codigo,
        nome = EXCLUDED.nome,
        descricao = EXCLUDED.descricao,
        local = EXCLUDED.local,
        local_outro = EXCLUDED.local_outro,
        sala = EXCLUDED.sala,
        turno = EXCLUDED.turno,
        data_achado = EXCLUDED.data_achado,
        status = EXCLUDED.status,
        foto_url = EXCLUDED.foto_url,
        campus = EXCLUDED.campus,
        encontrado_por = EXCLUDED.encontrado_por,
        encontrado_por_tipo = EXCLUDED.encontrado_por_tipo,
        encontrado_por_matricula = EXCLUDED.encontrado_por_matricula,
        registrado_por = EXCLUDED.registrado_por,
        registrado_por_uid = EXCLUDED.registrado_por_uid,
        criado_em = EXCLUDED.criado_em,
        atualizado_em = EXCLUDED.atualizado_em,
        atualizado_por = EXCLUDED.atualizado_por,
        atualizado_por_uid = EXCLUDED.atualizado_por_uid,
        dono_nome = EXCLUDED.dono_nome,
        dono_tipo = EXCLUDED.dono_tipo,
        dono_matricula = EXCLUDED.dono_matricula,
        dono_cpf = EXCLUDED.dono_cpf,
        dono_contato = EXCLUDED.dono_contato,
        devolvido_em = EXCLUDED.devolvido_em,
        devolvido_por = EXCLUDED.devolvido_por,
        devolvido_por_uid = EXCLUDED.devolvido_por_uid,
        baixado_em = EXCLUDED.baixado_em,
        baixado_por = EXCLUDED.baixado_por`,
      [
        i.id,
        i.codigo,
        i.nome,
        i.descricao || "",
        i.local,
        i.localOutro ?? null,
        i.sala || "",
        i.turno,
        i.dataAchado,
        i.status,
        i.fotoUrl ?? null,
        i.campus,
        i.encontradoPor ?? null,
        i.encontradoPorTipo ?? null,
        i.encontradoPorMatricula ?? null,
        i.registradoPor,
        i.registradoPorUid ?? null,
        i.criadoEm,
        i.atualizadoEm ?? null,
        i.atualizadoPor ?? null,
        i.atualizadoPorUid ?? null,
        i.donoNome ?? null,
        i.donoTipo ?? null,
        i.donoMatricula ?? null,
        i.donoCpf ?? null,
        i.donoContato ?? null,
        i.devolvidoEm ?? null,
        i.devolvidoPor ?? null,
        i.devolvidoPorUid ?? null,
        i.baixadoEm ?? null,
        i.baixadoPor ?? null
      ]
    );
  }
  async sincronizarDiffPg(client, antes, depois) {
    const antesUsrMap = new Map(antes.usuarios.map((u) => [u.uid, JSON.stringify(u)]));
    const depoisUsrSet = new Set(depois.usuarios.map((u) => u.uid));
    for (const u of antes.usuarios) {
      if (!depoisUsrSet.has(u.uid)) {
        await client.query("DELETE FROM sigap_usuarios WHERE uid = $1", [u.uid]);
      }
    }
    for (const u of depois.usuarios) {
      if (antesUsrMap.get(u.uid) !== JSON.stringify(u)) {
        await this.upsertUsuarioPg(client, u);
      }
    }
    const antesItemMap = new Map(antes.itens.map((i) => [i.id, JSON.stringify(i)]));
    const depoisItemSet = new Set(depois.itens.map((i) => i.id));
    for (const i of antes.itens) {
      if (!depoisItemSet.has(i.id)) {
        await client.query("DELETE FROM sigap_itens WHERE id = $1", [i.id]);
      }
    }
    for (const i of depois.itens) {
      if (antesItemMap.get(i.id) !== JSON.stringify(i)) {
        await this.upsertItemPg(client, i);
      }
    }
    const antesSesMap = new Map(antes.sessoes.map((s) => [s.tokenHash, JSON.stringify(s)]));
    const depoisSesSet = new Set(depois.sessoes.map((s) => s.tokenHash));
    for (const s of antes.sessoes) {
      if (!depoisSesSet.has(s.tokenHash)) {
        await client.query("DELETE FROM sigap_sessoes WHERE token_hash = $1", [
          s.tokenHash
        ]);
      }
    }
    for (const s of depois.sessoes) {
      if (antesSesMap.get(s.tokenHash) !== JSON.stringify(s)) {
        await client.query(
          `INSERT INTO sigap_sessoes (token_hash, uid, criado_em, expira_em, revogada)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (token_hash) DO UPDATE SET
             uid = EXCLUDED.uid,
             criado_em = EXCLUDED.criado_em,
             expira_em = EXCLUDED.expira_em,
             revogada = EXCLUDED.revogada`,
          [s.tokenHash, s.uid, s.criadoEm, s.expiraEm, s.revogada]
        );
      }
    }
    const antesRstMap = new Map(
      antes.resetTokens.map((r) => [r.tokenHash, JSON.stringify(r)])
    );
    const depoisRstSet = new Set(depois.resetTokens.map((r) => r.tokenHash));
    for (const r of antes.resetTokens) {
      if (!depoisRstSet.has(r.tokenHash)) {
        await client.query("DELETE FROM sigap_reset_tokens WHERE token_hash = $1", [
          r.tokenHash
        ]);
      }
    }
    for (const r of depois.resetTokens) {
      if (antesRstMap.get(r.tokenHash) !== JSON.stringify(r)) {
        await client.query(
          `INSERT INTO sigap_reset_tokens (token_hash, uid, email, tipo, expira_em, usado)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (token_hash) DO UPDATE SET
             uid = EXCLUDED.uid,
             email = EXCLUDED.email,
             tipo = EXCLUDED.tipo,
             expira_em = EXCLUDED.expira_em,
             usado = EXCLUDED.usado`,
          [r.tokenHash, r.uid, r.email, r.tipo, r.expiraEm, r.usado]
        );
      }
    }
    const antesAudMap = new Map(antes.auditLogs.map((a) => [a.id, JSON.stringify(a)]));
    for (const a of depois.auditLogs) {
      if (antesAudMap.get(a.id) !== JSON.stringify(a)) {
        await client.query(
          `INSERT INTO sigap_audit_logs (
            id, criado_em, acao, ator_uid, ator_email, ator_perfil,
            alvo_tipo, alvo_id, detalhes, alteracoes_json
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
          ON CONFLICT (id) DO NOTHING`,
          [
            a.id,
            a.criadoEm,
            a.acao,
            a.atorUid,
            a.atorEmail,
            a.atorPerfil,
            a.alvoTipo,
            a.alvoId,
            a.detalhes,
            a.alteracoes ? JSON.stringify(a.alteracoes) : null
          ]
        );
      }
    }
    const antesLgpdMap = new Map(
      antes.lgpdRequests.map((l) => [l.id, JSON.stringify(l)])
    );
    const depoisLgpdSet = new Set(depois.lgpdRequests.map((l) => l.id));
    for (const l of antes.lgpdRequests) {
      if (!depoisLgpdSet.has(l.id)) {
        await client.query("DELETE FROM sigap_lgpd_requests WHERE id = $1", [l.id]);
      }
    }
    for (const l of depois.lgpdRequests) {
      if (antesLgpdMap.get(l.id) !== JSON.stringify(l)) {
        await client.query(
          `INSERT INTO sigap_lgpd_requests (
            id, protocolo, nome, email_contato, identificador_opcional,
            tipo_direito, detalhes, status, observacao_resposta,
            respondido_por, criado_em, atualizado_em
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
          ON CONFLICT (id) DO UPDATE SET
            status = EXCLUDED.status,
            observacao_resposta = EXCLUDED.observacao_resposta,
            respondido_por = EXCLUDED.respondido_por,
            atualizado_em = EXCLUDED.atualizado_em`,
          [
            l.id,
            l.protocolo,
            l.nome,
            l.emailContato,
            l.identificadorOpcional ?? null,
            l.tipoDireito,
            l.detalhes,
            l.status,
            l.observacaoResposta ?? null,
            l.respondidoPor ?? null,
            l.criadoEm,
            l.atualizadoEm
          ]
        );
      }
    }
    const antesAlegMap = new Map(
      antes.alegacoes.map((a) => [a.id, JSON.stringify(a)])
    );
    const depoisAlegSet = new Set(depois.alegacoes.map((a) => a.id));
    for (const a of antes.alegacoes) {
      if (!depoisAlegSet.has(a.id)) {
        await client.query("DELETE FROM sigap_alegacoes WHERE id = $1", [a.id]);
      }
    }
    for (const a of depois.alegacoes) {
      if (antesAlegMap.get(a.id) !== JSON.stringify(a)) {
        await client.query(
          `INSERT INTO sigap_alegacoes (
            id, item_id, codigo_item, nome_item, tipo_vinculo, nome, matricula,
            cpf, contato, chave_solicitante, prova,
            criado_em, situacao, analisada_por, analisada_em, motivo_recusa
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
          ON CONFLICT (id) DO UPDATE SET
            situacao = EXCLUDED.situacao,
            analisada_por = EXCLUDED.analisada_por,
            analisada_em = EXCLUDED.analisada_em,
            motivo_recusa = EXCLUDED.motivo_recusa`,
          [
            a.id,
            a.itemId,
            a.codigoItem,
            a.nomeItem,
            a.tipo ?? null,
            a.nome,
            a.matricula ?? null,
            a.cpf ?? null,
            a.contato ?? null,
            a.chaveSolicitante ?? null,
            a.prova,
            a.criadoEm,
            a.situacao,
            a.analisadaPor ?? null,
            a.analisadaEm ?? null,
            a.motivoRecusa ?? null
          ]
        );
      }
    }
    if (antes.contadorItens !== depois.contadorItens) {
      await client.query(
        `INSERT INTO sigap_contadores (chave, valor)
         VALUES ('itens', $1)
         ON CONFLICT (chave) DO UPDATE SET valor = EXCLUDED.valor`,
        [depois.contadorItens]
      );
    }
    if (antes.contadorLgpd !== depois.contadorLgpd) {
      await client.query(
        `INSERT INTO sigap_contadores (chave, valor)
         VALUES ('lgpd', $1)
         ON CONFLICT (chave) DO UPDATE SET valor = EXCLUDED.valor`,
        [depois.contadorLgpd]
      );
    }
  }
  carregarOuInicializarArquivo() {
    const dir = path.dirname(this.arquivo);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true, mode: 448 });
    }
    if (fs.existsSync(this.arquivo)) {
      try {
        const bruto = fs.readFileSync(this.arquivo, "utf8");
        const parsed = JSON.parse(bruto);
        return {
          usuarios: Array.isArray(parsed.usuarios) ? parsed.usuarios : [],
          itens: Array.isArray(parsed.itens) ? parsed.itens : criarItensIniciais(),
          alegacoes: Array.isArray(parsed.alegacoes) ? parsed.alegacoes : [],
          contadorItens: typeof parsed.contadorItens === "number" ? parsed.contadorItens : 3,
          resetTokens: Array.isArray(parsed.resetTokens) ? parsed.resetTokens : [],
          sessoes: Array.isArray(parsed.sessoes) ? parsed.sessoes : [],
          auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
          lgpdRequests: Array.isArray(parsed.lgpdRequests) ? parsed.lgpdRequests : [],
          contadorLgpd: typeof parsed.contadorLgpd === "number" ? parsed.contadorLgpd : 0
        };
      } catch {
      }
    }
    const inicial = {
      usuarios: [],
      itens: criarItensIniciais(),
      alegacoes: [],
      contadorItens: 3,
      resetTokens: [],
      sessoes: [],
      auditLogs: [],
      lgpdRequests: [],
      contadorLgpd: 0
    };
    this.persistirSincrono(inicial);
    return inicial;
  }
  persistirSincrono(estado) {
    const dir = path.dirname(this.arquivo);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true, mode: 448 });
    }
    const tmp = `${this.arquivo}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(estado, null, 2), {
      encoding: "utf8",
      mode: 384
    });
    fs.renameSync(tmp, this.arquivo);
  }
  async executarExclusivo(fn) {
    const pool = this.obterPool();
    if (pool) {
      try {
        await this.inicializar();
      } catch {
        throw new ErroBancoSigap(
          "Banco de dados PostgreSQL temporariamente indispon\xEDvel.",
          503
        );
      }
      const tarefa2 = this.fila.then(async () => {
        const client = await pool.connect();
        try {
          await client.query("BEGIN");
          await client.query("SELECT pg_advisory_xact_lock($1)", [
            PG_ADVISORY_LOCK_KEY
          ]);
          const estadoAtual = await this.carregarEstadoPg(client);
          const antes = clonarEstado(estadoAtual);
          const resultado = await fn(estadoAtual);
          podarRetencaoEstado(estadoAtual);
          await this.sincronizarDiffPg(client, antes, estadoAtual);
          await client.query("COMMIT");
          this.estado = estadoAtual;
          return resultado;
        } catch (err) {
          await client.query("ROLLBACK").catch(() => void 0);
          throw err;
        } finally {
          client.release();
        }
      });
      this.fila = tarefa2.catch(() => void 0);
      return tarefa2;
    }
    if (this.serverless) {
      throw new ErroBancoSigap(
        "Banco de dados PostgreSQL (DATABASE_URL) n\xE3o configurado neste ambiente serverless.",
        503
      );
    }
    this.garantirArquivoLocalCarregado();
    const tarefa = this.fila.then(async () => {
      const resultado = await fn(this.estado);
      podarRetencaoEstado(this.estado);
      this.persistirSincrono(this.estado);
      return resultado;
    });
    this.fila = tarefa.catch(() => void 0);
    return tarefa;
  }
  obterSnapshot() {
    if (!this.serverless && !this.obterPool()) {
      this.garantirArquivoLocalCarregado();
    }
    return this.estado;
  }
  async obterSnapshotAsync() {
    const pool = this.obterPool();
    if (!pool) {
      if (this.serverless) {
        throw new ErroBancoSigap(
          "Banco de dados PostgreSQL (DATABASE_URL) n\xE3o configurado neste ambiente serverless.",
          503
        );
      }
      this.garantirArquivoLocalCarregado();
      return this.estado;
    }
    try {
      await this.inicializar();
      const carregado = await this.carregarEstadoPg(pool);
      this.estado = carregado;
      return carregado;
    } catch {
      throw new ErroBancoSigap(
        "Banco de dados PostgreSQL temporariamente indispon\xEDvel.",
        503
      );
    }
  }
  async obterHistoricoItemAsync(codigoItem) {
    const pool = this.obterPool();
    if (!pool) {
      const snapshot = await this.obterSnapshotAsync();
      return snapshot.auditLogs.filter(
        (ev) => ev.alvoTipo === "item" && ev.alvoId === codigoItem
      );
    }
    try {
      await this.inicializar();
      const res = await pool.query(
        `SELECT * FROM sigap_audit_logs
         WHERE alvo_tipo = 'item' AND alvo_id = $1
         ORDER BY criado_em DESC`,
        [codigoItem]
      );
      return res.rows.map(mapearAuditLogRowPg);
    } catch {
      throw new ErroBancoSigap(
        "Banco de dados PostgreSQL temporariamente indispon\xEDvel.",
        503
      );
    }
  }
  async verificarSaudeBanco() {
    const databaseUrlBruta = (process.env.DATABASE_URL || "").trim();
    const pool = this.obterPool();
    if (!pool) {
      if (databaseUrlBruta) {
        return { tipo: "postgres", status: "falhou", conectado: false };
      }
      if (this.serverless) {
        return {
          tipo: "nao-configurado",
          status: "nao_configurado",
          conectado: false
        };
      }
      return { tipo: "arquivo-local", status: "ok", conectado: true };
    }
    try {
      await this.inicializar();
      await pool.query("SELECT 1");
      return { tipo: "postgres", status: "ok", conectado: true };
    } catch {
      return { tipo: "postgres", status: "falhou", conectado: false };
    }
  }
  registrarAuditoria(estado, evento) {
    const registro = {
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      criadoEm: (/* @__PURE__ */ new Date()).toISOString(),
      ...evento
    };
    estado.auditLogs.unshift(registro);
  }
  async sincronizarSuperAdminDeEnv() {
    if (this.serverless && !this.obterPool()) {
      return;
    }
    const emailBruto = (process.env.SIGAP_SUPERADMIN_EMAIL || "").trim();
    const senhaEnv = process.env.SIGAP_SUPERADMIN_PASSWORD || "";
    if (!emailBruto && !senhaEnv) {
      return;
    }
    const emailCheck = validarEmail(emailBruto);
    if (!emailCheck.valido || senhaEnv.length < 8 || !/[A-Za-z]/.test(senhaEnv) || !/[0-9]/.test(senhaEnv)) {
      console.warn(
        "[SIGAP] Configura\xE7\xE3o SIGAP_SUPERADMIN_EMAIL / SIGAP_SUPERADMIN_PASSWORD inv\xE1lida (exige e-mail v\xE1lido e senha com m\xEDnimo 8 caracteres contendo letras e n\xFAmeros). Sincroniza\xE7\xE3o ignorada."
      );
      return;
    }
    const emailEnv = emailCheck.emailNormalizado;
    const nomeEnv = sanitizarTexto(process.env.SIGAP_SUPERADMIN_NAME || "", 80);
    const funcaoEnv = sanitizarTexto(process.env.SIGAP_SUPERADMIN_FUNCAO || "", 80);
    const nomePadrao = nomeEnv || "Erick Santana";
    const funcaoPadrao = funcaoEnv || "Desenvolvedor e Administrador Geral";
    await this.executarExclusivo(async (estado) => {
      const agora = (/* @__PURE__ */ new Date()).toISOString();
      const hash = await gerarHashSenhaServidor(senhaEnv);
      const existente = estado.usuarios.find(
        (u) => u.perfil === "superadmin" && !u.arquivado
      );
      const superUid = existente?.uid || `usr-${hashSha256Hex(emailEnv).slice(0, 16)}`;
      for (const u of estado.usuarios) {
        if (!u.arquivado && u.uid !== superUid && u.email === emailEnv) {
          u.arquivado = true;
          u.ativo = false;
          u.arquivadoEm = agora;
          u.arquivadoPor = "env";
          u.atualizadoEm = agora;
        }
      }
      if (existente) {
        existente.email = emailEnv;
        existente.id = emailEnv;
        existente.identificadorLogin = emailEnv;
        if (nomeEnv) {
          existente.nome = nomeEnv;
        } else if (!existente.nome || existente.nome === "Administrador Geral") {
          existente.nome = nomePadrao;
        }
        if (funcaoEnv) {
          existente.funcao = funcaoEnv;
        } else if (!existente.funcao) {
          existente.funcao = funcaoPadrao;
        }
        existente.ativo = true;
        existente.arquivado = false;
        existente.pendenteAprovacao = false;
        existente.senhaHash = hash;
        existente.atualizadoEm = agora;
      } else {
        estado.usuarios.push({
          id: emailEnv,
          uid: superUid,
          nome: nomePadrao,
          funcao: funcaoPadrao,
          email: emailEnv,
          identificadorLogin: emailEnv,
          perfil: "superadmin",
          ativo: true,
          arquivado: false,
          pendenteAprovacao: false,
          acessoValidoAte: null,
          criadoPor: "env",
          criadoEm: agora,
          atualizadoEm: agora,
          senhaHash: hash
        });
      }
      this.registrarAuditoria(estado, {
        acao: "SUPERADMIN_SINCRONIZADO_ENV",
        atorUid: "sistema",
        atorEmail: emailEnv,
        atorPerfil: "sistema",
        alvoTipo: "usuario",
        alvoId: emailEnv,
        detalhes: "Administrador geral sincronizado a partir de vari\xE1veis de ambiente."
      });
    });
  }
};

// server/rateLimit.ts
function obterConfigUpstash() {
  const url = (process.env.UPSTASH_REDIS_REST_URL || "").trim().replace(/\/+$/, "");
  const token = (process.env.UPSTASH_REDIS_REST_TOKEN || "").trim();
  if (!url || !token) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    return { url, token };
  } catch {
    return null;
  }
}
function obterModoRateLimit(desabilitarExterno = false) {
  if (desabilitarExterno) return "memoria";
  if (obterConfigUpstash()) return "upstash-redis";
  if (obterPgPoolSeConfigurado(false)) return "postgres";
  return "memoria";
}
async function verificarUpstashRedis(chave, janelaMs, maxTentativas, agora) {
  const cfg = obterConfigUpstash();
  if (!cfg) return null;
  const limiteInicio = agora - janelaMs;
  const redisKey = `sigap:rl:${hashSha256Hex(chave)}`;
  const membro = `${agora}:${Math.random().toString(36).slice(2, 10)}`;
  const script = `
    redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', ARGV[1])
    local count = redis.call('ZCARD', KEYS[1])
    if count >= tonumber(ARGV[2]) then
      local oldest = redis.call('ZRANGE', KEYS[1], 0, 0, 'WITHSCORES')
      local oldestTs = tonumber(oldest[2]) or tonumber(ARGV[3])
      return {1, oldestTs}
    end
    redis.call('ZADD', KEYS[1], ARGV[3], ARGV[4])
    redis.call('PEXPIRE', KEYS[1], ARGV[5])
    return {0, tonumber(ARGV[3])}
  `;
  try {
    const resp = await fetch(`${cfg.url}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify([
        "EVAL",
        script,
        1,
        redisKey,
        String(limiteInicio),
        String(maxTentativas),
        String(agora),
        membro,
        String(janelaMs)
      ]),
      signal: AbortSignal.timeout(2500)
    });
    if (!resp.ok) return null;
    const data = await resp.json();
    if (!Array.isArray(data.result)) return null;
    const bloqueado = Number(data.result[0]) === 1;
    const maisAntiga = Number(data.result[1]) || agora;
    const retrySegundos = Math.max(
      1,
      Math.ceil((maisAntiga + janelaMs - agora) / 1e3)
    );
    return { bloqueado, retrySegundos };
  } catch {
    return null;
  }
}
async function verificarPostgresRateLimit(chave, janelaMs, maxTentativas, agora) {
  const pool = obterPgPoolSeConfigurado(false);
  if (!pool) return null;
  const chaveHash = hashSha256Hex(chave);
  const limiteInicio = agora - janelaMs;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const atualRes = await client.query(
      "SELECT timestamps FROM sigap_rate_limits WHERE chave = $1 FOR UPDATE",
      [chaveHash]
    );
    let tentativas = [];
    if (atualRes.rowCount && Array.isArray(atualRes.rows[0]?.timestamps)) {
      tentativas = atualRes.rows[0].timestamps.map((n) => Number(n)).filter((n) => Number.isFinite(n) && n > limiteInicio);
    }
    if (tentativas.length >= maxTentativas) {
      const maisAntiga = tentativas[0] || agora;
      const retrySegundos = Math.max(
        1,
        Math.ceil((maisAntiga + janelaMs - agora) / 1e3)
      );
      await client.query(
        "UPDATE sigap_rate_limits SET timestamps = $2::jsonb, atualizado_em = NOW() WHERE chave = $1",
        [chaveHash, JSON.stringify(tentativas)]
      );
      await client.query("COMMIT");
      return { bloqueado: true, retrySegundos };
    }
    tentativas.push(agora);
    await client.query(
      `INSERT INTO sigap_rate_limits (chave, timestamps, atualizado_em)
       VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (chave) DO UPDATE SET
         timestamps = EXCLUDED.timestamps,
         atualizado_em = NOW()`,
      [chaveHash, JSON.stringify(tentativas)]
    );
    await client.query("COMMIT");
    return { bloqueado: false, retrySegundos: 0 };
  } catch {
    await client.query("ROLLBACK").catch(() => void 0);
    return null;
  } finally {
    client.release();
  }
}
function criarRateLimiter(opcoes) {
  const registros = /* @__PURE__ */ new Map();
  let ultimaLimpeza = Date.now();
  function verificarMemoria(chave, agora) {
    const limiteInicio = agora - opcoes.janelaMs;
    if (agora - ultimaLimpeza > opcoes.janelaMs) {
      for (const [k, v] of registros.entries()) {
        const recentes = v.tentativas.filter((ts) => ts > limiteInicio);
        if (recentes.length === 0) {
          registros.delete(k);
        } else {
          v.tentativas = recentes;
        }
      }
      ultimaLimpeza = agora;
    }
    const atual = registros.get(chave) || { tentativas: [] };
    atual.tentativas = atual.tentativas.filter((ts) => ts > limiteInicio);
    if (atual.tentativas.length >= opcoes.maxTentativas) {
      const maisAntiga = atual.tentativas[0] || agora;
      const retrySegundos = Math.max(
        1,
        Math.ceil((maisAntiga + opcoes.janelaMs - agora) / 1e3)
      );
      return { bloqueado: true, retrySegundos };
    }
    atual.tentativas.push(agora);
    registros.set(chave, atual);
    return { bloqueado: false, retrySegundos: 0 };
  }
  return function middlewareRateLimit(req, res, next) {
    const agora = Date.now();
    const ip = req.ip || req.socket.remoteAddress || "desconhecido";
    const extra = opcoes.obterChave ? opcoes.obterChave(req) : "";
    const prefixo = opcoes.prefixo ? `${opcoes.prefixo}:` : "";
    const chave = extra ? `${prefixo}${ip}:${extra}` : `${prefixo}${ip}`;
    const modo = obterModoRateLimit(Boolean(opcoes.desabilitarExterno));
    if (modo === "memoria") {
      const resultado = verificarMemoria(chave, agora);
      if (resultado.bloqueado) {
        res.setHeader("Retry-After", String(resultado.retrySegundos));
        res.status(429).json({ erro: opcoes.mensagem });
        return;
      }
      next();
      return;
    }
    void (async () => {
      let resultado = null;
      if (modo === "upstash-redis") {
        resultado = await verificarUpstashRedis(
          chave,
          opcoes.janelaMs,
          opcoes.maxTentativas,
          agora
        );
      }
      if (!resultado && obterPgPoolSeConfigurado(Boolean(opcoes.desabilitarExterno))) {
        resultado = await verificarPostgresRateLimit(
          chave,
          opcoes.janelaMs,
          opcoes.maxTentativas,
          agora
        );
      }
      if (!resultado) {
        resultado = verificarMemoria(chave, agora);
      }
      if (resultado.bloqueado) {
        res.setHeader("Retry-After", String(resultado.retrySegundos));
        res.status(429).json({ erro: opcoes.mensagem });
        return;
      }
      next();
    })().catch(next);
  };
}

// src/utils/instagramLogic.ts
var MAX_SLIDES_CARROSSEL_INSTAGRAM = 10;
var REGEX_DOCUMENTO_PESSOAL = /\b(rg|cnh|cpf|passaporte|identidade|crach[aá]|carteirinha|cart[aã]o|documento|t[ií]tulo\s+de\s+eleitor|carteira\s+de\s+(estudante|trabalho|identidade|motorista|habilita[cç][aã]o|vacina[cç][aã]o)|bilhete\s+[uú]nico|vale[\s-]+transporte|passe\s+estudantil)\b/i;
var HASHTAGS_BASE_INSTAGRAM = [
  "#SIGAP",
  "#AchadosEPerdidos",
  "#IFRN",
  "#IFRNNatal",
  "#CampusNatalCentroHistorico"
];
function formatarDataBrSimples(valor) {
  if (!valor) return "";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor.trim());
  if (match) {
    return `${match[3]}/${match[2]}/${match[1]}`;
  }
  const dt = new Date(valor);
  if (Number.isNaN(dt.getTime())) return "";
  return `${String(dt.getDate()).padStart(2, "0")}/${String(dt.getMonth() + 1).padStart(2, "0")}/${dt.getFullYear()}`;
}
function formatarLocalSeguroPost(item) {
  const localBruto = (item.local || "").trim();
  const outroBruto = (item.localOutro || "").trim();
  const base = localBruto === "Outro" ? outroBruto : localBruto;
  const salaLimpa = (item.sala || "").trim();
  if (!base && !salaLimpa) return "Local n\xE3o informado";
  if (!base && salaLimpa) return `Sala ${salaLimpa}`;
  if (!salaLimpa) return base;
  if (base.toLowerCase() === "sala de aula") {
    return `Sala ${salaLimpa}`;
  }
  return `${base} (${salaLimpa})`;
}
function detectarDocumentoPessoal(nome, descricao) {
  const texto = `${nome || ""} ${descricao || ""}`.normalize("NFKC").trim();
  if (!texto) return false;
  return REGEX_DOCUMENTO_PESSOAL.test(texto);
}
function calcularDiasNoAcervoISO(dataAchadoISO, agora = /* @__PURE__ */ new Date()) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((dataAchadoISO || "").trim());
  if (!match) return 0;
  const achado = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3])
  );
  const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  const diffDias = Math.floor(
    (hoje.getTime() - achado.getTime()) / (24 * 60 * 60 * 1e3)
  );
  return Math.max(0, diffDias);
}
function construirSlideSeguro(item, opcoes = {}) {
  const docPessoal = typeof opcoes.documentoPessoal === "boolean" ? opcoes.documentoPessoal : detectarDocumentoPessoal(item.nome, item.descricao);
  const incluirFoto = !docPessoal && opcoes.incluirFoto !== false;
  const fonteFoto = opcoes.fotoUrlOverride ?? item.fotoUrl;
  const fotoSegura = incluirFoto && fonteFoto ? fonteFoto : void 0;
  return {
    itemId: item.id,
    codigo: item.codigo,
    nome: docPessoal ? "Documento pessoal" : item.nome,
    descricao: docPessoal ? "" : (item.descricao || "").trim(),
    local: formatarLocalSeguroPost(item),
    turno: item.turno,
    dataAchado: item.dataAchado,
    documentoPessoal: docPessoal,
    ...fotoSegura ? { fotoUrl: fotoSegura } : {},
    diasNoAcervo: calcularDiasNoAcervoISO(item.dataAchado, opcoes.agora)
  };
}
function selecionarItensResumoSemanal(itens, agora = /* @__PURE__ */ new Date(), max = MAX_SLIDES_CARROSSEL_INSTAGRAM) {
  return itens.filter((item) => item.status === "aguardando").map((item) => ({
    item,
    dias: calcularDiasNoAcervoISO(item.dataAchado, agora)
  })).sort((a, b) => {
    const a60 = a.dias >= 60 ? 1 : 0;
    const b60 = b.dias >= 60 ? 1 : 0;
    if (a60 !== b60) return b60 - a60;
    if (a.dias !== b.dias) return b.dias - a.dias;
    return String(a.item.criadoEm || "").localeCompare(
      String(b.item.criadoEm || "")
    );
  }).slice(0, max).map((entry) => entry.item);
}
function normalizarHashtagsInstagram(tagsBrutas, documentoPessoal = false) {
  const encontradas = (tagsBrutas || "").split(/\s+/).map((t) => t.trim()).filter((t) => /^#[A-Za-zÀ-ÿ0-9_]{2,40}$/.test(t));
  const conjunto = [];
  const vistos = /* @__PURE__ */ new Set();
  for (const base of HASHTAGS_BASE_INSTAGRAM) {
    const chave = base.toLowerCase();
    if (!vistos.has(chave)) {
      vistos.add(chave);
      conjunto.push(base);
    }
  }
  for (const tag of encontradas) {
    if (conjunto.length >= 8) break;
    const chave = tag.toLowerCase();
    if (!vistos.has(chave)) {
      vistos.add(chave);
      conjunto.push(tag);
    }
  }
  const extras = documentoPessoal ? ["#DocumentoEncontrado", "#NatalRN"] : ["#ObjetosEncontrados", "#NatalRN"];
  for (const extra of extras) {
    if (conjunto.length >= 7) break;
    const chave = extra.toLowerCase();
    if (!vistos.has(chave)) {
      vistos.add(chave);
      conjunto.push(extra);
    }
  }
  return conjunto.slice(0, 8).join(" ");
}
function gerarAltTextAguardandoInstagram(params) {
  const { slide } = params;
  const formato = params.formato ?? "feed";
  const ehClaro = slide.tema === "claro";
  const comFoto = Boolean(
    (params.temFoto ?? Boolean(slide.fotoUrl)) && !slide.documentoPessoal
  );
  const temFachadas = formato === "quadrado";
  const temEntreTrilhos = formato === "quadrado";
  const seloAlt = slide.seloTexto || "Aguardando dono";
  const dataBR = formatarDataBrSimples(slide.dataAchado);
  const turnoLower = slide.turno.toLowerCase();
  const localObjeto = (slide.local || "").trim() || "Local n\xE3o informado";
  const partesVisuais = [
    ehClaro ? "tema claro editorial (#F4F6F8)" : "tema escuro verde profundo (#102C22)",
    "filete tricolor",
    "cart\xE3o branco"
  ];
  if (temFachadas) {
    partesVisuais.push("tra\xE7os das fachadas (Pr\xE9dio Hist\xF3rico e Rotunda das Rocas)");
  }
  if (temEntreTrilhos) {
    partesVisuais.push('assinatura "Entre Trilhos e Mem\xF3rias"');
  }
  const descricaoVisual = `em ${partesVisuais.slice(0, -1).join(", ")} e ${partesVisuais[partesVisuais.length - 1]}`;
  if (slide.documentoPessoal) {
    return `Arte do SIGAP ${descricaoVisual}, selo "${seloAlt}", sem foto nem detalhes pessoais: Documento pessoal, c\xF3digo ${slide.codigo}, local onde foi encontrado: ${localObjeto}, turno ${turnoLower}, em ${dataBR}. Retirada na Sala D3.`;
  }
  return `Arte do SIGAP ${descricaoVisual}, selo "${seloAlt}"${comFoto ? ", com a foto do objeto" : ""}: ${slide.nome}, c\xF3digo ${slide.codigo}, local onde foi encontrado: ${localObjeto}, turno ${turnoLower}, em ${dataBR}. Retirada na Sala D3.`;
}
function gerarKitTextosFallbackInstagram(params) {
  const { slide, variacao = 0 } = params;
  const comFoto = Boolean((params.temFoto ?? Boolean(slide.fotoUrl)) && !slide.documentoPessoal);
  const dataBR = formatarDataBrSimples(slide.dataAchado);
  const turnoLower = slide.turno.toLowerCase();
  const localObjeto = (slide.local || "").trim() || "Local n\xE3o informado";
  const obj = slide.documentoPessoal ? "um documento pessoal" : slide.nome;
  const onde = localObjeto === "Local n\xE3o informado" ? `Registrado sem local espec\xEDfico informado (turno ${turnoLower}), em ${dataBR}.` : `Local onde foi encontrado: ${localObjeto} (turno ${turnoLower}), em ${dataBR}.`;
  const comoRetirar = "\xC9 seu? Retire na Sala D3 com documento com foto (seg\u2013sex, 07h30\u201321h00).";
  const aberturasCompleta = [
    slide.documentoPessoal ? "Um documento pessoal foi encontrado no campus e est\xE1 guardado em seguran\xE7a." : `Achado no IFRN Campus Natal \u2013 Centro Hist\xF3rico: ${slide.nome}.`,
    slide.documentoPessoal ? "Recolhemos um documento pessoal no campus e ele aguarda retirada na Secretaria Acad\xEAmica." : `Item aguardando dono no acervo: ${slide.nome}.`
  ];
  const abCompleta = aberturasCompleta[Math.abs(variacao) % aberturasCompleta.length];
  const completas = [
    `${abCompleta}

${onde} C\xF3digo ${slide.codigo}.

${comoRetirar} Acervo completo: link na bio.`,
    `${abCompleta} O registro ${slide.codigo} teve local registrado como ${localObjeto}, turno ${turnoLower} (${dataBR}).

${comoRetirar} Acervo completo: link na bio.`
  ];
  const curtas = [
    `Achado: ${obj} (${slide.codigo}). ${onde} \xC9 seu? Retire na Sala D3 com documento com foto (seg\u2013sex, 07h30\u201321h00). Acervo completo: link na bio.`,
    `${slide.codigo} \xB7 ${slide.documentoPessoal ? "Documento pessoal" : slide.nome} \u2014 local: ${localObjeto} (${turnoLower}, ${dataBR}). \xC9 seu? Retire na Sala D3 com documento com foto. Acervo completo: link na bio.`
  ];
  const institucionais = [
    `A SEAC do IFRN Campus Natal \u2013 Centro Hist\xF3rico (Rocas, Natal/RN) informa que ${obj} (${slide.codigo}) encontra-se sob guarda do SIGAP. ${onde}

\xC9 seu? Retire na Sala D3 com documento com foto, de segunda a sexta, das 07h30 \xE0s 21h00. Acervo completo: link na bio.`,
    `Comunicado SIGAP \u2014 IFRN Campus Natal \u2013 Centro Hist\xF3rico (Rocas, Natal/RN): ${obj} (${slide.codigo}) foi registrado com localiza\xE7\xE3o "${localObjeto}", turno ${turnoLower}, em ${dataBR}.

\xC9 seu? Retire na Sala D3 com documento com foto (seg\u2013sex, 07h30\u201321h00). Acervo completo: link na bio.`
  ];
  const tituloAguardando = slide.documentoPessoal ? "Documento pessoal" : slide.nome;
  const leves = [
    `Ser\xE1 que algu\xE9m est\xE1 procurando este achado? ${tituloAguardando} aguarda o dono na Sala D3!

${onde} C\xF3digo ${slide.codigo}.

Compartilhe nos stories para ajudar! \xC9 seu? Retire na Sala D3 com documento com foto. Acervo completo: link na bio.`,
    `Al\xF4, Campus Natal \u2013 Centro Hist\xF3rico! Novo achado no acervo: ${tituloAguardando} (${slide.codigo}) aguarda o dono na Sala D3 \u2014 local: ${localObjeto}, turno ${turnoLower} (${dataBR}).

Ajude a espalhar: \xE9 seu? Retire na Sala D3 com documento com foto. Acervo completo: link na bio.`
  ];
  const idx = Math.abs(variacao) % 2;
  const hashtags = normalizarHashtagsInstagram("", slide.documentoPessoal);
  const textoStory = slide.documentoPessoal ? `ACHADO: Documento pessoal
${slide.codigo} \xB7 ${localObjeto}
Retire na Sala D3` : `ACHADO: ${slide.nome}
${slide.codigo} \xB7 ${localObjeto}
Retire na Sala D3`;
  const altTema = slide.tema === "claro" ? "em fundo claro editorial (#F4F6F8) com tra\xE7os arquitet\xF4nicos do campus, filete tricolor (#2E8B3C, #D9D3BD e #C52B40) e cart\xE3o branco" : "em verde profundo institucional (#102C22) com tra\xE7os da fachada hist\xF3rica e Rotunda das Rocas, filete tricolor e cart\xE3o branco";
  if (slide.template && slide.template !== "aguardando") {
    const listaResumoTxt = (slide.itensListaResumo || []).map((it) => `\u2022 ${it.codigo}: ${it.nome} (${it.meta})`).join("\n");
    const modulosTxt = (slide.modulosInfo || []).map((m) => `\u2022 ${m.rotulo}: ${m.valor}`).join("\n");
    const nomeSeguro = slide.documentoPessoal ? "Documento pessoal" : slide.nome;
    const isDevolvido = slide.template === "devolvido";
    const isNovos = slide.template === "novos_cadastrados";
    const compTmpl = isDevolvido ? `Mais uma entrega confirmada no SIGAP! ${nomeSeguro} (${slide.codigo}) foi devolvido com seguran\xE7a ap\xF3s confer\xEAncia na Sala D3.

${slide.descricao}

Perdeu algo no campus? Consulte o acervo completo: link na bio.` : isNovos ? `Novos objetos catalogados no SIGAP \u2014 IFRN Campus Natal \u2013 Centro Hist\xF3rico!

${listaResumoTxt || slide.descricao}

${comoRetirar} Acervo completo: link na bio.` : `${slide.nome}

${slide.descricao}

${modulosTxt ? `${modulosTxt}

` : ""}${comoRetirar} Acervo completo: link na bio.`;
    const curtaTmpl = isDevolvido ? `Via livre: ${nomeSeguro} (${slide.codigo}) devolvido na Sala D3! Perdeu algo? Consulte o acervo: link na bio.` : isNovos ? `${slide.nome}. Confira os c\xF3digos e retire na Sala D3 (seg\u2013sex, 07h30\u201321h00). Acervo completo: link na bio.` : `${slide.nome} \u2014 ${slide.descricao} Sala D3 (seg\u2013sex, 07h30\u201321h00). Link na bio.`;
    const instTmpl = `SIGAP \u2014 IFRN Campus Natal \u2013 Centro Hist\xF3rico (SEAC \xB7 Sala D3):

${slide.nome}${slide.codigo ? ` (${slide.codigo})` : ""}. ${slide.descricao}${listaResumoTxt ? `

${listaResumoTxt}` : modulosTxt ? `

${modulosTxt}` : ""}

Atendimento presencial na Sala D3, de segunda a sexta, das 07h30 \xE0s 21h00. Acervo completo: link na bio.`;
    const leveTmpl = isDevolvido ? `Not\xEDcia boa no campus! O registro ${slide.codigo} (${nomeSeguro}) j\xE1 voltou para quem o perdeu.

Conhece algu\xE9m procurando algo? Avise para conferir o acervo no link na bio!` : `${slide.nome}

${slide.descricao}

Compartilhe para ajudar a comunidade do Campus Natal \u2013 Centro Hist\xF3rico! Atendimento na Sala D3 \xB7 link na bio.`;
    const hashtagsTmpl = normalizarHashtagsInstagram(
      isDevolvido ? "#ObjetoDevolvido #ViaLivre #NatalRN" : isNovos ? "#NovosRegistros #ObjetosEncontrados #NatalRN" : "#SalaD3 #ComunicadoIFRN #NatalRN",
      slide.documentoPessoal
    );
    const storyTmpl = isDevolvido ? `DEVOLVIDO: ${nomeSeguro}
${slide.codigo} \xB7 Via livre na Sala D3` : `${(slide.seloTexto || "SIGAP INFORMA").toUpperCase()}
${slide.nome}
Sala D3 \xB7 seg\u2013sex, 07h30\u201321h00`;
    const altTmpl = `Pe\xE7a gr\xE1fica institucional do SIGAP ${altTema}: selo "${slide.seloTexto || "SIGAP"}", destaque "${nomeSeguro}"${slide.codigo ? ` (${slide.codigo})` : ""}, ${slide.descricao}. Rodap\xE9 com chamada "${slide.rodapeChamada || "ENCONTRE. IDENTIFIQUE. RECUPERE."}".`;
    return {
      legendas: {
        completa: compTmpl,
        curta: curtaTmpl,
        institucional: instTmpl,
        leve: leveTmpl
      },
      hashtags: hashtagsTmpl,
      textoStory: storyTmpl,
      altText: altTmpl,
      origem: "modelo"
    };
  }
  const altText = gerarAltTextAguardandoInstagram({
    slide,
    formato: params.formato,
    temFoto: comFoto
  });
  return {
    legendas: {
      completa: completas[idx],
      curta: curtas[idx],
      institucional: institucionais[idx],
      leve: leves[idx]
    },
    hashtags,
    textoStory,
    altText,
    origem: "modelo"
  };
}
function gerarKitTextosResumoSemanalFallback(slides) {
  const qtdMais60 = slides.filter((s) => (s.diasNoAcervo ?? 0) >= 60).length;
  const resumoLista = slides.slice(0, 6).map(
    (s) => `\u2022 ${s.codigo}: ${s.documentoPessoal ? "Documento pessoal" : s.nome} (${(s.local || "").trim() || "Local n\xE3o informado"}, ${formatarDataBrSimples(s.dataAchado)})`
  ).join("\n");
  const trecho60 = qtdMais60 > 0 ? ` Priorizando ${qtdMais60} ${qtdMais60 === 1 ? "item que j\xE1 passou de 60 dias" : "itens que j\xE1 passaram de 60 dias"} no acervo.` : "";
  const legendaBase = `Resumo semanal do SIGAP! Reunimos ${slides.length} ${slides.length === 1 ? "objeto encontrado" : "objetos encontrados"} no IFRN Campus Natal \u2013 Centro Hist\xF3rico que ainda aguardam retirada.${trecho60}

${resumoLista}

\xC9 seu? Retire na Sala D3 com documento com foto (seg\u2013sex, 07h30\u201321h00). Acervo completo: link na bio.`;
  return {
    legendas: {
      completa: legendaBase,
      curta: `Resumo semanal SIGAP: ${slides.length} itens aguardando dono na Sala D3 (prioridade +60 dias). \xC9 seu? Retire na Sala D3 com documento com foto. Acervo completo: link na bio.`,
      institucional: `A SEAC do IFRN Campus Natal \u2013 Centro Hist\xF3rico divulga o resumo semanal do SIGAP com ${slides.length} objetos antigos aguardando retirada.

${resumoLista}

\xC9 seu? Retire na Sala D3 com documento com foto (seg\u2013sex, 07h30\u201321h00). Acervo completo: link na bio.`,
      leve: `Olha a lista da semana do SIGAP! ${slides.length} objetos ainda procuram quem os perdeu pelo campus.${trecho60}

Arraste para ver os c\xF3digos! \xC9 seu? Retire na Sala D3 com documento com foto. Acervo completo: link na bio.`
    },
    hashtags: normalizarHashtagsInstagram("#ResumoSemanal #NatalRN", false),
    textoStory: `RESUMO SEMANAL SIGAP
${slides.length} objetos aguardando dono
Retire na Sala D3`,
    altText: `Carrossel institucional do SIGAP em verde-escuro com capa de resumo semanal e ${slides.length} cards de objetos antigos aguardando retirada na Sala D3.`,
    origem: "modelo"
  };
}
function textoContemPiiProibida(texto, item) {
  if (!texto) return false;
  if (/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/.test(texto)) return true;
  if (!item) return false;
  const candidatos = [
    item.donoNome,
    item.donoMatricula,
    item.donoCpf,
    item.donoContato,
    item.encontradoPor,
    item.encontradoPorMatricula
  ].map((v) => (v || "").trim()).filter((v) => v.length >= 4);
  const textoNorm = texto.toLowerCase();
  return candidatos.some((c) => textoNorm.includes(c.toLowerCase()));
}

// server/instagramAi.ts
import { GoogleGenAI } from "@google/genai";
var ATRASOS_PADRAO_MS = [800, 1800, 3600];
function extrairStatusHttpErro(err) {
  if (!err || typeof err !== "object") return null;
  const obj = err;
  if (typeof obj.status === "number") return obj.status;
  if (typeof obj.code === "number") return obj.code;
  const msg = String(obj.message || "");
  const match = /\b(429|503)\b/.exec(msg);
  if (match) return Number(match[1]);
  return null;
}
function erroEhTransienteParaRetry(err) {
  const status = extrairStatusHttpErro(err);
  if (status === 429 || status === 503) return true;
  const msg = err instanceof Error ? err.message.toLowerCase() : "";
  return msg.includes("429") || msg.includes("503") || msg.includes("rate limit") || msg.includes("unavailable") || msg.includes("resource exhausted");
}
function aguardarMs(ms) {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}
function montarPromptKitInstagramSeguro(params) {
  const { slide, slidesResumo, temFoto, variacao, formato = "feed" } = params;
  const ehResumo = Boolean(slidesResumo && slidesResumo.length > 0);
  const lista = ehResumo ? (slidesResumo || []).map((s) => ({
    codigo: s.codigo,
    objeto: s.documentoPessoal ? "Documento pessoal" : s.nome,
    detalhes: s.documentoPessoal ? "" : s.descricao,
    localOndeFoiEncontrado: (s.local || "").trim() || "Local n\xE3o informado",
    turno: s.turno,
    data: formatarDataBrSimples(s.dataAchado),
    documentoPessoal: s.documentoPessoal,
    diasNoAcervo: s.diasNoAcervo ?? 0
  })) : slide ? [
    {
      codigo: slide.codigo,
      objeto: slide.documentoPessoal ? "Documento pessoal" : slide.nome,
      detalhes: slide.documentoPessoal ? "" : slide.descricao,
      localOndeFoiEncontrado: (slide.local || "").trim() || "Local n\xE3o informado",
      turno: slide.turno,
      data: formatarDataBrSimples(slide.dataAchado),
      documentoPessoal: slide.documentoPessoal,
      temFoto: Boolean(temFoto && !slide.documentoPessoal)
    }
  ] : [];
  const documentoPessoal = !ehResumo && Boolean(slide?.documentoPessoal);
  const incluiFoto = !ehResumo && !documentoPessoal && temFoto;
  const ehAguardando = !ehResumo && (!slide?.template || slide.template === "aguardando");
  const temaArte = slide?.tema === "claro" ? "tema claro (#F4F6F8)" : "tema escuro (#102C22)";
  const seloArte = slide?.seloTexto || "Aguardando dono";
  const temFachadas = ehAguardando && formato === "quadrado";
  const regraAltText = ehAguardando ? `- Em "altText": descreva fielmente a arte real em ${temaArte}, selo "${seloArte}", filete tricolor e cart\xE3o branco${temFachadas ? ', incluindo tra\xE7os das fachadas (Pr\xE9dio Hist\xF3rico e Rotunda das Rocas) e assinatura "Entre Trilhos e Mem\xF3rias"' : ', SEM mencionar fachadas arquitet\xF4nicas nem "Entre Trilhos e Mem\xF3rias" (n\xE3o existem neste formato)'}${incluiFoto ? ', e inclua literalmente a express\xE3o "com a foto do objeto"' : ", sem mencionar foto e sem dados pessoais"} (at\xE9 350 caracteres).` : incluiFoto ? '- Em "altText": descreva o card visual e inclua literalmente a express\xE3o "com a foto do objeto" (at\xE9 350 caracteres).' : '- Em "altText": descreva o card tipogr\xE1fico sem mencionar foto e sem dados pessoais (at\xE9 350 caracteres).';
  return [
    "Voc\xEA gera textos em portugu\xEAs do Brasil para a Central de Posts do Instagram do SIGAP (Achados & Perdidos do IFRN Campus Natal \u2013 Centro Hist\xF3rico, localizado no bairro das Rocas, Natal/RN).",
    `Modo: ${ehResumo ? "resumo_semanal" : "objeto_unico"}. Varia\xE7\xE3o criativa #${variacao}.`,
    `Dados sanitizados (NUNCA invente nomes, matr\xEDculas, CPFs, coordenadas ou locais): ${JSON.stringify(lista)}.`,
    "Regras obrigat\xF3rias:",
    "- Diferencie claramente a localiza\xE7\xE3o institucional (IFRN Campus Natal \u2013 Centro Hist\xF3rico, Rocas, Natal/RN) do local espec\xEDfico registrado no campo localOndeFoiEncontrado; nunca infira nem altere o local do objeto.",
    "- Escreva legendas claras e acolhedoras com c\xF3digo SIG-XXXX, local onde foi encontrado, turno e data.",
    '- Inclua "\xC9 seu? Retire na Sala D3 com documento com foto" e "Acervo completo: link na bio" nas legendas.',
    '- Se documentoPessoal for true, NUNCA descreva nome ou detalhes do documento; use apenas "documento pessoal".',
    ehAguardando ? '- Gere 4 tons em "legendas": "completa" (2-3 frases completas), "curta" (objetiva), "institucional" (tom oficial SEAC/IFRN), "leve" (engajadora para compartilhamento, evitando concord\xE2ncia de g\xEAnero com o nome do objeto, ex.: "Ser\xE1 que algu\xE9m est\xE1 procurando este achado? [T\xEDtulo] aguarda o dono na Sala D3!").' : '- Gere 4 tons em "legendas": "completa" (2-3 frases completas), "curta" (objetiva), "institucional" (tom oficial SEAC/IFRN), "leve" (engajadora para compartilhamento).',
    '- Em "hashtags": retorne 5 a 8 hashtags separadas por espa\xE7o, come\xE7ando obrigatoriamente por #SIGAP #AchadosEPerdidos #IFRN #IFRNNatal #CampusNatalCentroHistorico.',
    '- Em "textoStory": retorne texto curto de 3 linhas para overlay no Story (t\xEDtulo curto, c\xF3digo + local onde foi encontrado, Retire na Sala D3).',
    regraAltText
  ].join("\n");
}
async function chamarGeminiInteractions(prompt, apiKey) {
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build"
      }
    }
  });
  const schemaResposta = {
    type: "object",
    properties: {
      completa: { type: "string" },
      curta: { type: "string" },
      institucional: { type: "string" },
      leve: { type: "string" },
      hashtags: { type: "string" },
      textoStory: { type: "string" },
      altText: { type: "string" }
    },
    required: [
      "completa",
      "curta",
      "institucional",
      "leve",
      "hashtags",
      "textoStory",
      "altText"
    ]
  };
  const interaction = await ai.interactions.create({
    model: "gemini-4-hydrogen",
    input: prompt,
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: schemaResposta
    },
    store: false
  });
  return interaction.output_text || "";
}
function normalizarRespostaJsonGemini(bruto, opcoes) {
  if (!bruto || typeof bruto !== "string") return null;
  try {
    const limpo = bruto.trim().replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
    const parsed = JSON.parse(limpo);
    const completa = typeof parsed.completa === "string" ? parsed.completa.trim() : "";
    const curta = typeof parsed.curta === "string" ? parsed.curta.trim() : "";
    const institucional = typeof parsed.institucional === "string" ? parsed.institucional.trim() : "";
    const leve = typeof parsed.leve === "string" ? parsed.leve.trim() : "";
    const textoStory = typeof parsed.textoStory === "string" ? parsed.textoStory.trim() : "";
    let altText = typeof parsed.altText === "string" ? parsed.altText.trim() : "";
    const hashtagsRaw = typeof parsed.hashtags === "string" ? parsed.hashtags.trim() : "";
    if (completa.length < 25 || curta.length < 20 || institucional.length < 25 || leve.length < 25 || textoStory.length < 10 || altText.length < 15) {
      return null;
    }
    if (opcoes.incluiFoto && !opcoes.documentoPessoal && !altText.toLowerCase().includes("com a foto do objeto")) {
      altText = `${altText.replace(/\.$/, "")}, com a foto do objeto.`;
    }
    return {
      legendas: {
        completa: completa.slice(0, 2100),
        curta: curta.slice(0, 1200),
        institucional: institucional.slice(0, 2100),
        leve: leve.slice(0, 1600)
      },
      hashtags: normalizarHashtagsInstagram(hashtagsRaw, opcoes.documentoPessoal),
      textoStory: textoStory.slice(0, 300),
      altText: altText.slice(0, 500)
    };
  } catch {
    return null;
  }
}
async function gerarKitTextosInstagram(opcoes) {
  const variacao = opcoes.variacao ?? 0;
  const ehResumo = Boolean(opcoes.slidesResumo && opcoes.slidesResumo.length > 0);
  const documentoPessoal = !ehResumo && Boolean(opcoes.slide?.documentoPessoal);
  const incluiFoto = !ehResumo && !documentoPessoal && Boolean(opcoes.temFoto ?? opcoes.slide?.fotoUrl);
  const fallback = ehResumo ? gerarKitTextosResumoSemanalFallback(opcoes.slidesResumo || []) : opcoes.slide ? gerarKitTextosFallbackInstagram({
    slide: opcoes.slide,
    temFoto: incluiFoto,
    variacao,
    formato: opcoes.formato
  }) : {
    legendas: {
      completa: "",
      curta: "",
      institucional: "",
      leve: ""
    },
    hashtags: normalizarHashtagsInstagram("", false),
    textoStory: "",
    altText: "",
    origem: "modelo"
  };
  const apiKey = (opcoes.apiKey ?? process.env.GEMINI_API_KEY ?? "").trim();
  if (!apiKey || !opcoes.slide && !ehResumo) {
    return fallback;
  }
  const prompt = montarPromptKitInstagramSeguro({
    slide: opcoes.slide,
    slidesResumo: opcoes.slidesResumo,
    temFoto: incluiFoto,
    variacao,
    formato: opcoes.formato
  });
  const atrasos = opcoes.atrasosMs ?? ATRASOS_PADRAO_MS;
  const executor = opcoes.executor ?? chamarGeminiInteractions;
  const maxTentativas = 3;
  const ehAguardando = !ehResumo && Boolean(opcoes.slide) && (!opcoes.slide?.template || opcoes.slide.template === "aguardando");
  for (let tentativa = 1; tentativa <= maxTentativas; tentativa += 1) {
    try {
      const resposta = await executor(prompt, apiKey);
      const parsed = normalizarRespostaJsonGemini(resposta, {
        documentoPessoal,
        incluiFoto
      });
      if (parsed) {
        return {
          ...parsed,
          altText: ehAguardando && opcoes.slide ? gerarAltTextAguardandoInstagram({
            slide: opcoes.slide,
            formato: opcoes.formato,
            temFoto: incluiFoto
          }) : parsed.altText,
          origem: "ia"
        };
      }
      break;
    } catch (err) {
      const podeRepetir = tentativa < maxTentativas && erroEhTransienteParaRetry(err);
      if (!podeRepetir) {
        break;
      }
      const atraso = atrasos[tentativa - 1] ?? 1500 * tentativa;
      await aguardarMs(atraso);
    }
  }
  return fallback;
}

// server/app.ts
var DURACAO_SESSAO_MS = 12 * 60 * 60 * 1e3;
var DURACAO_RESET_MS = 60 * 60 * 1e3;
var DURACAO_ATIVACAO_MS = 24 * 60 * 60 * 1e3;
var MAX_SESSOES_ATIVAS_POR_USUARIO = 10;
var FORMATOS_EXPORTACAO_PERMITIDOS = /* @__PURE__ */ new Set([
  "PDF",
  "PNG",
  "JPG",
  "XLSX",
  "CSV",
  "JSON",
  "HTML"
]);
var DUMMY_SCRYPT_HASH = `scrypt$00112233445566778899aabbccddeeff$${"0".repeat(128)}`;
var VERSAO_TERMOS_PRIVACIDADE = "2026.1";
var TIPOS_DIREITO_LGPD_VALIDOS = /* @__PURE__ */ new Set([
  "confirmacao_acesso",
  "correcao",
  "eliminacao_anonimizacao",
  "revogacao_consentimento",
  "informacoes_compartilhamento",
  "outro"
]);
var STATUS_LGPD_VALIDOS = /* @__PURE__ */ new Set([
  "pendente",
  "em_analise",
  "atendida"
]);
async function verificarSaudeRedis() {
  const url = (process.env.UPSTASH_REDIS_REST_URL || "").trim().replace(/\/+$/, "");
  const token = (process.env.UPSTASH_REDIS_REST_TOKEN || "").trim();
  if (!url && !token) return "nao_configurado";
  if (!url || !token) return "incompleto";
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return "falhou";
    }
    const resp = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(["PING"]),
      signal: AbortSignal.timeout(2e3)
    });
    if (!resp.ok) return "falhou";
    const data = await resp.json();
    return data.result === "PONG" ? "ok" : "falhou";
  } catch {
    return "falhou";
  }
}
async function verificarSaudeSmtp() {
  const host = (process.env.SMTP_HOST || "").trim();
  const portaStr = (process.env.SMTP_PORT || "").trim();
  const user = (process.env.SMTP_USER || "").trim();
  const pass = (process.env.SMTP_PASS || "").trim();
  const from = (process.env.SMTP_FROM || "").trim();
  if (!host && !portaStr && !user && !pass && !from) {
    return "nao_configurado";
  }
  const porta = Number.parseInt(portaStr, 10);
  if (!host || !Number.isFinite(porta) || porta <= 0 || porta > 65535) {
    return "incompleto";
  }
  return new Promise((resolve) => {
    let finalizado = false;
    const socket = net.createConnection({ host, port: porta });
    const concluir = (status) => {
      if (finalizado) return;
      finalizado = true;
      socket.destroy();
      resolve(status);
    };
    socket.setTimeout(1500);
    socket.once("connect", () => concluir("ok"));
    socket.once("timeout", () => concluir("falhou"));
    socket.once("error", () => concluir("falhou"));
  });
}
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
function ehObjetoJson(valor) {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}
function limparParametroId(valor) {
  return sanitizarTexto(valor, 160);
}
var COOKIE_SESSAO_NOME = "sigap_sessao";
function lerCookieSessao(req) {
  const raw = req.headers.cookie;
  if (!raw) return "";
  for (const parte of raw.split(";")) {
    const idx = parte.indexOf("=");
    if (idx === -1) continue;
    const nome = parte.slice(0, idx).trim();
    if (nome === COOKIE_SESSAO_NOME) {
      try {
        return decodeURIComponent(parte.slice(idx + 1).trim());
      } catch {
        return "";
      }
    }
  }
  return "";
}
function requisicaoEhHttps(req) {
  const proto = String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim().toLowerCase();
  return req.secure || proto === "https";
}
function definirCookieSessao(req, res, token) {
  const maxAgeSeg = Math.floor(DURACAO_SESSAO_MS / 1e3);
  const ehHttps = requisicaoEhHttps(req);
  const atributos = [
    `${COOKIE_SESSAO_NOME}=${encodeURIComponent(token)}`,
    "Path=/",
    `Max-Age=${maxAgeSeg}`,
    "HttpOnly",
    ...ehHttps ? ["Secure", "SameSite=None", "Partitioned"] : ["SameSite=Lax"]
  ];
  res.setHeader("Set-Cookie", atributos.join("; "));
}
function limparCookieSessao(req, res) {
  const ehHttps = requisicaoEhHttps(req);
  const atributos = [
    `${COOKIE_SESSAO_NOME}=`,
    "Path=/",
    "Max-Age=0",
    "HttpOnly",
    ...ehHttps ? ["Secure", "SameSite=None", "Partitioned"] : ["SameSite=Lax"]
  ];
  res.setHeader("Set-Cookie", atributos.join("; "));
}
function registrarSessaoComLimite(estado, uid, token) {
  const agora = Date.now();
  const ativasUsuario = estado.sessoes.filter((s) => s.uid === uid && !s.revogada && s.expiraEm > agora).sort((a, b) => a.criadoEm - b.criadoEm);
  if (ativasUsuario.length >= MAX_SESSOES_ATIVAS_POR_USUARIO) {
    const excedente = ativasUsuario.length - MAX_SESSOES_ATIVAS_POR_USUARIO + 1;
    for (let i = 0; i < excedente; i += 1) {
      ativasUsuario[i].revogada = true;
    }
  }
  estado.sessoes.push({
    tokenHash: hashSha256Hex(token),
    uid,
    criadoEm: agora,
    expiraEm: agora + DURACAO_SESSAO_MS,
    revogada: false
  });
}
function extrairNumeroCodigo(codigo) {
  const match = /^SIG-(\d+)$/.exec(codigo.trim().toUpperCase());
  if (!match) return 0;
  return Number.parseInt(match[1], 10) || 0;
}
function gerarProximoCodigoServidor(itens, contadorAtual) {
  let maior = Math.max(0, Math.floor(contadorAtual));
  for (const item of itens) {
    const num = extrairNumeroCodigo(item.codigo);
    if (num > maior) maior = num;
  }
  const proximoNumero = maior + 1;
  return {
    codigo: `SIG-${String(proximoNumero).padStart(4, "0")}`,
    proximoNumero
  };
}
function obterIdentificadorConta(usuario) {
  if (usuario.perfil === "superadmin") {
    return usuario.email || usuario.identificadorLogin || "";
  }
  if (usuario.perfil === "admin") {
    return usuario.matricula || usuario.identificadorLogin || usuario.email || "";
  }
  return usuario.cpf || usuario.identificadorLogin || usuario.email || "";
}
function buscarContaPorIdentificador(usuarios, analise) {
  if (analise.modo === "email") {
    return usuarios.find(
      (u) => !u.arquivado && u.perfil === "superadmin" && u.email === analise.emailNormalizado
    );
  }
  if (analise.ehCpfValido) {
    const bolsista = usuarios.find(
      (u) => !u.arquivado && u.perfil === "bolsista" && (u.cpf || "").replace(/\D/g, "") === analise.digitos
    );
    if (bolsista) return bolsista;
  }
  return usuarios.find(
    (u) => !u.arquivado && u.perfil === "admin" && (u.matricula || "") === analise.digitos
  );
}
function serializarSessao(usuario) {
  return {
    uid: usuario.uid,
    nome: usuario.nome,
    ...usuario.funcao ? { funcao: usuario.funcao } : {},
    email: usuario.email,
    ...usuario.matricula ? { matricula: usuario.matricula } : {},
    ...usuario.cpf ? { cpf: usuario.cpf } : {},
    identificadorLogin: obterIdentificadorConta(usuario),
    perfil: usuario.perfil,
    ativo: usuario.ativo,
    acessoValidoAte: usuario.acessoValidoAte
  };
}
function serializarUsuarioAdmin(usuario) {
  return {
    id: usuario.id,
    uid: usuario.uid,
    nome: usuario.nome,
    ...usuario.funcao ? { funcao: usuario.funcao } : {},
    email: usuario.email,
    ...usuario.matricula ? { matricula: usuario.matricula } : {},
    ...usuario.cpf ? { cpf: usuario.cpf } : {},
    identificadorLogin: obterIdentificadorConta(usuario),
    perfil: usuario.perfil,
    ativo: usuario.ativo,
    arquivado: usuario.arquivado,
    pendenteAprovacao: usuario.pendenteAprovacao,
    senhaDefinida: Boolean(usuario.senhaHash),
    acessoValidoAte: usuario.acessoValidoAte,
    criadoPor: usuario.criadoPor,
    criadoEm: usuario.criadoEm,
    atualizadoEm: usuario.atualizadoEm
  };
}
function superAdminGerenciadoPorEnv() {
  const emailCheck = validarEmail(process.env.SIGAP_SUPERADMIN_EMAIL || "");
  const senha = process.env.SIGAP_SUPERADMIN_PASSWORD || "";
  return Boolean(
    emailCheck.valido && senha.length >= 8 && /[A-Za-z]/.test(senha) && /[0-9]/.test(senha)
  );
}
function ehIpProxyLocalOuPrivado(remoteAddress) {
  if (!remoteAddress) return false;
  const ip = remoteAddress.replace(/^::ffff:/i, "").toLowerCase();
  if (ip === "127.0.0.1" || ip === "::1") return true;
  if (ip.startsWith("10.") || ip.startsWith("192.168.") || ip.startsWith("169.254.")) {
    return true;
  }
  const match172 = /^172\.(\d{1,3})\./.exec(ip);
  if (match172) {
    const octeto = Number.parseInt(match172[1], 10);
    if (octeto >= 16 && octeto <= 31) return true;
  }
  const match100 = /^100\.(\d{1,3})\./.exec(ip);
  if (match100) {
    const octeto = Number.parseInt(match100[1], 10);
    if (octeto >= 64 && octeto <= 127) return true;
  }
  return ip.startsWith("fc") || ip.startsWith("fd") || ip.startsWith("fe80:");
}
function normalizarHostSemPortaPadrao(hostBruto, protocolo) {
  const host = hostBruto.trim().toLowerCase();
  if (!host) return "";
  if (protocolo === "https:" && host.endsWith(":443")) {
    return host.slice(0, -4);
  }
  if (protocolo === "http:" && host.endsWith(":80")) {
    return host.slice(0, -3);
  }
  return host;
}
function obterOrigensAppPermitidasAmbiente() {
  const origens = /* @__PURE__ */ new Set();
  const configuradas = (process.env.APP_ALLOWED_ORIGIN || "").split(",").map((o) => o.trim()).filter(Boolean);
  for (const item of configuradas) {
    try {
      const u = new URL(item);
      if (u.protocol === "http:" || u.protocol === "https:") {
        origens.add(u.origin.toLowerCase());
      }
    } catch {
    }
  }
  const appUrl = (process.env.APP_URL || "").trim();
  if (appUrl) {
    try {
      const u = new URL(appUrl);
      if (u.protocol === "http:" || u.protocol === "https:") {
        origens.add(u.origin.toLowerCase());
        const matchAis = /^https:\/\/ais-(dev|pre)-([a-z0-9-]+)\.([a-z0-9-]+)\.run\.app$/i.exec(
          u.origin
        );
        if (matchAis) {
          const outroPref = matchAis[1].toLowerCase() === "dev" ? "pre" : "dev";
          origens.add(
            `https://ais-${outroPref}-${matchAis[2]}.${matchAis[3]}.run.app`.toLowerCase()
          );
        }
      }
    } catch {
    }
  }
  for (const hostBruto of [
    process.env.VERCEL_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_BRANCH_URL
  ]) {
    const limpo = (hostBruto || "").trim().replace(/^https?:\/\//i, "");
    if (!limpo) continue;
    try {
      const u = new URL(`https://${limpo}`);
      origens.add(u.origin.toLowerCase());
    } catch {
    }
  }
  return origens;
}
function origemPermitida(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  let originNormalized = "";
  let originHost = "";
  let originProtocol = "";
  try {
    const url = new URL(origin);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return false;
    }
    if (url.username || url.password || !url.hostname) {
      return false;
    }
    originNormalized = url.origin.toLowerCase();
    originHost = url.host.toLowerCase();
    originProtocol = url.protocol;
  } catch {
    return false;
  }
  if (req.protocol === "https" && originProtocol !== "https:") {
    return false;
  }
  if (obterOrigensAppPermitidasAmbiente().has(originNormalized)) {
    return true;
  }
  const hostHeader = normalizarHostSemPortaPadrao(
    String(req.headers.host || ""),
    originProtocol
  );
  if (hostHeader && originHost === hostHeader) {
    return true;
  }
  if (ehIpProxyLocalOuPrivado(req.socket?.remoteAddress)) {
    const forwardedHost = normalizarHostSemPortaPadrao(
      String(req.headers["x-forwarded-host"] || "").split(",")[0],
      originProtocol
    );
    if (forwardedHost && !/[\s/\\@]/.test(forwardedHost) && originHost === forwardedHost) {
      return true;
    }
  }
  return false;
}
function criarAppSigap(opcoes) {
  const app = express();
  const store = new StoreSigap({
    storePath: opcoes?.storePath,
    serverless: opcoes?.serverless
  });
  const ehProducao = (opcoes?.nodeEnv || process.env.NODE_ENV) === "production";
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use(
    helmet({
      xPoweredBy: false,
      frameguard: false,
      crossOriginOpenerPolicy: false,
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: false,
      referrerPolicy: { policy: "strict-origin-when-cross-origin" },
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ehProducao ? ["'self'", "https://apis.google.com"] : ["'self'", "'unsafe-inline'", "https://apis.google.com"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          fontSrc: ["'self'", "data:"],
          imgSrc: ["'self'", "data:", "https:", "blob:"],
          frameSrc: [
            "'self'",
            "https://*.firebaseapp.com",
            "https://accounts.google.com",
            "https://apis.google.com"
          ],
          connectSrc: [
            "'self'",
            "https://*.googleapis.com",
            "https://firestore.googleapis.com",
            "https://identitytoolkit.googleapis.com",
            "https://securetoken.googleapis.com",
            "https://*.firebaseio.com",
            "wss://*.firestore.googleapis.com",
            "https://apis.google.com",
            ...ehProducao ? [] : ["ws:", "wss:"]
          ],
          objectSrc: ["'none'"],
          manifestSrc: ["'self'"],
          workerSrc: ["'self'"],
          baseUri: ["'self'"],
          frameAncestors: [
            "'self'",
            "https://aistudio.google.com",
            "https://*.google.com"
          ]
        }
      }
    })
  );
  app.use((_req, res, next) => {
    res.setHeader(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=()"
    );
    next();
  });
  app.use((req, res, next) => {
    const acceptEncoding = req.headers["accept-encoding"];
    const aceitaGzip = typeof acceptEncoding === "string" && /\bgzip\b/i.test(acceptEncoding);
    if (!aceitaGzip) {
      next();
      return;
    }
    const jsonOriginal = res.json.bind(res);
    res.json = ((body) => {
      try {
        const jsonTexto = JSON.stringify(body);
        if (Buffer.byteLength(jsonTexto, "utf8") < 1024 || res.headersSent) {
          return jsonOriginal(body);
        }
        const comprimido = gzipSync(Buffer.from(jsonTexto, "utf8"));
        res.setHeader("Content-Encoding", "gzip");
        res.setHeader("Vary", "Accept-Encoding");
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.removeHeader("Content-Length");
        return res.send(comprimido);
      } catch {
        return jsonOriginal(body);
      }
    });
    next();
  });
  app.use(express.json({ limit: "3mb" }));
  app.use(
    (err, _req, res, next) => {
      if (err && typeof err === "object" && "type" in err) {
        res.status(400).json({ erro: "Corpo da requisi\xE7\xE3o inv\xE1lido." });
        return;
      }
      next(err);
    }
  );
  app.use("/api", (req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    const origin = req.headers.origin;
    if (origin) {
      if (!origemPermitida(req)) {
        console.warn(
          `[SIGAP] 403 em ${req.method} /api${req.path}: origem_nao_autorizada`
        );
        res.status(403).json({ erro: "Origem da requisi\xE7\xE3o n\xE3o autorizada." });
        return;
      }
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Access-Control-Allow-Credentials", "true");
      res.setHeader("Vary", "Origin");
      res.setHeader(
        "Access-Control-Allow-Methods",
        "GET, POST, PUT, PATCH, DELETE, OPTIONS"
      );
      res.setHeader(
        "Access-Control-Allow-Headers",
        "Content-Type, Authorization, X-Requested-With"
      );
    }
    if (req.method === "OPTIONS") {
      res.status(204).end();
      return;
    }
    const metodoMutacao = req.method === "POST" || req.method === "PUT" || req.method === "PATCH" || req.method === "DELETE";
    if (metodoMutacao) {
      const xRequestedWith = String(req.headers["x-requested-with"] || "");
      if (xRequestedWith !== "SIGAP-SPA") {
        console.warn(
          `[SIGAP] 403 em ${req.method} /api${req.path}: csrf_header_ausente`
        );
        res.status(403).json({ erro: "Cabe\xE7alho de prote\xE7\xE3o CSRF ausente." });
        return;
      }
    }
    next();
  });
  const maxAuth = opcoes?.maxAuthTentativas ?? 15;
  const desabilitarRateLimitExterno = Boolean(opcoes?.storePath);
  const limitadorAuth = criarRateLimiter({
    janelaMs: 5 * 60 * 1e3,
    maxTentativas: maxAuth,
    mensagem: "Muitas tentativas em sequ\xEAncia. Aguarde alguns minutos antes de tentar novamente.",
    obterChave: (req) => req.path,
    prefixo: "auth",
    desabilitarExterno: desabilitarRateLimitExterno
  });
  const limitadorAuthPorConta = criarRateLimiter({
    janelaMs: 5 * 60 * 1e3,
    maxTentativas: maxAuth,
    mensagem: "Muitas tentativas em sequ\xEAncia para esta conta. Aguarde alguns minutos antes de tentar novamente.",
    obterChave: (req) => {
      if (!ehObjetoJson(req.body)) return `conta:${req.path}:anon`;
      const bruto = String(
        req.body.identificador ?? req.body.email ?? req.body.cpf ?? ""
      );
      const chave = bruto.includes("@") ? normalizarEmail(bruto) : bruto.replace(/\D/g, "");
      return `conta:${req.path}:${chave || "anon"}`;
    },
    prefixo: "auth-conta",
    desabilitarExterno: desabilitarRateLimitExterno
  });
  const limitadorEscrita = criarRateLimiter({
    janelaMs: 60 * 1e3,
    maxTentativas: 60,
    mensagem: "Limite de opera\xE7\xF5es por minuto atingido. Aguarde um instante.",
    prefixo: "escrita",
    desabilitarExterno: desabilitarRateLimitExterno
  });
  const limitadorExclusaoItem = criarRateLimiter({
    janelaMs: 5 * 60 * 1e3,
    maxTentativas: maxAuth,
    mensagem: "Muitas tentativas de confirma\xE7\xE3o de senha ao excluir objetos. Aguarde alguns minutos antes de tentar novamente.",
    obterChave: () => "/itens/excluir",
    prefixo: "item-del",
    desabilitarExterno: desabilitarRateLimitExterno
  });
  const limitadorEdicaoItem = criarRateLimiter({
    janelaMs: 5 * 60 * 1e3,
    maxTentativas: maxAuth,
    mensagem: "Muitas tentativas de confirma\xE7\xE3o de senha ao editar objetos. Aguarde alguns minutos antes de tentar novamente.",
    obterChave: (req) => `/itens/editar:${req.usuario?.uid || "anon"}`,
    prefixo: "item-edit",
    desabilitarExterno: desabilitarRateLimitExterno
  });
  const limitadorAlegacaoPublica = criarRateLimiter({
    janelaMs: 15 * 60 * 1e3,
    maxTentativas: 30,
    mensagem: "Muitos envios de alega\xE7\xE3o em sequ\xEAncia. Aguarde alguns minutos antes de tentar novamente.",
    prefixo: "alegacao-pub",
    desabilitarExterno: desabilitarRateLimitExterno
  });
  const exigirAutenticacao = asyncHandler(
    async (req, res, next) => {
      const authHeader = String(req.headers.authorization || "");
      let tokenBruto = "";
      if (authHeader.startsWith("Bearer ")) {
        tokenBruto = authHeader.slice(7).trim();
      } else {
        tokenBruto = lerCookieSessao(req);
      }
      if (!tokenBruto) {
        res.status(401).json({ erro: "Autentica\xE7\xE3o obrigat\xF3ria." });
        return;
      }
      if (tokenBruto.length < 32) {
        res.status(401).json({ erro: "Sess\xE3o inv\xE1lida." });
        return;
      }
      const tokenHash = hashSha256Hex(tokenBruto);
      const snapshot = await store.obterSnapshotAsync();
      const agora = Date.now();
      const sessao = snapshot.sessoes.find(
        (s) => !s.revogada && s.expiraEm > agora && compararHashConstante(s.tokenHash, tokenHash)
      );
      if (!sessao) {
        res.status(401).json({ erro: "Sua sess\xE3o expirou. Entre novamente." });
        return;
      }
      const usuario = snapshot.usuarios.find((u) => u.uid === sessao.uid);
      if (!usuario) {
        res.status(401).json({ erro: "Conta n\xE3o encontrada." });
        return;
      }
      const expCheck = verificarExpiracaoUsuarioServidor(usuario);
      if (expCheck.bloqueado) {
        res.status(403).json({ erro: expCheck.mensagem || "Acesso bloqueado." });
        return;
      }
      req.usuario = usuario;
      req.tokenHashSessao = tokenHash;
      next();
    }
  );
  function exigirAdmin(req, res, next) {
    const perfil = req.usuario?.perfil;
    if (perfil !== "superadmin" && perfil !== "admin") {
      res.status(403).json({ erro: "Acesso restrito a administradores." });
      return;
    }
    next();
  }
  app.get(
    "/api/health",
    asyncHandler(async (_req, res) => {
      const [saudeBanco, statusRedis, statusSmtp] = await Promise.all([
        store.verificarSaudeBanco(),
        verificarSaudeRedis(),
        verificarSaudeSmtp()
      ]);
      const servicos = {
        api: "ok",
        banco: saudeBanco.status,
        redis: statusRedis,
        smtp: statusSmtp
      };
      const ok = [];
      const falhas = [];
      const naoConfigurados = [];
      for (const [nome, estado] of Object.entries(servicos)) {
        if (estado === "ok") ok.push(nome);
        else if (estado === "falhou") falhas.push(nome);
        else naoConfigurados.push(nome);
      }
      res.status(200).json({
        status: falhas.length === 0 ? "ok" : "degradado",
        servico: "SIGAP API",
        ambiente: process.env.VERCEL ? "serverless" : "node",
        banco: saudeBanco.tipo,
        bancoConectado: saudeBanco.conectado,
        rateLimit: obterModoRateLimit(desabilitarRateLimitExterno),
        servicos,
        ok,
        falhas,
        naoConfigurados,
        timestamp: (/* @__PURE__ */ new Date()).toISOString()
      });
    })
  );
  app.get("/api/identidade-visual.pdf", (_req, res) => {
    const candidatos = [
      path2.resolve(process.cwd(), `public/${ARQUIVO_MANUAL_IDENTIDADE_PDF}`),
      path2.resolve(process.cwd(), `dist/${ARQUIVO_MANUAL_IDENTIDADE_PDF}`)
    ];
    const caminhoPdf = candidatos.find((c) => fs2.existsSync(c));
    if (!caminhoPdf) {
      res.status(404).json({ erro: "Guia da Identidade Visual n\xE3o encontrado." });
      return;
    }
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${ARQUIVO_MANUAL_IDENTIDADE_PDF}"`
    );
    res.setHeader("Cache-Control", "no-store");
    res.sendFile(caminhoPdf);
  });
  app.get(
    "/api/auth/bootstrap-status",
    asyncHandler(async (_req, res) => {
      const snapshot = await store.obterSnapshotAsync();
      const gerenciadoPorEnv = superAdminGerenciadoPorEnv();
      const jaTemSuperAdmin = snapshot.usuarios.some(
        (u) => u.perfil === "superadmin" && !u.arquivado
      );
      res.json({
        precisaBootstrap: !gerenciadoPorEnv && !jaTemSuperAdmin,
        gerenciadoPorEnv
      });
    })
  );
  app.post(
    "/api/auth/bootstrap-superadmin",
    limitadorAuth,
    asyncHandler(async (req, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: "Corpo da requisi\xE7\xE3o inv\xE1lido." });
        return;
      }
      const nome = sanitizarTexto(req.body.nome, 80);
      const funcao = sanitizarTexto(req.body.funcao ?? "", 80);
      const emailCheck = validarEmail(req.body.email);
      const senha = typeof req.body.senha === "string" ? req.body.senha : "";
      if (!nome) {
        res.status(400).json({ erro: "Informe o nome completo." });
        return;
      }
      if (!emailCheck.valido) {
        res.status(400).json({ erro: emailCheck.erro || "E-mail inv\xE1lido." });
        return;
      }
      const forca = validarForcaSenha(senha);
      if (!forca.valido) {
        res.status(400).json({ erro: forca.erro });
        return;
      }
      try {
        const resultado = await store.executarExclusivo(async (estado) => {
          const jaTemSuper = estado.usuarios.some(
            (u) => u.perfil === "superadmin" && !u.arquivado
          );
          if (superAdminGerenciadoPorEnv() || jaTemSuper) {
            return {
              status: 409,
              erro: "O Administrador Geral j\xE1 foi configurado."
            };
          }
          if (estado.usuarios.some(
            (u) => !u.arquivado && u.email === emailCheck.emailNormalizado
          )) {
            return {
              status: 409,
              erro: "J\xE1 existe uma conta cadastrada com este e-mail."
            };
          }
          const agoraIso = (/* @__PURE__ */ new Date()).toISOString();
          const uid = `usr-${gerarTokenAleatorioHex(8)}`;
          const novoSuper = {
            id: emailCheck.emailNormalizado,
            uid,
            nome,
            ...funcao ? { funcao } : {},
            email: emailCheck.emailNormalizado,
            identificadorLogin: emailCheck.emailNormalizado,
            perfil: "superadmin",
            ativo: true,
            arquivado: false,
            pendenteAprovacao: false,
            acessoValidoAte: null,
            criadoPor: "bootstrap",
            criadoEm: agoraIso,
            atualizadoEm: agoraIso,
            senhaHash: await gerarHashSenhaServidor(senha)
          };
          estado.usuarios.push(novoSuper);
          const token = gerarTokenAleatorioHex(32);
          registrarSessaoComLimite(estado, novoSuper.uid, token);
          store.registrarAuditoria(estado, {
            acao: "BOOTSTRAP_SUPERADMIN",
            atorUid: novoSuper.uid,
            atorEmail: novoSuper.email,
            atorPerfil: novoSuper.perfil,
            alvoTipo: "usuario",
            alvoId: novoSuper.uid,
            detalhes: "Configura\xE7\xE3o inicial do Administrador Geral conclu\xEDda."
          });
          return {
            status: 201,
            token,
            sessao: serializarSessao(novoSuper)
          };
        });
        if (resultado.status !== 201) {
          res.status(resultado.status).json({ erro: resultado.erro });
          return;
        }
        definirCookieSessao(req, res, resultado.token);
        res.status(201).json({
          token: resultado.token,
          sessao: resultado.sessao
        });
      } catch {
        res.status(500).json({ erro: "N\xE3o foi poss\xEDvel concluir a configura\xE7\xE3o inicial." });
      }
    })
  );
  app.post(
    "/api/auth/login",
    limitadorAuth,
    limitadorAuthPorConta,
    asyncHandler(async (req, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: "Corpo da requisi\xE7\xE3o inv\xE1lido." });
        return;
      }
      const identificadorBruto = req.body.identificador ?? req.body.email;
      const identCheck = analisarIdentificadorLoginServidor(identificadorBruto);
      const senha = typeof req.body.senha === "string" ? req.body.senha : "";
      if (!identCheck.valido) {
        res.status(400).json({ erro: identCheck.erro });
        return;
      }
      if (!senha || senha.length > 128) {
        res.status(400).json({ erro: "Informe sua senha." });
        return;
      }
      try {
        const resultado = await store.executarExclusivo(async (estado) => {
          const conta = buscarContaPorIdentificador(estado.usuarios, identCheck);
          if (!conta) {
            await verificarHashSenhaServidor(senha, DUMMY_SCRYPT_HASH);
            return {
              status: 401,
              erro: "Usu\xE1rio ou senha incorretos."
            };
          }
          if (!conta.senhaHash) {
            await verificarHashSenhaServidor(senha, DUMMY_SCRYPT_HASH);
            return {
              status: 403,
              erro: "Esta conta ainda n\xE3o teve a senha definida. Solicite o link de ativa\xE7\xE3o a um administrador."
            };
          }
          const senhaValida = await verificarHashSenhaServidor(
            senha,
            conta.senhaHash
          );
          if (!senhaValida) {
            store.registrarAuditoria(estado, {
              acao: "LOGIN_FALHA",
              atorUid: conta.uid,
              atorEmail: obterIdentificadorConta(conta),
              atorPerfil: conta.perfil,
              alvoTipo: "sessao",
              alvoId: conta.uid,
              detalhes: "Tentativa de login com senha incorreta."
            });
            return {
              status: 401,
              erro: "Usu\xE1rio ou senha incorretos."
            };
          }
          const expCheck = verificarExpiracaoUsuarioServidor(conta);
          if (expCheck.bloqueado) {
            return {
              status: 403,
              erro: expCheck.mensagem || "Seu acesso est\xE1 bloqueado."
            };
          }
          const token = gerarTokenAleatorioHex(32);
          registrarSessaoComLimite(estado, conta.uid, token);
          store.registrarAuditoria(estado, {
            acao: "LOGIN_SUCESSO",
            atorUid: conta.uid,
            atorEmail: obterIdentificadorConta(conta),
            atorPerfil: conta.perfil,
            alvoTipo: "sessao",
            alvoId: conta.uid,
            detalhes: "Sess\xE3o iniciada com sucesso."
          });
          return {
            status: 200,
            token,
            sessao: serializarSessao(conta)
          };
        });
        if (resultado.status !== 200) {
          res.status(resultado.status).json({ erro: resultado.erro });
          return;
        }
        definirCookieSessao(req, res, resultado.token);
        res.json({ token: resultado.token, sessao: resultado.sessao });
      } catch {
        res.status(500).json({ erro: "Erro interno ao autenticar." });
      }
    })
  );
  app.post(
    "/api/auth/register",
    limitadorAuth,
    asyncHandler(async (req, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: "Corpo da requisi\xE7\xE3o inv\xE1lido." });
        return;
      }
      const nome = sanitizarTexto(req.body.nome, 80);
      const cpfCheck = validarCpf(req.body.cpf);
      const senha = typeof req.body.senha === "string" ? req.body.senha : "";
      const aceitouTermos = req.body.aceitouTermos === true;
      if (!nome) {
        res.status(400).json({ erro: "Informe seu nome completo para solicitar acesso." });
        return;
      }
      if (!cpfCheck.valido) {
        res.status(400).json({ erro: cpfCheck.erro || "CPF inv\xE1lido." });
        return;
      }
      const forca = validarForcaSenha(senha);
      if (!forca.valido) {
        res.status(400).json({ erro: forca.erro });
        return;
      }
      if (!aceitouTermos) {
        res.status(400).json({
          erro: "\xC9 obrigat\xF3rio ler e concordar com os Termos de Uso e com a Pol\xEDtica de Privacidade."
        });
        return;
      }
      const cpfDigitos = cpfCheck.cpfFormatado.replace(/\D/g, "");
      try {
        const resultado = await store.executarExclusivo(async (estado) => {
          const existe = estado.usuarios.some(
            (u) => !u.arquivado && ((u.cpf || "").replace(/\D/g, "") === cpfDigitos || (u.matricula || "") === cpfDigitos)
          );
          if (existe) {
            return {
              status: 409,
              erro: "N\xE3o foi poss\xEDvel concluir a solicita\xE7\xE3o com este CPF. Caso j\xE1 possua conta, tente entrar ou recuperar sua senha."
            };
          }
          const agoraIso = (/* @__PURE__ */ new Date()).toISOString();
          const novo = {
            id: `cpf-${cpfDigitos}`,
            uid: `usr-${gerarTokenAleatorioHex(8)}`,
            nome,
            email: "",
            cpf: cpfCheck.cpfFormatado,
            identificadorLogin: cpfCheck.cpfFormatado,
            perfil: "bolsista",
            ativo: false,
            arquivado: false,
            pendenteAprovacao: true,
            acessoValidoAte: null,
            criadoPor: "self",
            criadoEm: agoraIso,
            atualizadoEm: agoraIso,
            senhaHash: await gerarHashSenhaServidor(senha),
            termosAceitosEm: agoraIso,
            versaoTermosAceitos: VERSAO_TERMOS_PRIVACIDADE
          };
          estado.usuarios.push(novo);
          store.registrarAuditoria(estado, {
            acao: "AUTOCADASTRO_PENDENTE",
            atorUid: novo.uid,
            atorEmail: obterIdentificadorConta(novo),
            atorPerfil: novo.perfil,
            alvoTipo: "usuario",
            alvoId: novo.uid,
            detalhes: `Solicita\xE7\xE3o de primeiro acesso criada via CPF com aceite dos Termos e Privacidade (v${VERSAO_TERMOS_PRIVACIDADE}).`
          });
          return { status: 201 };
        });
        if (resultado.status !== 201) {
          res.status(resultado.status).json({ erro: resultado.erro });
          return;
        }
        res.status(201).json({
          pendente: true,
          mensagem: "Solicita\xE7\xE3o enviada! Um administrador da SEAC ou COAPAC precisar\xE1 aprovar seu acesso e definir a validade antes do primeiro login."
        });
      } catch {
        res.status(500).json({ erro: "N\xE3o foi poss\xEDvel registrar sua solicita\xE7\xE3o." });
      }
    })
  );
  app.post(
    "/api/auth/forgot-password",
    limitadorAuth,
    limitadorAuthPorConta,
    asyncHandler(async (req, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: "Corpo da requisi\xE7\xE3o inv\xE1lido." });
        return;
      }
      const identCheck = analisarIdentificadorLoginServidor(
        req.body.identificador ?? req.body.email
      );
      if (!identCheck.valido) {
        res.status(400).json({ erro: identCheck.erro });
        return;
      }
      await store.executarExclusivo(async (estado) => {
        const conta = buscarContaPorIdentificador(estado.usuarios, identCheck);
        if (!conta) {
          return;
        }
        const tokenBruto = gerarTokenAleatorioHex(24);
        const tokenHash = hashSha256Hex(tokenBruto);
        const agoraMs = Date.now();
        estado.resetTokens = estado.resetTokens.filter(
          (t) => !t.usado && t.expiraEm > agoraMs && t.uid !== conta.uid
        );
        estado.resetTokens.push({
          tokenHash,
          uid: conta.uid,
          email: obterIdentificadorConta(conta),
          tipo: "redefinicao",
          expiraEm: agoraMs + DURACAO_RESET_MS,
          usado: false
        });
        store.registrarAuditoria(estado, {
          acao: "RECUPERACAO_SOLICITADA",
          atorUid: conta.uid,
          atorEmail: obterIdentificadorConta(conta),
          atorPerfil: conta.perfil,
          alvoTipo: "usuario",
          alvoId: conta.uid,
          detalhes: "Solicita\xE7\xE3o de redefini\xE7\xE3o de senha registrada sem exposi\xE7\xE3o de token."
        });
      });
      res.json({
        mensagem: "Se o usu\xE1rio estiver cadastrado e ativo, as instru\xE7\xF5es de redefini\xE7\xE3o ser\xE3o encaminhadas pela administra\xE7\xE3o."
      });
    })
  );
  app.get(
    "/api/auth/reset-token/:token",
    limitadorAuth,
    asyncHandler(async (req, res) => {
      const tokenBruto = sanitizarTexto(req.params.token, 128);
      if (!tokenBruto || !/^[a-f0-9]{32,128}$/i.test(tokenBruto)) {
        res.status(400).json({ erro: "Link de redefini\xE7\xE3o inv\xE1lido." });
        return;
      }
      const tokenHash = hashSha256Hex(tokenBruto);
      const snapshot = await store.obterSnapshotAsync();
      const registro = snapshot.resetTokens.find(
        (t) => compararHashConstante(t.tokenHash, tokenHash)
      );
      if (!registro || registro.usado || Date.now() > registro.expiraEm) {
        res.status(400).json({ erro: "Este link de redefini\xE7\xE3o \xE9 inv\xE1lido ou expirou." });
        return;
      }
      const conta = snapshot.usuarios.find(
        (u) => u.uid === registro.uid && !u.arquivado
      );
      if (!conta) {
        res.status(404).json({ erro: "Conta vinculada ao link n\xE3o encontrada." });
        return;
      }
      const mascarado = mascararIdentificadorUsuario(conta);
      res.json({
        valido: true,
        emailMascarado: mascarado,
        identificadorMascarado: mascarado
      });
    })
  );
  app.post(
    "/api/auth/reset-password",
    limitadorAuth,
    asyncHandler(async (req, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: "Corpo da requisi\xE7\xE3o inv\xE1lido." });
        return;
      }
      const tokenBruto = sanitizarTexto(req.body.token, 128);
      const novaSenha = typeof req.body.novaSenha === "string" ? req.body.novaSenha : "";
      const confirmarSenha = typeof req.body.confirmarSenha === "string" ? req.body.confirmarSenha : "";
      if (!tokenBruto || !/^[a-f0-9]{32,128}$/i.test(tokenBruto)) {
        res.status(400).json({ erro: "Token de redefini\xE7\xE3o inv\xE1lido." });
        return;
      }
      const forca = validarForcaSenha(novaSenha);
      if (!forca.valido) {
        res.status(400).json({ erro: forca.erro });
        return;
      }
      if (novaSenha !== confirmarSenha) {
        res.status(400).json({ erro: "A confirma\xE7\xE3o da nova senha n\xE3o confere." });
        return;
      }
      const tokenHash = hashSha256Hex(tokenBruto);
      const resultado = await store.executarExclusivo(async (estado) => {
        const registro = estado.resetTokens.find(
          (t) => compararHashConstante(t.tokenHash, tokenHash)
        );
        if (!registro || registro.usado || Date.now() > registro.expiraEm) {
          return {
            status: 400,
            erro: "Este link de redefini\xE7\xE3o \xE9 inv\xE1lido ou expirou."
          };
        }
        const usuario = estado.usuarios.find(
          (u) => u.uid === registro.uid && !u.arquivado
        );
        if (!usuario) {
          return {
            status: 404,
            erro: "Conta vinculada ao link n\xE3o encontrada."
          };
        }
        usuario.senhaHash = await gerarHashSenhaServidor(novaSenha);
        usuario.atualizadoEm = (/* @__PURE__ */ new Date()).toISOString();
        registro.usado = true;
        for (const s of estado.sessoes) {
          if (s.uid === usuario.uid) {
            s.revogada = true;
          }
        }
        store.registrarAuditoria(estado, {
          acao: "SENHA_REDEFINIDA",
          atorUid: usuario.uid,
          atorEmail: obterIdentificadorConta(usuario),
          atorPerfil: usuario.perfil,
          alvoTipo: "usuario",
          alvoId: usuario.uid,
          detalhes: "Senha definida/redefinida via link seguro com revoga\xE7\xE3o das sess\xF5es anteriores."
        });
        return { status: 200 };
      });
      if (resultado.status !== 200) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }
      res.json({ mensagem: "Senha redefinida com sucesso." });
    })
  );
  app.get("/api/auth/session", exigirAutenticacao, (req, res) => {
    res.json({ sessao: serializarSessao(req.usuario) });
  });
  app.patch(
    "/api/auth/perfil",
    exigirAutenticacao,
    limitadorEscrita,
    asyncHandler(async (req, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: "Corpo da requisi\xE7\xE3o inv\xE1lido." });
        return;
      }
      const usuarioAtual = req.usuario;
      const nome = sanitizarTexto(req.body.nome, 80);
      const funcao = sanitizarTexto(req.body.funcao ?? "", 80);
      if (!nome) {
        res.status(400).json({ erro: "Informe seu nome completo." });
        return;
      }
      const resultado = await store.executarExclusivo(async (estado) => {
        const conta = estado.usuarios.find(
          (u) => u.uid === usuarioAtual.uid && !u.arquivado
        );
        if (!conta) {
          return { status: 404, erro: "Conta n\xE3o encontrada." };
        }
        conta.nome = nome;
        if (funcao) {
          conta.funcao = funcao;
        } else {
          delete conta.funcao;
        }
        conta.atualizadoEm = (/* @__PURE__ */ new Date()).toISOString();
        store.registrarAuditoria(estado, {
          acao: "PERFIL_ATUALIZADO",
          atorUid: conta.uid,
          atorEmail: obterIdentificadorConta(conta),
          atorPerfil: conta.perfil,
          alvoTipo: "usuario",
          alvoId: conta.uid,
          detalhes: "Nome e/ou fun\xE7\xE3o atualizados pelo pr\xF3prio usu\xE1rio em Minha conta."
        });
        return {
          status: 200,
          sessao: serializarSessao(conta)
        };
      });
      if (resultado.status !== 200) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }
      res.json({
        sessao: resultado.sessao,
        mensagem: "Nome e fun\xE7\xE3o atualizados com sucesso."
      });
    })
  );
  app.post(
    "/api/auth/logout",
    exigirAutenticacao,
    asyncHandler(async (req, res) => {
      const tokenHash = req.tokenHashSessao;
      const usuario = req.usuario;
      await store.executarExclusivo(async (estado) => {
        for (const s of estado.sessoes) {
          if (compararHashConstante(s.tokenHash, tokenHash)) {
            s.revogada = true;
          }
        }
        store.registrarAuditoria(estado, {
          acao: "LOGOUT",
          atorUid: usuario.uid,
          atorEmail: obterIdentificadorConta(usuario),
          atorPerfil: usuario.perfil,
          alvoTipo: "sessao",
          alvoId: usuario.uid,
          detalhes: "Sess\xE3o encerrada pelo usu\xE1rio."
        });
      });
      limparCookieSessao(req, res);
      res.json({ ok: true });
    })
  );
  app.post(
    "/api/auth/change-password",
    exigirAutenticacao,
    limitadorAuth,
    asyncHandler(async (req, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: "Corpo da requisi\xE7\xE3o inv\xE1lido." });
        return;
      }
      const usuarioAtual = req.usuario;
      const tokenHashAtual = req.tokenHashSessao;
      const senhaAtual = typeof req.body?.senhaAtual === "string" ? req.body.senhaAtual : "";
      const novaSenha = typeof req.body?.novaSenha === "string" ? req.body.novaSenha : "";
      const confirmarSenha = typeof req.body?.confirmarSenha === "string" ? req.body.confirmarSenha : "";
      if (!senhaAtual) {
        res.status(400).json({ erro: "Informe sua senha atual." });
        return;
      }
      const forca = validarForcaSenha(novaSenha);
      if (!forca.valido) {
        res.status(400).json({ erro: forca.erro });
        return;
      }
      if (novaSenha !== confirmarSenha) {
        res.status(400).json({ erro: "A confirma\xE7\xE3o da nova senha n\xE3o confere." });
        return;
      }
      const resultado = await store.executarExclusivo(async (estado) => {
        const conta = estado.usuarios.find((u) => u.uid === usuarioAtual.uid);
        if (!conta || !conta.senhaHash) {
          return { status: 404, erro: "Conta n\xE3o encontrada." };
        }
        const senhaConfere = await verificarHashSenhaServidor(
          senhaAtual,
          conta.senhaHash
        );
        if (!senhaConfere) {
          return {
            status: 400,
            erro: "A senha atual informada est\xE1 incorreta."
          };
        }
        conta.senhaHash = await gerarHashSenhaServidor(novaSenha);
        conta.atualizadoEm = (/* @__PURE__ */ new Date()).toISOString();
        for (const s of estado.sessoes) {
          if (s.uid === conta.uid && !compararHashConstante(s.tokenHash, tokenHashAtual)) {
            s.revogada = true;
          }
        }
        store.registrarAuditoria(estado, {
          acao: "SENHA_ALTERADA",
          atorUid: conta.uid,
          atorEmail: obterIdentificadorConta(conta),
          atorPerfil: conta.perfil,
          alvoTipo: "usuario",
          alvoId: conta.uid,
          detalhes: "Senha alterada pelo pr\xF3prio usu\xE1rio em Minha conta (demais sess\xF5es revogadas)."
        });
        return { status: 200 };
      });
      if (resultado.status !== 200) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }
      res.json({ mensagem: "Senha atualizada com sucesso." });
    })
  );
  app.delete(
    "/api/auth/conta",
    exigirAutenticacao,
    limitadorEscrita,
    asyncHandler(async (req, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: "Corpo da requisi\xE7\xE3o inv\xE1lido." });
        return;
      }
      const usuarioAtual = req.usuario;
      const senhaAtual = typeof req.body.senhaAtual === "string" ? req.body.senhaAtual : "";
      const confirmarExclusao = req.body.confirmarExclusao === true;
      if (!confirmarExclusao) {
        res.status(400).json({
          erro: "Confirme explicitamente que deseja excluir sua conta e seus dados pessoais."
        });
        return;
      }
      if (!senhaAtual) {
        res.status(400).json({
          erro: "Informe sua senha atual para confirmar a exclus\xE3o da conta."
        });
        return;
      }
      const resultado = await store.executarExclusivo(async (estado) => {
        const idxConta = estado.usuarios.findIndex(
          (u) => u.uid === usuarioAtual.uid && !u.arquivado
        );
        if (idxConta === -1) {
          return { status: 404, erro: "Conta n\xE3o encontrada." };
        }
        const conta = estado.usuarios[idxConta];
        if (conta.perfil === "superadmin") {
          if (superAdminGerenciadoPorEnv()) {
            return {
              status: 403,
              erro: "A conta de Administrador Geral vinculada \xE0s vari\xE1veis de ambiente do servidor n\xE3o pode ser exclu\xEDda por esta tela."
            };
          }
          const outrosSuper = estado.usuarios.filter(
            (u) => !u.arquivado && u.perfil === "superadmin" && u.uid !== conta.uid
          );
          if (outrosSuper.length === 0) {
            return {
              status: 409,
              erro: "Voc\xEA \xE9 o \xFAnico Administrador Geral ativo. Cadastre outro Administrador Geral ou solicite a exclus\xE3o pelo canal de atendimento institucional antes de remover esta conta."
            };
          }
        }
        if (!conta.senhaHash) {
          return {
            status: 400,
            erro: "Conta sem senha configurada. Utilize o canal do titular para solicitar exclus\xE3o."
          };
        }
        const senhaConfere = await verificarHashSenhaServidor(
          senhaAtual,
          conta.senhaHash
        );
        if (!senhaConfere) {
          return {
            status: 400,
            erro: "A senha informada est\xE1 incorreta."
          };
        }
        const uidAlvo = conta.uid;
        const perfilAnterior = conta.perfil;
        estado.usuarios.splice(idxConta, 1);
        estado.sessoes = estado.sessoes.filter((s) => s.uid !== uidAlvo);
        estado.resetTokens = estado.resetTokens.filter((t) => t.uid !== uidAlvo);
        for (const item of estado.itens) {
          if (item.registradoPorUid === uidAlvo) {
            item.registradoPor = "Usu\xE1rio removido (LGPD)";
            delete item.registradoPorUid;
          }
          if (item.devolvidoPorUid === uidAlvo) {
            item.devolvidoPor = "Usu\xE1rio removido (LGPD)";
            delete item.devolvidoPorUid;
          }
        }
        for (const ev of estado.auditLogs) {
          if (ev.atorUid === uidAlvo) {
            ev.atorUid = "anonimizado";
            ev.atorEmail = "conta-excluida-lgpd";
          }
          if (ev.alvoTipo === "usuario" && ev.alvoId === uidAlvo) {
            ev.alvoId = "anonimizado";
          }
        }
        store.registrarAuditoria(estado, {
          acao: "CONTA_EXCLUIDA_TITULAR",
          atorUid: "anonimizado",
          atorEmail: "titular-lgpd",
          atorPerfil: perfilAnterior,
          alvoTipo: "usuario",
          alvoId: "anonimizado",
          detalhes: "Conta e dados pessoais exclu\xEDdos diretamente pelo titular (Art. 18 da LGPD)."
        });
        return { status: 200 };
      });
      if (resultado.status !== 200) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }
      limparCookieSessao(req, res);
      res.json({
        ok: true,
        mensagem: "Sua conta e seus dados pessoais foram exclu\xEDdos com sucesso."
      });
    })
  );
  app.get(
    "/api/public/acervo",
    asyncHandler(async (_req, res) => {
      const snapshot = await store.obterSnapshotAsync();
      const itensComPendencia = /* @__PURE__ */ new Set();
      for (const aleg of snapshot.alegacoes || []) {
        if (aleg.situacao === "pendente") {
          itensComPendencia.add(aleg.itemId);
        }
      }
      const itens = snapshot.itens.filter((item) => item.status === "aguardando").sort((a, b) => {
        const numA = extrairNumeroCodigo(a.codigo);
        const numB = extrairNumeroCodigo(b.codigo);
        if (numA !== numB) {
          return numB - numA;
        }
        return String(b.criadoEm || "").localeCompare(String(a.criadoEm || ""));
      }).map((item) => ({
        id: item.id,
        codigo: item.codigo,
        nome: item.nome,
        descricao: item.descricao,
        local: item.local,
        ...item.localOutro ? { localOutro: item.localOutro } : {},
        sala: item.sala,
        turno: item.turno,
        dataAchado: item.dataAchado,
        ...item.fotoUrl ? { fotoUrl: item.fotoUrl } : {},
        criadoEm: item.criadoEm,
        temAlegacaoPendente: itensComPendencia.has(item.id)
      }));
      res.json({ itens });
    })
  );
  app.post(
    "/api/public/alegacoes",
    limitadorAlegacaoPublica,
    asyncHandler(async (req, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: "Corpo da requisi\xE7\xE3o inv\xE1lido." });
        return;
      }
      const itemId = limparParametroId(req.body.itemId);
      if (!itemId || !/^[a-zA-Z0-9_\-]+$/.test(itemId)) {
        res.status(400).json({ erro: "Identificador do objeto inv\xE1lido." });
        return;
      }
      const validacao = validarAlegacaoServidor({
        tipo: req.body.tipo,
        nome: req.body.nome,
        matricula: req.body.matricula,
        cpf: req.body.cpf,
        contato: req.body.contato,
        prova: req.body.prova,
        declarouVerdade: req.body.declarouVerdade
      });
      if (!validacao.valido || !validacao.dadosLimpos) {
        res.status(400).json({ erro: validacao.erro || "Dados da alega\xE7\xE3o inv\xE1lidos." });
        return;
      }
      const {
        tipo,
        nome,
        matricula,
        cpf,
        contato,
        chaveSolicitante,
        prova
      } = validacao.dadosLimpos;
      const clientId = sanitizarTexto(req.body.alegacaoId || "", 120);
      const alegacaoId = clientId && /^[a-zA-Z0-9_\-]+$/.test(clientId) ? clientId : `aleg_${Date.now()}_${gerarTokenAleatorioHex(4)}`;
      const resultado = await store.executarExclusivo(async (estado) => {
        const item = estado.itens.find((i) => i.id === itemId);
        if (!item) {
          return { status: 404, erro: "Objeto n\xE3o encontrado no acervo." };
        }
        if (item.status !== "aguardando") {
          return {
            status: 409,
            erro: "Este objeto j\xE1 foi devolvido e n\xE3o aceita novas alega\xE7\xF5es."
          };
        }
        const obterChaveExistente = (a) => a.chaveSolicitante || gerarChaveSolicitanteServidor({
          tipo: a.tipo,
          nome: a.nome,
          matricula: a.matricula,
          cpf: a.cpf
        });
        const jaExisteMesmoSolicitante = estado.alegacoes.some(
          (a) => a.itemId === itemId && obterChaveExistente(a) === chaveSolicitante
        );
        if (jaExisteMesmoSolicitante) {
          const erroDuplicado = tipo === "Aluno" ? "Esta matr\xEDcula j\xE1 registrou uma alega\xE7\xE3o para este objeto." : tipo === "P\xFAblico externo" ? "Este CPF j\xE1 registrou uma alega\xE7\xE3o para este objeto." : "J\xE1 existe uma alega\xE7\xE3o registrada com este nome e v\xEDnculo para este objeto.";
          return {
            status: 409,
            erro: erroDuplicado
          };
        }
        const agora = /* @__PURE__ */ new Date();
        const chaveHoraUtc = `${agora.getUTCFullYear()}-${agora.getUTCMonth()}-${agora.getUTCDate()}-${agora.getUTCHours()}`;
        let enviosNaHora = 0;
        for (const a of estado.alegacoes) {
          if (obterChaveExistente(a) !== chaveSolicitante) continue;
          const dt = new Date(a.criadoEm);
          if (Number.isNaN(dt.getTime())) continue;
          const h = `${dt.getUTCFullYear()}-${dt.getUTCMonth()}-${dt.getUTCDate()}-${dt.getUTCHours()}`;
          if (h === chaveHoraUtc) {
            enviosNaHora += 1;
          }
        }
        if (enviosNaHora >= 3) {
          const erroCota = tipo === "Aluno" ? "Limite de 3 alega\xE7\xF5es por matr\xEDcula por hora atingido. Tente novamente mais tarde." : tipo === "P\xFAblico externo" ? "Limite de 3 alega\xE7\xF5es por CPF por hora atingido. Tente novamente mais tarde." : "Limite de 3 alega\xE7\xF5es por solicitante por hora atingido. Tente novamente mais tarde.";
          return {
            status: 429,
            erro: erroCota
          };
        }
        const nova = {
          id: alegacaoId,
          itemId: item.id,
          codigoItem: item.codigo,
          nomeItem: sanitizarTexto(item.nome, 80) || "Objeto",
          tipo,
          nome,
          ...matricula ? { matricula } : {},
          ...cpf ? { cpf } : {},
          ...contato ? { contato } : {},
          chaveSolicitante,
          prova,
          criadoEm: agora.toISOString(),
          situacao: "pendente"
        };
        estado.alegacoes.unshift(nova);
        const atorMascarado = tipo === "Aluno" && matricula ? `mat-${matricula.slice(-4)}` : tipo === "P\xFAblico externo" && cpf ? `cpf-${cpf.replace(/\D/g, "").slice(-2)}` : tipo === "Servidor" ? "servidor-publico" : "terceirizado-publico";
        store.registrarAuditoria(estado, {
          acao: "ALEGACAO_PUBLICA_REGISTRADA",
          atorUid: "solicitante-publico",
          atorEmail: atorMascarado,
          atorPerfil: "publico",
          alvoTipo: "item",
          alvoId: item.codigo,
          detalhes: `Nova alega\xE7\xE3o p\xFAblica (${tipo}) recebida para ${item.codigo} (${item.nome}).`
        });
        return { status: 201, alegacao: nova };
      });
      if (resultado.status !== 201) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }
      res.status(201).json({
        alegacaoId: resultado.alegacao.id,
        itemId: resultado.alegacao.itemId,
        codigoItem: resultado.alegacao.codigoItem,
        temAlegacaoPendente: true
      });
    })
  );
  app.get(
    "/api/itens",
    exigirAutenticacao,
    asyncHandler(async (req, res) => {
      const perfil = req.usuario.perfil;
      const snapshot = await store.obterSnapshotAsync();
      const itens = snapshot.itens.map(
        (item) => projetarItemParaPerfil(item, perfil)
      );
      res.json({ itens });
    })
  );
  app.post(
    "/api/itens",
    exigirAutenticacao,
    limitadorEscrita,
    asyncHandler(async (req, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: "Corpo da requisi\xE7\xE3o inv\xE1lido." });
        return;
      }
      const usuario = req.usuario;
      const body = req.body;
      const nome = sanitizarTexto(body.nome, 60);
      const descricao = sanitizarTexto(body.descricao, 200);
      const local = body.local;
      const localOutro = sanitizarTexto(body.localOutro || "", 80);
      const sala = sanitizarTexto(body.sala || "", 30);
      const turno = body.turno;
      const dataAchado = sanitizarTexto(body.dataAchado || "", 10);
      const encontradoPor = sanitizarTexto(body.encontradoPor || "", 80);
      const encontradoPorTipo = body.encontradoPorTipo;
      const encontradoPorMatriculaBruta = sanitizarTexto(
        body.encontradoPorMatricula || "",
        30
      );
      if (!nome) {
        res.status(400).json({ erro: "Informe o nome do objeto." });
        return;
      }
      if (!LOCAIS_OPCOES.includes(local)) {
        res.status(400).json({ erro: "Selecione o local onde o objeto foi encontrado." });
        return;
      }
      if (local === "Outro" && !localOutro) {
        res.status(400).json({ erro: "Digite onde o objeto foi encontrado." });
        return;
      }
      if (!parseDataLocalISO(dataAchado)) {
        res.status(400).json({ erro: "Informe uma data v\xE1lida." });
        return;
      }
      if (!TURNOS_OPCOES.includes(turno)) {
        res.status(400).json({ erro: "Selecione o turno." });
        return;
      }
      if (!VINCULOS_ENCONTRADO_POR.includes(encontradoPorTipo)) {
        res.status(400).json({
          erro: "Selecione o v\xEDnculo de quem encontrou (Aluno, Servidor ou Terceirizado)."
        });
        return;
      }
      let encontradoPorMatricula;
      if (encontradoPorTipo === "Aluno" && encontradoPorMatriculaBruta) {
        const matRes = validarMatricula(encontradoPorMatriculaBruta);
        if (!matRes.valido) {
          res.status(400).json({ erro: matRes.erro });
          return;
        }
        encontradoPorMatricula = matRes.matriculaLimpa;
      }
      const fotoRes = sanitizarFotoUrlServidor(body.fotoUrl);
      if (!fotoRes.valido) {
        res.status(400).json({ erro: fotoRes.erro });
        return;
      }
      const novoItem = await store.executarExclusivo(async (estado) => {
        const { codigo, proximoNumero } = gerarProximoCodigoServidor(
          estado.itens,
          estado.contadorItens
        );
        const responsavel = sanitizarTexto(
          usuario.nome || obterIdentificadorConta(usuario),
          120
        );
        const novo = {
          id: `item-${Date.now()}-${proximoNumero}`,
          codigo,
          nome,
          descricao,
          local,
          ...local === "Outro" && localOutro ? { localOutro } : {},
          sala,
          turno,
          dataAchado,
          status: "aguardando",
          ...fotoRes.url ? { fotoUrl: fotoRes.url } : {},
          campus: CAMPUS_ID,
          ...encontradoPor ? { encontradoPor } : {},
          encontradoPorTipo,
          ...encontradoPorMatricula ? { encontradoPorMatricula } : {},
          registradoPor: responsavel,
          registradoPorUid: usuario.uid,
          criadoEm: (/* @__PURE__ */ new Date()).toISOString()
        };
        estado.itens.unshift(novo);
        estado.contadorItens = proximoNumero;
        store.registrarAuditoria(estado, {
          acao: "ITEM_REGISTRADO",
          atorUid: usuario.uid,
          atorEmail: obterIdentificadorConta(usuario),
          atorPerfil: usuario.perfil,
          alvoTipo: "item",
          alvoId: novo.codigo,
          detalhes: `Objeto "${novo.nome}" registrado no cat\xE1logo (${novo.local}).`
        });
        return novo;
      });
      res.status(201).json({
        item: projetarItemParaPerfil(novoItem, usuario.perfil)
      });
    })
  );
  app.post(
    "/api/itens/:id/devolver",
    exigirAutenticacao,
    limitadorEscrita,
    asyncHandler(async (req, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: "Corpo da requisi\xE7\xE3o inv\xE1lido." });
        return;
      }
      const usuario = req.usuario;
      const itemId = limparParametroId(req.params.id);
      const body = req.body;
      const donoTipo = body.donoTipo;
      const donoNome = sanitizarTexto(body.donoNome, 80);
      if (!VINCULOS_DONO.includes(donoTipo)) {
        res.status(400).json({
          erro: "Selecione se o dono \xE9 Aluno, Servidor, Terceirizado ou P\xFAblico externo."
        });
        return;
      }
      if (!donoNome) {
        res.status(400).json({
          erro: "Informe o nome completo de quem est\xE1 retirando o objeto."
        });
        return;
      }
      let donoMatricula;
      let donoCpf;
      let donoContato;
      if (donoTipo === "Aluno") {
        const matRes = validarMatricula(body.donoMatricula);
        if (!matRes.valido) {
          res.status(400).json({ erro: matRes.erro });
          return;
        }
        donoMatricula = matRes.matriculaLimpa;
      } else if (donoTipo === "P\xFAblico externo") {
        const cpfRes = validarCpf(body.donoCpf);
        if (!cpfRes.valido) {
          res.status(400).json({ erro: cpfRes.erro });
          return;
        }
        donoCpf = cpfRes.cpfFormatado;
        const contatoRes = validarContatoExterno(body.donoContato);
        if (!contatoRes.valido) {
          res.status(400).json({ erro: contatoRes.erro });
          return;
        }
        donoContato = contatoRes.contatoLimpo;
      }
      const resultado = await store.executarExclusivo(async (estado) => {
        const idx = estado.itens.findIndex((i) => i.id === itemId);
        if (idx === -1) {
          return { status: 404, erro: "Objeto n\xE3o encontrado." };
        }
        const alvo = estado.itens[idx];
        if (alvo.status === "devolvido") {
          return {
            status: 409,
            erro: "Este objeto j\xE1 foi devolvido e n\xE3o pode ser alterado."
          };
        }
        const responsavel = sanitizarTexto(
          usuario.nome || obterIdentificadorConta(usuario),
          120
        );
        const agoraIso = (/* @__PURE__ */ new Date()).toISOString();
        const atualizado = {
          ...alvo,
          status: "devolvido",
          donoTipo,
          donoNome,
          ...donoMatricula ? { donoMatricula } : {},
          ...donoCpf ? { donoCpf } : {},
          ...donoContato ? { donoContato } : {},
          devolvidoEm: agoraIso,
          devolvidoPor: responsavel,
          devolvidoPorUid: usuario.uid
        };
        estado.itens[idx] = atualizado;
        for (const aleg of estado.alegacoes) {
          if (aleg.itemId === atualizado.id && aleg.situacao === "pendente") {
            aleg.situacao = "encerrada";
            aleg.analisadaPor = responsavel;
            aleg.analisadaEm = agoraIso;
          }
        }
        store.registrarAuditoria(estado, {
          acao: "ITEM_DEVOLVIDO",
          atorUid: usuario.uid,
          atorEmail: obterIdentificadorConta(usuario),
          atorPerfil: usuario.perfil,
          alvoTipo: "item",
          alvoId: atualizado.codigo,
          detalhes: `Devolu\xE7\xE3o registrada para ${atualizado.donoNome} (${atualizado.donoTipo}).`
        });
        return { status: 200, item: atualizado };
      });
      if (resultado.status !== 200) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }
      res.json({
        item: projetarItemParaPerfil(resultado.item, usuario.perfil)
      });
    })
  );
  const manipularEdicaoItem = asyncHandler(
    async (req, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: "Corpo da requisi\xE7\xE3o inv\xE1lido." });
        return;
      }
      const usuarioAtual = req.usuario;
      const itemId = limparParametroId(req.params.id);
      const body = req.body;
      const senhaAtual = typeof body.senhaAtual === "string" ? body.senhaAtual : "";
      if (!itemId) {
        res.status(400).json({ erro: "Identificador do objeto inv\xE1lido." });
        return;
      }
      if (!senhaAtual || senhaAtual.length > 128) {
        res.status(400).json({
          erro: "Informe sua senha para confirmar as altera\xE7\xF5es."
        });
        return;
      }
      const resultado = await store.executarExclusivo(async (estado) => {
        const conta = estado.usuarios.find(
          (u) => u.uid === usuarioAtual.uid && !u.arquivado
        );
        if (!conta) {
          return { status: 404, erro: "Conta n\xE3o encontrada." };
        }
        const expCheck = verificarExpiracaoUsuarioServidor(conta);
        if (expCheck.bloqueado) {
          return {
            status: 403,
            erro: expCheck.mensagem || "Acesso bloqueado."
          };
        }
        const idx = estado.itens.findIndex((i) => i.id === itemId);
        if (idx === -1) {
          return { status: 404, erro: "Objeto n\xE3o encontrado." };
        }
        const alvo = estado.itens[idx];
        if (!podeEditarItemServidor(conta, alvo)) {
          return {
            status: 403,
            erro: "Apenas administradores ou quem registrou o objeto podem edit\xE1-lo."
          };
        }
        if (!conta.senhaHash) {
          return {
            status: 400,
            erro: "Sua conta n\xE3o possui senha configurada para confirmar altera\xE7\xF5es."
          };
        }
        const senhaConfere = await verificarHashSenhaServidor(
          senhaAtual,
          conta.senhaHash
        );
        if (!senhaConfere) {
          store.registrarAuditoria(estado, {
            acao: "ITEM_EDICAO_SENHA_INVALIDA",
            atorUid: conta.uid,
            atorEmail: obterIdentificadorConta(conta),
            atorPerfil: conta.perfil,
            alvoTipo: "item",
            alvoId: alvo.codigo,
            detalhes: `Tentativa de edi\xE7\xE3o do objeto "${alvo.nome}" (${alvo.codigo}) bloqueada por senha incorreta.`
          });
          return {
            status: 400,
            erro: "SENHA INCORRETA. AS ALTERA\xC7\xD5ES N\xC3O FORAM SALVAS."
          };
        }
        const nome = sanitizarTexto(body.nome, 60);
        const descricao = sanitizarTexto(body.descricao, 200);
        const local = body.local;
        const localOutro = sanitizarTexto(body.localOutro || "", 80);
        const sala = sanitizarTexto(body.sala || "", 30);
        const turno = body.turno;
        const dataAchado = sanitizarTexto(body.dataAchado || "", 10);
        const encontradoPor = sanitizarTexto(body.encontradoPor || "", 80);
        const encontradoPorTipo = body.encontradoPorTipo;
        const manterEncontradoPorMatricula = body.manterEncontradoPorMatricula === true;
        const encontradoPorMatriculaBruta = sanitizarTexto(
          body.encontradoPorMatricula || "",
          30
        );
        const removerFoto = body.removerFoto === true;
        const enviouNovaFoto = typeof body.fotoUrl === "string" && body.fotoUrl.trim() !== "";
        const atualizadoEmEsperado = sanitizarTexto(
          body.atualizadoEmEsperado || "",
          64
        );
        if (!nome) {
          return { status: 400, erro: "Informe o nome do objeto." };
        }
        if (!LOCAIS_OPCOES.includes(local)) {
          return {
            status: 400,
            erro: "Selecione o local onde o objeto foi encontrado."
          };
        }
        if (local === "Outro" && !localOutro) {
          return {
            status: 400,
            erro: "Digite onde o objeto foi encontrado."
          };
        }
        if (!parseDataLocalISO(dataAchado)) {
          return { status: 400, erro: "Informe uma data v\xE1lida." };
        }
        if (!TURNOS_OPCOES.includes(turno)) {
          return { status: 400, erro: "Selecione o turno." };
        }
        if (!VINCULOS_ENCONTRADO_POR.includes(encontradoPorTipo)) {
          return {
            status: 400,
            erro: "Selecione o v\xEDnculo de quem encontrou (Aluno, Servidor ou Terceirizado)."
          };
        }
        if (!podeEditarDataAchadoServidor(conta.perfil) && dataAchado !== alvo.dataAchado) {
          return {
            status: 403,
            erro: "Somente administradores podem alterar a data do achado ap\xF3s o cadastro."
          };
        }
        let matriculaNovaExplicitamente;
        if (encontradoPorTipo === "Aluno" && !manterEncontradoPorMatricula && encontradoPorMatriculaBruta && !encontradoPorMatriculaBruta.includes("\u2022")) {
          const matRes = validarMatricula(encontradoPorMatriculaBruta);
          if (!matRes.valido) {
            return {
              status: 400,
              erro: matRes.erro || "Use apenas n\xFAmeros, de 5 a 15 d\xEDgitos."
            };
          }
          matriculaNovaExplicitamente = matRes.matriculaLimpa;
        }
        let novaFotoUrlValidada;
        if (!removerFoto && enviouNovaFoto) {
          const fotoRes = sanitizarFotoUrlServidor(body.fotoUrl);
          if (!fotoRes.valido) {
            return {
              status: 400,
              erro: fotoRes.erro || "Formato de imagem inv\xE1lido."
            };
          }
          novaFotoUrlValidada = fotoRes.url;
        }
        const versaoAtual = obterVersaoConcorrenciaItemServidor(alvo);
        if (atualizadoEmEsperado && atualizadoEmEsperado !== versaoAtual) {
          return {
            status: 409,
            erro: "Este objeto foi modificado por outro usu\xE1rio. Atualize os dados antes de salvar suas altera\xE7\xF5es."
          };
        }
        let encontradoPorMatriculaFinal;
        if (encontradoPorTipo === "Aluno") {
          if (manterEncontradoPorMatricula || body.encontradoPorMatricula === void 0 && alvo.encontradoPorTipo === "Aluno" || encontradoPorMatriculaBruta.includes("\u2022") && conta.perfil === "bolsista") {
            encontradoPorMatriculaFinal = alvo.encontradoPorMatricula;
          } else {
            encontradoPorMatriculaFinal = matriculaNovaExplicitamente;
          }
        }
        const fotoFinal = removerFoto ? void 0 : novaFotoUrlValidada ?? alvo.fotoUrl;
        const agoraIso = (/* @__PURE__ */ new Date()).toISOString();
        const responsavel = sanitizarTexto(
          conta.nome || obterIdentificadorConta(conta),
          120
        );
        const atualizadoSemMeta = {
          ...alvo,
          nome,
          descricao,
          local,
          sala,
          turno,
          dataAchado,
          encontradoPorTipo
        };
        if (local === "Outro" && localOutro) {
          atualizadoSemMeta.localOutro = localOutro;
        } else {
          delete atualizadoSemMeta.localOutro;
        }
        if (encontradoPor) {
          atualizadoSemMeta.encontradoPor = encontradoPor;
        } else {
          delete atualizadoSemMeta.encontradoPor;
        }
        if (encontradoPorMatriculaFinal) {
          atualizadoSemMeta.encontradoPorMatricula = encontradoPorMatriculaFinal;
        } else {
          delete atualizadoSemMeta.encontradoPorMatricula;
        }
        if (fotoFinal) {
          atualizadoSemMeta.fotoUrl = fotoFinal;
        } else {
          delete atualizadoSemMeta.fotoUrl;
        }
        const alteracoes = calcularAlteracoesItemServidor(
          alvo,
          atualizadoSemMeta
        );
        if (alteracoes.length === 0) {
          return {
            status: 200,
            item: alvo,
            alteracoes: []
          };
        }
        const atualizado = {
          ...atualizadoSemMeta,
          atualizadoEm: agoraIso,
          atualizadoPor: responsavel,
          atualizadoPorUid: conta.uid
        };
        estado.itens[idx] = atualizado;
        if (alvo.nome !== atualizado.nome) {
          for (const aleg of estado.alegacoes) {
            if (aleg.itemId === atualizado.id && aleg.situacao === "pendente") {
              aleg.nomeItem = atualizado.nome;
            }
          }
        }
        const resumoCampos = alteracoes.map((a) => a.rotulo).join(", ");
        store.registrarAuditoria(estado, {
          acao: "ITEM_EDITADO",
          atorUid: conta.uid,
          atorEmail: obterIdentificadorConta(conta),
          atorPerfil: conta.perfil,
          alvoTipo: "item",
          alvoId: atualizado.codigo,
          detalhes: `Objeto "${atualizado.nome}" (${atualizado.codigo}) atualizado por ${responsavel}. Campos alterados: ${resumoCampos}.`,
          alteracoes
        });
        return {
          status: 200,
          item: atualizado,
          alteracoes
        };
      });
      if (resultado.status !== 200) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }
      res.json({
        ok: true,
        mensagem: "OBJETO ATUALIZADO COM SUCESSO.",
        item: projetarItemParaPerfil(resultado.item, usuarioAtual.perfil),
        alteracoes: projetarAlteracoesHistoricoParaPerfil(
          resultado.alteracoes,
          usuarioAtual.perfil
        ) || []
      });
    }
  );
  app.patch(
    "/api/itens/:id",
    exigirAutenticacao,
    limitadorEdicaoItem,
    manipularEdicaoItem
  );
  app.put(
    "/api/itens/:id",
    exigirAutenticacao,
    limitadorEdicaoItem,
    manipularEdicaoItem
  );
  app.get(
    "/api/itens/:id/historico",
    exigirAutenticacao,
    asyncHandler(async (req, res) => {
      const usuarioAtual = req.usuario;
      const itemId = limparParametroId(req.params.id);
      if (!itemId) {
        res.status(400).json({ erro: "Identificador do objeto inv\xE1lido." });
        return;
      }
      const snapshot = await store.obterSnapshotAsync();
      const alvo = snapshot.itens.find((i) => i.id === itemId);
      if (!alvo) {
        res.status(404).json({ erro: "Objeto n\xE3o encontrado." });
        return;
      }
      if (!podeEditarItemServidor(usuarioAtual, alvo)) {
        res.status(403).json({
          erro: "Voc\xEA n\xE3o tem permiss\xE3o para consultar o hist\xF3rico deste objeto."
        });
        return;
      }
      const usuariosPorUid = new Map(
        snapshot.usuarios.map((u) => [u.uid, u])
      );
      const acoesVisiveis = /* @__PURE__ */ new Set([
        "ITEM_EDITADO",
        "ITEM_REGISTRADO",
        "ITEM_DEVOLVIDO"
      ]);
      const eventosItem = await store.obterHistoricoItemAsync(alvo.codigo);
      const historico = eventosItem.filter((ev) => acoesVisiveis.has(ev.acao)).map((ev) => {
        const atorConta = usuariosPorUid.get(ev.atorUid);
        const atorIdentificador = usuarioAtual.perfil === "superadmin" || usuarioAtual.perfil === "admin" ? ev.atorEmail : atorConta ? mascararIdentificadorUsuario(atorConta) : "usu\xE1rio autorizado";
        return {
          id: ev.id,
          criadoEm: ev.criadoEm,
          acao: ev.acao,
          ...atorConta?.nome ? { atorNome: atorConta.nome } : {},
          atorIdentificador,
          atorPerfil: ev.atorPerfil,
          codigoItem: ev.alvoId,
          detalhes: ev.detalhes,
          ...ev.alteracoes ? {
            alteracoes: projetarAlteracoesHistoricoParaPerfil(
              ev.alteracoes,
              usuarioAtual.perfil
            )
          } : {}
        };
      });
      res.json({ historico });
    })
  );
  app.delete(
    "/api/itens/:id",
    exigirAutenticacao,
    limitadorExclusaoItem,
    asyncHandler(async (req, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: "Corpo da requisi\xE7\xE3o inv\xE1lido." });
        return;
      }
      const usuarioAtual = req.usuario;
      const itemId = limparParametroId(req.params.id);
      const senhaAtual = typeof req.body.senhaAtual === "string" ? req.body.senhaAtual : "";
      if (!itemId) {
        res.status(400).json({ erro: "Identificador do objeto inv\xE1lido." });
        return;
      }
      if (!senhaAtual || senhaAtual.length > 128) {
        res.status(400).json({
          erro: "Informe a senha do seu perfil para confirmar a exclus\xE3o do objeto."
        });
        return;
      }
      const resultado = await store.executarExclusivo(async (estado) => {
        const idx = estado.itens.findIndex((i) => i.id === itemId);
        if (idx === -1) {
          return { status: 404, erro: "Objeto n\xE3o encontrado." };
        }
        const alvo = estado.itens[idx];
        const conta = estado.usuarios.find(
          (u) => u.uid === usuarioAtual.uid && !u.arquivado
        );
        if (!conta) {
          return { status: 404, erro: "Conta n\xE3o encontrada." };
        }
        const podeExcluir = conta.perfil === "superadmin" || conta.perfil === "admin" || Boolean(alvo.registradoPorUid) && alvo.registradoPorUid === conta.uid;
        if (!podeExcluir) {
          return {
            status: 403,
            erro: "Apenas administradores ou quem registrou o objeto podem exclu\xED-lo do acervo."
          };
        }
        if (!conta.senhaHash) {
          return {
            status: 400,
            erro: "Sua conta n\xE3o possui senha configurada para confirmar exclus\xF5es."
          };
        }
        const senhaConfere = await verificarHashSenhaServidor(
          senhaAtual,
          conta.senhaHash
        );
        if (!senhaConfere) {
          store.registrarAuditoria(estado, {
            acao: "ITEM_EXCLUSAO_SENHA_INVALIDA",
            atorUid: conta.uid,
            atorEmail: obterIdentificadorConta(conta),
            atorPerfil: conta.perfil,
            alvoTipo: "item",
            alvoId: alvo.codigo,
            detalhes: `Tentativa de exclus\xE3o do objeto "${alvo.nome}" bloqueada por senha incorreta.`
          });
          return {
            status: 400,
            erro: "A senha do perfil informada est\xE1 incorreta."
          };
        }
        estado.itens.splice(idx, 1);
        const agoraExclusaoIso = (/* @__PURE__ */ new Date()).toISOString();
        const responsavelExclusao = sanitizarTexto(
          conta.nome || obterIdentificadorConta(conta),
          120
        );
        for (const aleg of estado.alegacoes) {
          if (aleg.itemId === alvo.id && aleg.situacao === "pendente") {
            aleg.situacao = "encerrada";
            aleg.analisadaPor = responsavelExclusao;
            aleg.analisadaEm = agoraExclusaoIso;
          }
        }
        store.registrarAuditoria(estado, {
          acao: "ITEM_EXCLUIDO",
          atorUid: conta.uid,
          atorEmail: obterIdentificadorConta(conta),
          atorPerfil: conta.perfil,
          alvoTipo: "item",
          alvoId: alvo.codigo,
          detalhes: `Objeto "${alvo.nome}" (${alvo.codigo}) exclu\xEDdo do acervo mediante confirma\xE7\xE3o de senha do perfil.`
        });
        return {
          status: 200,
          id: alvo.id,
          codigo: alvo.codigo,
          nome: alvo.nome
        };
      });
      if (resultado.status !== 200) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }
      res.json({
        ok: true,
        id: resultado.id,
        codigo: resultado.codigo,
        nome: resultado.nome
      });
    })
  );
  app.post(
    "/api/auditoria/exportacao",
    exigirAutenticacao,
    limitadorEscrita,
    asyncHandler(async (req, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: "Corpo da requisi\xE7\xE3o inv\xE1lido." });
        return;
      }
      const usuario = req.usuario;
      const formato = sanitizarTexto(req.body.formato, 16).toUpperCase();
      if (!FORMATOS_EXPORTACAO_PERMITIDOS.has(formato)) {
        res.status(400).json({ erro: "Formato de exporta\xE7\xE3o inv\xE1lido." });
        return;
      }
      const quantidadeBruta = Number(req.body.quantidadeItens);
      const quantidade = Number.isFinite(quantidadeBruta) && quantidadeBruta >= 0 ? Math.min(1e4, Math.floor(quantidadeBruta)) : 0;
      await store.executarExclusivo(async (estado) => {
        store.registrarAuditoria(estado, {
          acao: "EXPORTACAO_RELATORIO",
          atorUid: usuario.uid,
          atorEmail: obterIdentificadorConta(usuario),
          atorPerfil: usuario.perfil,
          alvoTipo: "relatorio",
          alvoId: formato,
          detalhes: `Exporta\xE7\xE3o no formato ${formato} com ${quantidade} registro(s).`
        });
      });
      res.json({ ok: true });
    })
  );
  app.get(
    "/api/usuarios",
    exigirAutenticacao,
    exigirAdmin,
    asyncHandler(async (_req, res) => {
      const snapshot = await store.obterSnapshotAsync();
      const lista = snapshot.usuarios.filter((u) => !u.arquivado).map(serializarUsuarioAdmin).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
      res.json({ usuarios: lista });
    })
  );
  app.post(
    "/api/usuarios",
    exigirAutenticacao,
    exigirAdmin,
    limitadorEscrita,
    asyncHandler(async (req, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: "Corpo da requisi\xE7\xE3o inv\xE1lido." });
        return;
      }
      const ator = req.usuario;
      const body = req.body;
      const nome = sanitizarTexto(body.nome, 80);
      const funcao = sanitizarTexto(body.funcao ?? "", 80);
      const perfil = body.perfil;
      const senha = typeof body.senha === "string" ? body.senha : "";
      if (!nome) {
        res.status(400).json({ erro: "Informe o nome completo do usu\xE1rio." });
        return;
      }
      if (perfil !== "admin" && perfil !== "bolsista") {
        res.status(400).json({ erro: "Perfil solicitado inv\xE1lido." });
        return;
      }
      if (!podeCriarPerfilServidor(ator.perfil, perfil)) {
        res.status(403).json({
          erro: "Apenas o Administrador Geral pode cadastrar novos administradores."
        });
        return;
      }
      let matriculaLimpa;
      let cpfFormatado;
      let acessoValidoAte = null;
      if (perfil === "admin") {
        const matRes = validarMatricula(body.matricula);
        if (!matRes.valido) {
          res.status(400).json({
            erro: matRes.erro || "Informe a matr\xEDcula de servidor (5 a 15 d\xEDgitos num\xE9ricos)."
          });
          return;
        }
        matriculaLimpa = matRes.matriculaLimpa;
      } else {
        const cpfRes = validarCpf(body.cpf);
        if (!cpfRes.valido) {
          res.status(400).json({
            erro: cpfRes.erro || "Informe um CPF v\xE1lido com 11 d\xEDgitos."
          });
          return;
        }
        cpfFormatado = cpfRes.cpfFormatado;
        const dataLimpa = sanitizarTexto(body.acessoValidoAte || "", 10);
        if (!parseDataLocalISO(dataLimpa)) {
          res.status(400).json({
            erro: 'Informe uma data v\xE1lida em "Acesso v\xE1lido at\xE9" para o bolsista.'
          });
          return;
        }
        if (dataLimpa < obterDataHojeISO()) {
          res.status(400).json({
            erro: "A data de validade do bolsista n\xE3o pode ser anterior a hoje."
          });
          return;
        }
        acessoValidoAte = dataLimpa;
      }
      if (senha.length > 0) {
        const forca = validarForcaSenha(senha);
        if (!forca.valido) {
          res.status(400).json({ erro: forca.erro });
          return;
        }
      }
      const digitoChave = perfil === "admin" ? matriculaLimpa : cpfFormatado.replace(/\D/g, "");
      const resultado = await store.executarExclusivo(async (estado) => {
        const duplicado = estado.usuarios.some(
          (u) => !u.arquivado && ((u.matricula || "") === digitoChave || (u.cpf || "").replace(/\D/g, "") === digitoChave)
        );
        if (duplicado) {
          return {
            status: 409,
            erro: perfil === "admin" ? "J\xE1 existe um usu\xE1rio cadastrado com esta matr\xEDcula." : "J\xE1 existe um usu\xE1rio cadastrado com este CPF."
          };
        }
        const agoraIso = (/* @__PURE__ */ new Date()).toISOString();
        const uid = `usr-${gerarTokenAleatorioHex(8)}`;
        const senhaHash = senha ? await gerarHashSenhaServidor(senha) : "";
        const identificador = perfil === "admin" ? matriculaLimpa : cpfFormatado;
        const novo = {
          id: perfil === "admin" ? `matricula-${matriculaLimpa}` : `cpf-${digitoChave}`,
          uid,
          nome,
          ...funcao ? { funcao } : {},
          email: "",
          ...matriculaLimpa ? { matricula: matriculaLimpa } : {},
          ...cpfFormatado ? { cpf: cpfFormatado } : {},
          identificadorLogin: identificador,
          perfil,
          ativo: true,
          arquivado: false,
          pendenteAprovacao: false,
          acessoValidoAte,
          criadoPor: obterIdentificadorConta(ator),
          criadoEm: agoraIso,
          atualizadoEm: agoraIso,
          senhaHash
        };
        estado.usuarios.push(novo);
        let activationToken;
        if (!senhaHash) {
          activationToken = gerarTokenAleatorioHex(24);
          estado.resetTokens.push({
            tokenHash: hashSha256Hex(activationToken),
            uid: novo.uid,
            email: identificador,
            tipo: "ativacao",
            expiraEm: Date.now() + DURACAO_ATIVACAO_MS,
            usado: false
          });
        }
        store.registrarAuditoria(estado, {
          acao: "USUARIO_CADASTRADO",
          atorUid: ator.uid,
          atorEmail: obterIdentificadorConta(ator),
          atorPerfil: ator.perfil,
          alvoTipo: "usuario",
          alvoId: novo.uid,
          detalhes: `Conta ${novo.perfil} criada (${identificador})${activationToken ? " (link de ativa\xE7\xE3o gerado)" : ""}.`
        });
        return {
          status: 201,
          usuario: serializarUsuarioAdmin(novo),
          activationToken
        };
      });
      if (resultado.status !== 201) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }
      res.status(201).json({
        usuario: resultado.usuario,
        ...resultado.activationToken ? { activationToken: resultado.activationToken } : {}
      });
    })
  );
  app.post(
    "/api/usuarios/:id/gerar-link-redefinicao",
    exigirAutenticacao,
    exigirAdmin,
    limitadorEscrita,
    asyncHandler(async (req, res) => {
      const ator = req.usuario;
      const alvoId = limparParametroId(req.params.id);
      const resultado = await store.executarExclusivo(async (estado) => {
        const alvo = estado.usuarios.find(
          (u) => !u.arquivado && (u.id === alvoId || u.uid === alvoId)
        );
        if (!alvo) {
          return { status: 404, erro: "Usu\xE1rio n\xE3o encontrado." };
        }
        if (!podeGerenciarUsuarioServidor(ator.perfil, alvo.perfil)) {
          return {
            status: 403,
            erro: "Voc\xEA n\xE3o tem permiss\xE3o para gerar link para este usu\xE1rio."
          };
        }
        const tokenBruto = gerarTokenAleatorioHex(24);
        const agoraMs = Date.now();
        estado.resetTokens = estado.resetTokens.filter(
          (t) => !t.usado && t.expiraEm > agoraMs && t.uid !== alvo.uid
        );
        const identAlvo = obterIdentificadorConta(alvo);
        estado.resetTokens.push({
          tokenHash: hashSha256Hex(tokenBruto),
          uid: alvo.uid,
          email: identAlvo,
          tipo: "redefinicao",
          expiraEm: agoraMs + DURACAO_RESET_MS * 2,
          usado: false
        });
        store.registrarAuditoria(estado, {
          acao: "LINK_REDEFINICAO_GERADO",
          atorUid: ator.uid,
          atorEmail: obterIdentificadorConta(ator),
          atorPerfil: ator.perfil,
          alvoTipo: "usuario",
          alvoId: alvo.uid,
          detalhes: `Link tempor\xE1rio de defini\xE7\xE3o/redefini\xE7\xE3o de senha gerado para ${identAlvo}.`
        });
        return { status: 200, resetToken: tokenBruto };
      });
      if (resultado.status !== 200) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }
      res.json({ resetToken: resultado.resetToken });
    })
  );
  app.patch(
    "/api/usuarios/:id/validade",
    exigirAutenticacao,
    exigirAdmin,
    limitadorEscrita,
    asyncHandler(async (req, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: "Corpo da requisi\xE7\xE3o inv\xE1lido." });
        return;
      }
      const ator = req.usuario;
      const alvoId = limparParametroId(req.params.id);
      const novaDataISO = sanitizarTexto(req.body.acessoValidoAte || "", 10);
      const aprovar = req.body.aprovar === true;
      if (!parseDataLocalISO(novaDataISO)) {
        res.status(400).json({ erro: "Informe uma data v\xE1lida." });
        return;
      }
      if (novaDataISO < obterDataHojeISO()) {
        res.status(400).json({
          erro: "A data de validade do bolsista n\xE3o pode ser anterior a hoje."
        });
        return;
      }
      const resultado = await store.executarExclusivo(async (estado) => {
        const alvo = estado.usuarios.find(
          (u) => !u.arquivado && (u.id === alvoId || u.uid === alvoId)
        );
        if (!alvo) {
          return { status: 404, erro: "Usu\xE1rio n\xE3o encontrado." };
        }
        if (!podeGerenciarUsuarioServidor(ator.perfil, alvo.perfil)) {
          return {
            status: 403,
            erro: "Voc\xEA n\xE3o tem permiss\xE3o para alterar este usu\xE1rio."
          };
        }
        if (alvo.perfil !== "bolsista") {
          return {
            status: 400,
            erro: "Somente bolsistas possuem data de validade."
          };
        }
        alvo.acessoValidoAte = novaDataISO;
        if (aprovar) {
          alvo.ativo = true;
          alvo.pendenteAprovacao = false;
        }
        alvo.atualizadoEm = (/* @__PURE__ */ new Date()).toISOString();
        store.registrarAuditoria(estado, {
          acao: aprovar ? "BOLSISTA_APROVADO_VALIDADE" : "VALIDADE_BOLSISTA_ATUALIZADA",
          atorUid: ator.uid,
          atorEmail: obterIdentificadorConta(ator),
          atorPerfil: ator.perfil,
          alvoTipo: "usuario",
          alvoId: alvo.uid,
          detalhes: `Validade de ${obterIdentificadorConta(alvo)} definida at\xE9 ${novaDataISO}${aprovar ? " (acesso aprovado e ativado)" : ""}.`
        });
        return {
          status: 200,
          usuario: serializarUsuarioAdmin(alvo)
        };
      });
      if (resultado.status !== 200) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }
      res.json({ usuario: resultado.usuario });
    })
  );
  app.patch(
    "/api/usuarios/:id/ativo",
    exigirAutenticacao,
    exigirAdmin,
    limitadorEscrita,
    asyncHandler(async (req, res) => {
      if (!ehObjetoJson(req.body) || typeof req.body.ativo !== "boolean") {
        res.status(400).json({ erro: 'Informe o estado booleano "ativo".' });
        return;
      }
      const ator = req.usuario;
      const alvoId = limparParametroId(req.params.id);
      const ativo = req.body.ativo;
      const resultado = await store.executarExclusivo(async (estado) => {
        const alvo = estado.usuarios.find(
          (u) => !u.arquivado && (u.id === alvoId || u.uid === alvoId)
        );
        if (!alvo) {
          return { status: 404, erro: "Usu\xE1rio n\xE3o encontrado." };
        }
        if (alvo.uid === ator.uid) {
          return {
            status: 403,
            erro: "Voc\xEA n\xE3o pode alterar o estado da pr\xF3pria conta."
          };
        }
        if (!podeGerenciarUsuarioServidor(ator.perfil, alvo.perfil)) {
          return {
            status: 403,
            erro: "Este usu\xE1rio n\xE3o pode ser alterado."
          };
        }
        if (ativo && alvo.perfil === "bolsista") {
          if (!alvo.acessoValidoAte || !parseDataLocalISO(alvo.acessoValidoAte) || alvo.acessoValidoAte < obterDataHojeISO()) {
            return {
              status: 400,
              erro: "Defina uma data de validade vigente para ativar este bolsista."
            };
          }
        }
        alvo.ativo = ativo;
        if (ativo) {
          alvo.pendenteAprovacao = false;
        } else {
          for (const s of estado.sessoes) {
            if (s.uid === alvo.uid) s.revogada = true;
          }
        }
        alvo.atualizadoEm = (/* @__PURE__ */ new Date()).toISOString();
        store.registrarAuditoria(estado, {
          acao: ativo ? "USUARIO_ATIVADO" : "USUARIO_DESATIVADO",
          atorUid: ator.uid,
          atorEmail: obterIdentificadorConta(ator),
          atorPerfil: ator.perfil,
          alvoTipo: "usuario",
          alvoId: alvo.uid,
          detalhes: `Conta ${obterIdentificadorConta(alvo)} ${ativo ? "ativada/aprovada" : "desativada com revoga\xE7\xE3o de sess\xF5es"}.`
        });
        return {
          status: 200,
          usuario: serializarUsuarioAdmin(alvo)
        };
      });
      if (resultado.status !== 200) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }
      res.json({ usuario: resultado.usuario });
    })
  );
  app.delete(
    "/api/usuarios/:id",
    exigirAutenticacao,
    exigirAdmin,
    limitadorEscrita,
    asyncHandler(async (req, res) => {
      const ator = req.usuario;
      const alvoId = limparParametroId(req.params.id);
      const resultado = await store.executarExclusivo(async (estado) => {
        const alvo = estado.usuarios.find(
          (u) => !u.arquivado && (u.id === alvoId || u.uid === alvoId)
        );
        if (!alvo) {
          return { status: 404, erro: "Usu\xE1rio n\xE3o encontrado." };
        }
        if (alvo.uid === ator.uid) {
          return {
            status: 403,
            erro: "Voc\xEA n\xE3o pode arquivar a pr\xF3pria conta."
          };
        }
        if (!podeGerenciarUsuarioServidor(ator.perfil, alvo.perfil)) {
          return {
            status: 403,
            erro: "Este usu\xE1rio n\xE3o pode ser arquivado."
          };
        }
        const agoraIso = (/* @__PURE__ */ new Date()).toISOString();
        alvo.arquivado = true;
        alvo.ativo = false;
        alvo.arquivadoEm = agoraIso;
        alvo.arquivadoPor = obterIdentificadorConta(ator);
        alvo.atualizadoEm = agoraIso;
        for (const s of estado.sessoes) {
          if (s.uid === alvo.uid) s.revogada = true;
        }
        for (const t of estado.resetTokens) {
          if (t.uid === alvo.uid) t.usado = true;
        }
        store.registrarAuditoria(estado, {
          acao: "USUARIO_ARQUIVADO",
          atorUid: ator.uid,
          atorEmail: obterIdentificadorConta(ator),
          atorPerfil: ator.perfil,
          alvoTipo: "usuario",
          alvoId: alvo.uid,
          detalhes: `Conta ${obterIdentificadorConta(alvo)} arquivada com preserva\xE7\xE3o do hist\xF3rico de registros.`
        });
        return { status: 200 };
      });
      if (resultado.status !== 200) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }
      res.json({ ok: true });
    })
  );
  app.get(
    "/api/auditoria",
    exigirAutenticacao,
    exigirAdmin,
    asyncHandler(async (_req, res) => {
      const snapshot = await store.obterSnapshotAsync();
      res.json({ eventos: snapshot.auditLogs.slice(0, 200) });
    })
  );
  app.get(
    "/api/alegacoes",
    exigirAutenticacao,
    exigirAdmin,
    asyncHandler(async (_req, res) => {
      const snapshot = await store.obterSnapshotAsync();
      const lista = [...snapshot.alegacoes || []].sort(
        (a, b) => String(b.criadoEm || "").localeCompare(String(a.criadoEm || ""))
      ).slice(0, 200);
      res.json({ alegacoes: lista });
    })
  );
  app.post(
    "/api/alegacoes/:id/aprovar",
    exigirAutenticacao,
    exigirAdmin,
    limitadorEscrita,
    asyncHandler(async (req, res) => {
      const ator = req.usuario;
      const alegacaoId = limparParametroId(req.params.id);
      if (!alegacaoId) {
        res.status(400).json({ erro: "Identificador da alega\xE7\xE3o inv\xE1lido." });
        return;
      }
      const resultado = await store.executarExclusivo(async (estado) => {
        const aleg = estado.alegacoes.find((a) => a.id === alegacaoId);
        if (!aleg) {
          return { status: 404, erro: "Alega\xE7\xE3o n\xE3o encontrada." };
        }
        if (aleg.situacao !== "pendente") {
          return {
            status: 409,
            erro: "Esta alega\xE7\xE3o j\xE1 foi analisada anteriormente."
          };
        }
        const idxItem = estado.itens.findIndex((i) => i.id === aleg.itemId);
        if (idxItem === -1) {
          return {
            status: 404,
            erro: "O objeto vinculado a esta alega\xE7\xE3o n\xE3o existe mais."
          };
        }
        const alvo = estado.itens[idxItem];
        if (alvo.status === "devolvido") {
          return {
            status: 409,
            erro: "Este objeto j\xE1 foi devolvido anteriormente."
          };
        }
        const agoraIso = (/* @__PURE__ */ new Date()).toISOString();
        const responsavel = sanitizarTexto(ator.nome || obterIdentificadorConta(ator), 120) || "Administrador SIGAP";
        const tipoDonoAleg = aleg.tipo && VINCULOS_DONO.includes(aleg.tipo) ? aleg.tipo : "Aluno";
        const itemAtualizado = {
          ...alvo,
          status: "devolvido",
          donoTipo: tipoDonoAleg,
          donoNome: sanitizarTexto(aleg.nome, 80),
          ...tipoDonoAleg === "Aluno" && aleg.matricula ? { donoMatricula: aleg.matricula } : {},
          ...tipoDonoAleg === "P\xFAblico externo" && aleg.cpf ? { donoCpf: aleg.cpf } : {},
          ...tipoDonoAleg === "P\xFAblico externo" && aleg.contato ? { donoContato: aleg.contato } : {},
          devolvidoEm: agoraIso,
          devolvidoPor: responsavel,
          devolvidoPorUid: ator.uid
        };
        estado.itens[idxItem] = itemAtualizado;
        aleg.situacao = "aprovada";
        aleg.analisadaPor = responsavel;
        aleg.analisadaEm = agoraIso;
        for (const outra of estado.alegacoes) {
          if (outra.itemId === aleg.itemId && outra.id !== aleg.id && outra.situacao === "pendente") {
            outra.situacao = "encerrada";
            outra.analisadaPor = responsavel;
            outra.analisadaEm = agoraIso;
          }
        }
        store.registrarAuditoria(estado, {
          acao: "ALEGACAO_APROVADA",
          atorUid: ator.uid,
          atorEmail: obterIdentificadorConta(ator),
          atorPerfil: ator.perfil,
          alvoTipo: "item",
          alvoId: itemAtualizado.codigo,
          detalhes: `Alega\xE7\xE3o de ${aleg.nome} (${tipoDonoAleg}) aprovada; objeto ${itemAtualizado.codigo} devolvido.`
        });
        return {
          status: 200,
          alegacao: aleg,
          alegacoes: [...estado.alegacoes].sort(
            (a, b) => String(b.criadoEm || "").localeCompare(String(a.criadoEm || ""))
          ).slice(0, 200),
          item: projetarItemParaPerfil(itemAtualizado, ator.perfil)
        };
      });
      if (resultado.status !== 200) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }
      res.json({
        alegacao: resultado.alegacao,
        alegacoes: resultado.alegacoes,
        item: resultado.item
      });
    })
  );
  app.post(
    "/api/alegacoes/:id/recusar",
    exigirAutenticacao,
    exigirAdmin,
    limitadorEscrita,
    asyncHandler(async (req, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: "Corpo da requisi\xE7\xE3o inv\xE1lido." });
        return;
      }
      const ator = req.usuario;
      const alegacaoId = limparParametroId(req.params.id);
      if (!alegacaoId) {
        res.status(400).json({ erro: "Identificador da alega\xE7\xE3o inv\xE1lido." });
        return;
      }
      const motivoLimpo = sanitizarTexto(req.body.motivoRecusa, 200);
      if (motivoLimpo.length < 3) {
        res.status(400).json({
          erro: "Informe um motivo curto para a recusa (m\xEDnimo 3 caracteres)."
        });
        return;
      }
      const resultado = await store.executarExclusivo(async (estado) => {
        const aleg = estado.alegacoes.find((a) => a.id === alegacaoId);
        if (!aleg) {
          return { status: 404, erro: "Alega\xE7\xE3o n\xE3o encontrada." };
        }
        if (aleg.situacao !== "pendente") {
          return {
            status: 409,
            erro: "Esta alega\xE7\xE3o j\xE1 foi analisada anteriormente."
          };
        }
        const agoraIso = (/* @__PURE__ */ new Date()).toISOString();
        const responsavel = sanitizarTexto(ator.nome || obterIdentificadorConta(ator), 120) || "Administrador SIGAP";
        aleg.situacao = "recusada";
        aleg.motivoRecusa = motivoLimpo;
        aleg.analisadaPor = responsavel;
        aleg.analisadaEm = agoraIso;
        store.registrarAuditoria(estado, {
          acao: "ALEGACAO_RECUSADA",
          atorUid: ator.uid,
          atorEmail: obterIdentificadorConta(ator),
          atorPerfil: ator.perfil,
          alvoTipo: "item",
          alvoId: aleg.codigoItem,
          detalhes: `Alega\xE7\xE3o de ${aleg.nome} para ${aleg.codigoItem} recusada (${motivoLimpo}).`
        });
        return {
          status: 200,
          alegacao: aleg,
          alegacoes: [...estado.alegacoes].sort(
            (a, b) => String(b.criadoEm || "").localeCompare(String(a.criadoEm || ""))
          ).slice(0, 200)
        };
      });
      if (resultado.status !== 200) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }
      res.json({
        alegacao: resultado.alegacao,
        alegacoes: resultado.alegacoes
      });
    })
  );
  app.post(
    "/api/lgpd/solicitacoes",
    limitadorAuth,
    asyncHandler(async (req, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: "Corpo da requisi\xE7\xE3o inv\xE1lido." });
        return;
      }
      const nome = sanitizarTexto(req.body.nome, 80);
      const emailCheck = validarEmail(req.body.emailContato);
      const identificadorOpcional = sanitizarTexto(
        req.body.identificadorOpcional || "",
        40
      );
      const tipoDireito = sanitizarTexto(
        req.body.tipoDireito,
        40
      );
      const detalhes = sanitizarTexto(req.body.detalhes, 1e3);
      if (!nome) {
        res.status(400).json({ erro: "Informe seu nome completo." });
        return;
      }
      if (!emailCheck.valido) {
        res.status(400).json({
          erro: emailCheck.erro || "Informe um e-mail v\xE1lido para resposta."
        });
        return;
      }
      if (!TIPOS_DIREITO_LGPD_VALIDOS.has(tipoDireito)) {
        res.status(400).json({
          erro: "Selecione o tipo de solicita\xE7\xE3o referente aos seus dados."
        });
        return;
      }
      if (!detalhes || detalhes.length < 10) {
        res.status(400).json({
          erro: "Descreva sua solicita\xE7\xE3o com pelo menos 10 caracteres."
        });
        return;
      }
      const criada = await store.executarExclusivo(async (estado) => {
        const proximoNumero = (estado.contadorLgpd || 0) + 1;
        estado.contadorLgpd = proximoNumero;
        const ano = (/* @__PURE__ */ new Date()).getFullYear();
        const protocolo = `LGPD-${ano}-${String(proximoNumero).padStart(4, "0")}`;
        const agoraIso = (/* @__PURE__ */ new Date()).toISOString();
        const registro = {
          id: `lgpd-${Date.now()}-${proximoNumero}`,
          protocolo,
          nome,
          emailContato: emailCheck.emailNormalizado,
          ...identificadorOpcional ? { identificadorOpcional } : {},
          tipoDireito,
          detalhes,
          status: "pendente",
          criadoEm: agoraIso,
          atualizadoEm: agoraIso
        };
        estado.lgpdRequests.unshift(registro);
        store.registrarAuditoria(estado, {
          acao: "SOLICITACAO_TITULAR_LGPD",
          atorUid: "titular",
          atorEmail: emailCheck.emailNormalizado,
          atorPerfil: "titular",
          alvoTipo: "lgpd",
          alvoId: protocolo,
          detalhes: `Pedido de titular (${tipoDireito}) registrado sob protocolo ${protocolo}.`
        });
        return registro;
      });
      res.status(201).json({
        protocolo: criada.protocolo,
        criadoEm: criada.criadoEm,
        mensagem: `Solicita\xE7\xE3o registrada sob o protocolo ${criada.protocolo}. A equipe da SEAC / COAPAC responder\xE1 para ${criada.emailContato}.`
      });
    })
  );
  app.get(
    "/api/lgpd/solicitacoes",
    exigirAutenticacao,
    exigirAdmin,
    asyncHandler(async (_req, res) => {
      const snapshot = await store.obterSnapshotAsync();
      res.json({ solicitacoes: snapshot.lgpdRequests || [] });
    })
  );
  app.patch(
    "/api/lgpd/solicitacoes/:id",
    exigirAutenticacao,
    exigirAdmin,
    limitadorEscrita,
    asyncHandler(async (req, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: "Corpo da requisi\xE7\xE3o inv\xE1lido." });
        return;
      }
      const ator = req.usuario;
      const alvoId = limparParametroId(req.params.id);
      const novoStatus = sanitizarTexto(
        req.body.status,
        24
      );
      const observacaoResposta = sanitizarTexto(
        req.body.observacaoResposta || "",
        400
      );
      if (!STATUS_LGPD_VALIDOS.has(novoStatus)) {
        res.status(400).json({ erro: "Situa\xE7\xE3o da solicita\xE7\xE3o inv\xE1lida." });
        return;
      }
      const resultado = await store.executarExclusivo(async (estado) => {
        const alvo = estado.lgpdRequests.find(
          (s) => s.id === alvoId || s.protocolo === alvoId
        );
        if (!alvo) {
          return { status: 404, erro: "Solicita\xE7\xE3o n\xE3o encontrada." };
        }
        alvo.status = novoStatus;
        if (observacaoResposta) {
          alvo.observacaoResposta = observacaoResposta;
        }
        alvo.respondidoPor = sanitizarTexto(
          ator.nome || obterIdentificadorConta(ator),
          120
        );
        alvo.atualizadoEm = (/* @__PURE__ */ new Date()).toISOString();
        store.registrarAuditoria(estado, {
          acao: "SOLICITACAO_TITULAR_ATUALIZADA",
          atorUid: ator.uid,
          atorEmail: obterIdentificadorConta(ator),
          atorPerfil: ator.perfil,
          alvoTipo: "lgpd",
          alvoId: alvo.protocolo,
          detalhes: `Solicita\xE7\xE3o ${alvo.protocolo} atualizada para "${novoStatus}".`
        });
        return { status: 200, solicitacao: alvo };
      });
      if (resultado.status !== 200) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }
      res.json({ solicitacao: resultado.solicitacao });
    })
  );
  app.post(
    "/api/instagram/gerar-textos",
    exigirAutenticacao,
    exigirAdmin,
    limitadorEscrita,
    asyncHandler(async (req, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: "Corpo da requisi\xE7\xE3o inv\xE1lido." });
        return;
      }
      const body = req.body;
      const modoResumo = body.modo === "resumo_semanal";
      const variacao = typeof body.variacao === "number" && Number.isFinite(body.variacao) ? Math.max(0, Math.floor(body.variacao)) : 0;
      const snapshot = await store.obterSnapshotAsync();
      if (modoResumo) {
        const selecionados = selecionarItensResumoSemanal(snapshot.itens);
        if (selecionados.length === 0) {
          res.status(409).json({
            erro: "Nenhum objeto aguardando retirada est\xE1 dispon\xEDvel para o resumo semanal."
          });
          return;
        }
        const slides = selecionados.map(
          (it) => construirSlideSeguro(it, { incluirFoto: true })
        );
        const kit2 = await gerarKitTextosInstagram({
          slidesResumo: slides,
          variacao
        });
        for (const it of selecionados) {
          const textos = [
            ...Object.values(kit2.legendas),
            kit2.hashtags,
            kit2.textoStory,
            kit2.altText
          ].join("\n");
          if (textoContemPiiProibida(textos, it)) {
            res.status(400).json({
              erro: "Conte\xFAdo bloqueado por conter dados pessoais proibidos."
            });
            return;
          }
        }
        res.json({ kit: kit2, totalItens: slides.length });
        return;
      }
      const itemId = sanitizarTexto(body.itemId, 120);
      if (!itemId) {
        res.status(400).json({ erro: "Informe o identificador do objeto." });
        return;
      }
      const item = snapshot.itens.find((i) => i.id === itemId);
      if (!item) {
        res.status(404).json({ erro: "Objeto n\xE3o encontrado." });
        return;
      }
      if (item.status !== "aguardando") {
        res.status(409).json({
          erro: "Este objeto j\xE1 foi devolvido e n\xE3o pode gerar material para o Instagram."
        });
        return;
      }
      const docPessoal = typeof body.documentoPessoal === "boolean" ? body.documentoPessoal : void 0;
      const incluirFoto = typeof body.incluirFoto === "boolean" ? body.incluirFoto : true;
      const temFotoInformada = typeof body.temFoto === "boolean" ? body.temFoto : Boolean(item.fotoUrl && incluirFoto);
      const formato = body.formato === "feed" ? "feed" : body.formato === "quadrado" ? "quadrado" : body.formato === "story" ? "story" : body.formato === "paisagem" ? "paisagem" : void 0;
      const tema = body.tema === "claro" ? "claro" : body.tema === "escuro" ? "escuro" : void 0;
      const slideBase = construirSlideSeguro(item, {
        documentoPessoal: docPessoal,
        incluirFoto: temFotoInformada
      });
      const slide = tema ? { ...slideBase, tema } : slideBase;
      const kit = await gerarKitTextosInstagram({
        slide,
        temFoto: !slide.documentoPessoal && temFotoInformada,
        variacao,
        formato
      });
      const combinado = [
        ...Object.values(kit.legendas),
        kit.hashtags,
        kit.textoStory,
        kit.altText
      ].join("\n");
      if (textoContemPiiProibida(combinado, item)) {
        res.status(400).json({
          erro: "Conte\xFAdo bloqueado por conter dados pessoais proibidos."
        });
        return;
      }
      res.json({ kit });
    })
  );
  app.post(
    "/api/instagram/itens/:itemId/baixado",
    exigirAutenticacao,
    exigirAdmin,
    limitadorEscrita,
    asyncHandler(async (req, res) => {
      const ator = req.usuario;
      const itemId = limparParametroId(req.params.itemId);
      if (!itemId) {
        res.status(400).json({ erro: "Identificador do objeto inv\xE1lido." });
        return;
      }
      const responsavel = sanitizarTexto(ator.nome || obterIdentificadorConta(ator), 120) || "Administrador SIGAP";
      const resultado = await store.executarExclusivo(async (estado) => {
        const idx = estado.itens.findIndex((i) => i.id === itemId);
        if (idx === -1) {
          return { status: 404, erro: "Objeto n\xE3o encontrado." };
        }
        const atual = estado.itens[idx];
        if (atual.status !== "aguardando") {
          return {
            status: 409,
            erro: "Objetos j\xE1 devolvidos n\xE3o podem registrar download de postagem."
          };
        }
        const agoraIso = (/* @__PURE__ */ new Date()).toISOString();
        const atualizado = {
          ...atual,
          baixadoEm: agoraIso,
          baixadoPor: responsavel
        };
        estado.itens[idx] = atualizado;
        store.registrarAuditoria(estado, {
          acao: "INSTAGRAM_POST_BAIXADO",
          atorUid: ator.uid,
          atorEmail: obterIdentificadorConta(ator),
          atorPerfil: ator.perfil,
          alvoTipo: "item",
          alvoId: atualizado.codigo,
          detalhes: `Material de post para o Instagram (${atualizado.codigo}) baixado por ${responsavel}.`
        });
        return { status: 200, item: atualizado };
      });
      if (resultado.status !== 200) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }
      res.json({
        item: projetarItemParaPerfil(resultado.item, ator.perfil)
      });
    })
  );
  app.use("/api", (_req, res) => {
    res.status(404).json({ erro: "Endpoint n\xE3o encontrado." });
  });
  app.use(
    (err, _req, res, _next) => {
      if (res.headersSent) return;
      if (err instanceof ErroBancoSigap) {
        res.status(err.status).json({ erro: err.message });
        return;
      }
      if (err instanceof URIError) {
        res.status(400).json({ erro: "Par\xE2metro de URL inv\xE1lido." });
        return;
      }
      res.status(500).json({ erro: "Erro interno inesperado no servidor." });
    }
  );
  return { app, store };
}

// server/vercel.ts
var instanciaApp = null;
var initPromise = null;
function obterOuCriarInstancia() {
  if (!instanciaApp) {
    instanciaApp = criarAppSigap({
      nodeEnv: process.env.NODE_ENV || "production",
      serverless: true
    });
  }
  return instanciaApp;
}
async function garantirInicializacao() {
  const { store } = obterOuCriarInstancia();
  if (!initPromise) {
    initPromise = (async () => {
      try {
        await store.inicializar();
        await store.sincronizarSuperAdminDeEnv();
      } catch (err) {
        initPromise = null;
        console.warn(
          "[SIGAP] Inicializa\xE7\xE3o parcial do banco em serverless:",
          err instanceof Error ? err.message : "erro desconhecido"
        );
      }
    })();
  }
  await initPromise;
}
async function obterAppVercel() {
  const { app } = obterOuCriarInstancia();
  await garantirInicializacao();
  return app;
}
export {
  obterAppVercel
};
