// Área DP Systems: login (Firebase Authentication) e lista das propostas registradas no Firestore.
import { CONFIG } from './config.js';
import { moeda, propostaDoDocumento } from './comum.js';
import { gerarPdf } from './pdf.js';

const LOCAL = ['localhost', '127.0.0.1', '[::1]', ''].includes(location.hostname);
const $ = (sel) => document.querySelector(sel);
let moduloFirebase;
const firebase = () => (moduloFirebase ??= import('./firebase.js'));
let propostas = [];

function el(tag, atributos = {}, ...filhos) {
  const no = document.createElement(tag);
  for (const [k, v] of Object.entries(atributos)) if (v !== null && v !== undefined && v !== false) no.setAttribute(k, String(v));
  for (const filho of filhos.flat()) if (filho !== null && filho !== undefined && filho !== false) no.append(filho);
  return no;
}

function aviso(alvo, texto, tipo = '') {
  const m = $(alvo);
  m.textContent = texto;
  m.className = `mensagem${tipo ? ' is-' + tipo : ''}`;
}

// Aceita somente o alias administrativo ou o e-mail configurado para ele.
function emailDoUsuario(usuario) {
  const u = usuario.trim().toLowerCase();
  if (!u) return null;
  const emailAdmin = String(CONFIG.admin.email).toLowerCase();
  return u === String(CONFIG.admin.usuario).toLowerCase() || u === emailAdmin ? emailAdmin : null;
}

const ERROS_LOGIN = {
  'auth/invalid-credential': 'Usuário ou senha incorretos.',
  'auth/invalid-login-credentials': 'Usuário ou senha incorretos.',
  'auth/wrong-password': 'Usuário ou senha incorretos.',
  'auth/user-not-found': 'Usuário ou senha incorretos.',
  'auth/invalid-email': 'Usuário ou senha incorretos.',
  'auth/user-disabled': 'Este acesso foi desativado no Firebase.',
  'auth/too-many-requests': 'Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.',
  'auth/network-request-failed': 'Sem conexão com o Firebase. Verifique a internet.',
  'auth/operation-not-allowed': 'O login por e-mail e senha ainda não foi ativado no Firebase.',
  'auth/configuration-not-found': 'O login ainda não foi configurado no Firebase Authentication.',
};

async function entrar(evento) {
  evento.preventDefault();
  const form = $('#form-login');
  const botao = form.querySelector('button[type="submit"]');
  const usuario = form.elements.usuario.value;
  const senha = form.elements.senha.value;
  if (!usuario.trim() || !senha) { aviso('#login-mensagem', 'Informe o usuário e a senha.', 'erro'); return; }
  const email = emailDoUsuario(usuario);
  if (!email) { aviso('#login-mensagem', 'Use admin ou o e-mail da conta cadastrada no Firebase.', 'erro'); return; }
  botao.disabled = true;
  aviso('#login-mensagem', 'Entrando…');
  try {
    const modulo = await firebase();
    const resultado = await modulo.entrarAdmin(email, senha);
    if (String(resultado.user.email).toLowerCase() !== String(CONFIG.admin.email).toLowerCase()) {
      await modulo.sairAdmin();
      aviso('#login-mensagem', 'Esta conta não tem acesso às propostas.', 'erro');
      return;
    }
    form.reset();
    aviso('#login-mensagem', '');
    if ($('#painel').hidden) {
      mostrarPainel(true);
      carregar();
    }
  } catch (erro) {
    console.warn(erro);
    form.elements.senha.value = '';
    aviso('#login-mensagem', ERROS_LOGIN[erro.code] || 'Não foi possível entrar agora.', 'erro');
  } finally {
    botao.disabled = false;
  }
}

function mostrarPainel(logado) {
  $('#login').hidden = logado;
  $('#painel').hidden = !logado;
}

async function carregar() {
  $('#painel-resumo').textContent = 'Carregando…';
  aviso('#painel-mensagem', '');
  try {
    propostas = await (await firebase()).listarPropostas();
    renderTabela();
  } catch (erro) {
    console.warn(erro);
    $('#painel-resumo').textContent = '';
    aviso('#painel-mensagem', erro.code === 'permission-denied'
      ? 'Você entrou, mas as regras do Firestore ainda não liberam a leitura. Publique o arquivo firestore.rules no console do Firebase.'
      : 'Não foi possível carregar as propostas agora.', 'erro');
  }
}

function renderTabela() {
  const linhas = propostas.map((documento) => {
    const p = propostaDoDocumento(documento);
    const data = p.data.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
    const modelos = p.itens.length
      ? p.itens.map((i) => (i.situacao === 'elegivel' ? i.nome : `${i.nome} (sob análise)`)).join(', ')
      : 'Nenhum modelo adicional';
    const botaoPdf = el('button', { type: 'button', class: 'botao', 'aria-label': `Baixar o PDF da proposta ${p.codigo}` }, 'PDF');
    botaoPdf.addEventListener('click', () => baixarPdf(p, botaoPdf));
    const botaoApagar = el('button', { type: 'button', class: 'botao botao--apagar', 'aria-label': `Apagar a proposta ${p.codigo}` }, 'Apagar');
    botaoApagar.disabled = !documento.id;
    botaoApagar.addEventListener('click', () => apagarProposta(p, documento.id, botaoApagar));
    return el('tr', {},
      el('td', {}, data),
      el('td', {}, p.codigo),
      el('td', {}, p.cliente.usuario),
      el('td', {}, modelos, p.valores.sobAnalise ? el('small', { class: 'analise' }, `${p.valores.sobAnalise} sob análise, fora do total`) : null),
      el('td', { class: 'num' }, moeda(p.valores.total)),
      el('td', {}, el('div', { class: 'tabela__acoes' }, botaoPdf, botaoApagar)));
  });
  $('#linhas').replaceChildren(...linhas);
  const n = propostas.length;
  $('#painel-resumo').textContent = n === 0
    ? 'Nenhuma proposta registrada ainda.'
    : `${n} ${n === 1 ? 'proposta' : 'propostas'}, da mais recente para a mais antiga.`;
}

async function baixarPdf(p, botao) {
  botao.disabled = true;
  try {
    const doc = await gerarPdf(p);
    const usuario = String(p.cliente.usuario).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'cliente';
    doc.save(`Proposta-Credencial-Studio-${usuario}-${p.codigo}.pdf`);
  } catch (erro) {
    console.error(erro);
    aviso('#painel-mensagem', 'Não foi possível gerar o PDF desta proposta.', 'erro');
  } finally {
    botao.disabled = false;
  }
}

async function apagarProposta(p, id, botao) {
  if (!id || !window.confirm(`Apagar a proposta ${p.codigo} do usuário ${p.cliente.usuario}? Esta ação não pode ser desfeita.`)) return;
  botao.disabled = true;
  aviso('#painel-mensagem', `Apagando a proposta ${p.codigo}…`);
  try {
    await (await firebase()).apagarProposta(id);
    propostas = propostas.filter((documento) => documento.id !== id);
    renderTabela();
    aviso('#painel-mensagem', `Proposta ${p.codigo} apagada.`);
    $('#atualizar').focus();
  } catch (erro) {
    console.warn(erro);
    aviso('#painel-mensagem', erro.code === 'permission-denied'
      ? 'A exclusão ainda não está liberada no Firestore. Publique a versão atual de firestore.rules no console do Firebase.'
      : `Não foi possível apagar a proposta ${p.codigo}.`, 'erro');
    botao.disabled = false;
  }
}

async function iniciar() {
  $('#form-login').addEventListener('submit', entrar);
  $('#atualizar').addEventListener('click', carregar);
  $('#sair').addEventListener('click', async () => { await (await firebase()).sairAdmin(); });

  if (LOCAL) {
    // Apoio aos testes locais: mostra a tabela com documentos de exemplo, sem login.
    window.__admin = {
      mostrarLista: (documentos) => { mostrarPainel(true); propostas = documentos; renderTabela(); },
      baixarPdf: (indice) => gerarPdf(propostaDoDocumento(propostas[indice])),
    };
  }

  try {
    await (await firebase()).observarAdmin(async (usuario) => {
      if (usuario && String(usuario.email).toLowerCase() !== String(CONFIG.admin.email).toLowerCase()) {
        aviso('#login-mensagem', 'Este usuário não tem acesso às propostas.', 'erro');
        await (await firebase()).sairAdmin();
        return;
      }
      const painelJaVisivel = !$('#painel').hidden;
      mostrarPainel(Boolean(usuario));
      if (usuario && !painelJaVisivel) carregar();
      else if (!usuario) { propostas = []; $('#linhas').replaceChildren(); }
    });
  } catch (erro) {
    console.warn(erro);
    aviso('#login-mensagem', 'Não foi possível conectar ao Firebase agora.', 'erro');
  }
}

iniciar();
