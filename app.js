import { CONFIG } from './config.js';
import { moeda, siteCurto, condicoes } from './comum.js';

// Troque quando substituir imagens ou vídeos em assets/, para o navegador buscar a versão nova.
const VERSAO_ARQUIVOS = '20261208d';
const emCentavos = (reais) => Math.round(Number(reais) * 100);
const LOCAL = ['localhost', '127.0.0.1', '[::1]', ''].includes(location.hostname);
// Chave nova para ignorar escolhas automáticas da versão anterior.
const CHAVE_SELECAO = 'proposta-credencial-studio:selecao-v2';
const RE_USUARIO = /^[a-z0-9][a-z0-9._-]{1,59}$/;

// Catálogo sem repetições: um id aparece uma vez, mesmo que o config o repita.
const vistos = new Set();
const catalogo = CONFIG.modelos
  .map((m) => ({ ...m, id: m.id || m.imagem }))
  .filter((m) => !vistos.has(m.id) && vistos.add(m.id));
const selecionaveis = catalogo.filter((m) => m.status === 'elegivel' || m.status === 'analise');
const porId = new Map(catalogo.map((m) => [m.id, m]));

const estado = { selecionados: new Set(), filtro: 'todos', busca: '', assinatura: '', codigo: '', registrado: '' };
let propostaConfirmada = null;

const precoCentavos = (m) =>
  m.status === 'elegivel' ? emCentavos(CONFIG.precos.arteElegivel) : null;

export function calcular() {
  const escolhidos = selecionaveis.filter((m) => estado.selecionados.has(m.id));
  const comPreco = escolhidos.filter((m) => m.status === 'elegivel');
  const emAnalise = escolhidos.filter((m) => m.status === 'analise');
  const aplicativo = emCentavos(CONFIG.precos.aplicativo);
  const artes = comPreco.reduce((soma, m) => soma + precoCentavos(m), 0);
  return { escolhidos, comPreco, emAnalise, aplicativo, artes, total: aplicativo + artes };
}

// ---------------------------------------------------------------- utilidades de DOM
function el(tag, atributos = {}, ...filhos) {
  const no = document.createElement(tag);
  for (const [k, v] of Object.entries(atributos)) {
    if (v === null || v === undefined || v === false) continue;
    no.setAttribute(k, v === true ? '' : String(v));
  }
  for (const filho of filhos.flat()) if (filho !== null && filho !== undefined && filho !== false) no.append(filho);
  return no;
}
function svg(conteudo) {
  const no = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  no.setAttribute('viewBox', '0 0 24 24');
  no.setAttribute('aria-hidden', 'true');
  no.innerHTML = conteudo;
  return no;
}
const $ = (sel) => document.querySelector(sel);
const semAcento = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const arquivo = (caminho) => `${caminho}?v=${VERSAO_ARQUIVOS}`;
const imagemUrl = (m, face, variante) =>
  arquivo(`assets/modelos/${variante?.imagem || m.imagem}-${face}.${variante?.formato || 'webp'}`);
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

// ---------------------------------------------------------------- textos vindos do config
function preencherTextos() {
  const e = CONFIG.empresa;
  const textos = {
    versaoApp: CONFIG.versaoApp, empresa: e.nome, site: siteCurto(), nomeFantasia: e.nomeFantasia || e.nome,
    slogan: e.slogan, descricao: e.descricao, situacao: e.situacao, fundacao: e.fundacao, retorno: CONFIG.condicoes.retorno,
  };
  document.querySelectorAll('[data-texto]').forEach((n) => { n.textContent = textos[n.dataset.texto] ?? ''; });
  document.querySelectorAll('[data-valor]').forEach((n) => { n.textContent = moeda(emCentavos(CONFIG.precos[n.dataset.valor])); });
  document.querySelectorAll('[data-link="site"]').forEach((n) => { if (e.site) n.href = e.site; else n.removeAttribute('href'); });

  $('#rodape-legal').textContent = [e.razaoSocial, e.cnpj && `CNPJ ${e.cnpj}`].filter(Boolean).join(' · ');
  const outrasCondicoes = condicoes().filter(([rotulo]) => rotulo !== 'Prazo de resposta');
  $('#condicoes-lista').replaceChildren(...outrasCondicoes.flatMap(([rotulo, valor]) => [el('dt', {}, rotulo), el('dd', {}, valor)]));
  $('#condicoes-lista').hidden = outrasCondicoes.length === 0;
  $('#condicoes').hidden = !CONFIG.condicoes.retorno && outrasCondicoes.length === 0;
  if (!(CONFIG.firebase.ativo && CONFIG.firebase.analytics)) $('#aviso-analytics').hidden = true;

  // Empresa
  const dados = [['Razão Social', e.razaoSocial], ['Nome Fantasia', e.nomeFantasia], ['CNPJ', e.cnpj], ['Localização', e.localizacao]]
    .filter(([, valor]) => valor);
  $('#empresa-dados').replaceChildren(...dados.flatMap(([rotulo, valor]) => [el('dt', {}, rotulo), el('dd', {}, valor)]));
  const adm = e.administracao || [];
  $('#empresa-adm').replaceChildren(...adm.map((nome) => el('li', {}, nome)));
  $('.empresa__adm-titulo').hidden = adm.length === 0;

  // Formulário
  $('#formulario').elements.usuario.placeholder = CONFIG.solicitante.exemploUsuario;
}

// ---------------------------------------------------------------- o aplicativo: vídeos e recursos
// ---------------------------------------------------------------- catálogo
function selo(m) {
  if (m.status === 'incluido') return el('span', { class: 'selo selo--incluido' }, 'Gratuito');
  if (m.status === 'elegivel') return el('span', { class: 'selo selo--elegivel' }, moeda(precoCentavos(m)));
  return el('span', { class: 'selo selo--analise' }, 'Sob análise');
}

function cartao(m) {
  const artigo = el('article', { class: 'modelo', 'data-id': m.id, 'data-status': m.status });
  let face = 'frente';
  let variante = m.variantes?.[0];
  const urlPrevia = () => imagemUrl(m, face, variante);
  const textoAlternativo = () => `${face === 'frente' ? 'Frente' : 'Verso'} do crachá ${m.nome}${variante ? ` — ${variante.nome}` : ''}`;
  const previa = el('div', { class: 'modelo__previa' });
  const foto = el('img', { src: urlPrevia(), alt: textoAlternativo(), loading: 'lazy', decoding: 'async', width: 380, height: 602 });
  const arte = el('div', { class: 'modelo__arte' }, foto);
  // As quatro frentes Hermes usam a mesma área de foto: reaproveita o retrato da prévia Normal.
  const retratoHermes = m.imagem === 'hermes-pardini'
    ? el('span', { class: 'modelo__retrato-hermes', 'aria-hidden': 'true', hidden: true },
      el('img', { src: arquivo('assets/modelos/hermes-pardini-frente.webp'), alt: '', loading: 'lazy', decoding: 'async' }))
    : null;
  if (retratoHermes) arte.append(retratoHermes);
  const atualizarPrevia = () => {
    delete foto.dataset.tentativa;
    previa.classList.remove('is-sem-imagem');
    foto.src = urlPrevia();
    foto.alt = textoAlternativo();
    if (retratoHermes) retratoHermes.hidden = face !== 'frente' || variante === m.variantes[0];
  };
  foto.addEventListener('load', () => { previa.classList.remove('is-sem-imagem'); delete foto.dataset.tentativa; });
  foto.addEventListener('error', () => {
    // Uma nova tentativa sem cache; se falhar de novo, mostra "Prévia indisponível" em vez da imagem quebrada.
    if (!foto.dataset.tentativa) { foto.dataset.tentativa = '1'; foto.src = `${urlPrevia()}&r=${Date.now()}`; }
    else previa.classList.add('is-sem-imagem');
  });

  const faces = el('div', { class: 'modelo__faces', role: 'group', 'aria-label': `Face do crachá ${m.nome}` });
  const botaoFace = (qual, rotulo) => {
    const botao = el('button', { type: 'button', 'aria-pressed': String(qual === 'frente') }, rotulo);
    botao.addEventListener('click', () => {
      face = qual;
      atualizarPrevia();
      faces.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === botao)));
    });
    return botao;
  };
  faces.append(botaoFace('frente', 'Frente'), botaoFace('verso', 'Verso'));
  previa.append(arte, faces);

  const versoes = m.variantes ? el('div', { class: 'modelo__versoes' },
    el('span', { class: 'modelo__versoes-titulo' }, 'Versão'),
    el('div', { class: 'modelo__versoes-opcoes', role: 'group', 'aria-label': `Versão do crachá ${m.nome}` },
      ...m.variantes.map((opcao) => {
        const botao = el('button', { type: 'button', 'aria-pressed': String(opcao === variante) }, opcao.nome);
        botao.addEventListener('click', () => {
          variante = opcao;
          atualizarPrevia();
          botao.parentElement.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === botao)));
        });
        return botao;
      }))) : null;

  const info = el('div', { class: 'modelo__info' },
    el('h3', {}, m.nome),
    el('div', { class: 'selos' }, selo(m)),
    versoes);
  artigo.append(previa, info);

  if (m.status === 'incluido') {
    artigo.append(el('div', { class: 'modelo__incluido' }, 'Já disponibilizado'));
  } else {
    const caixa = el('input', { type: 'checkbox', id: `sel-${m.id}`, value: m.id });
    caixa.addEventListener('change', () => alternar(m.id, caixa.checked));
    artigo.append(el('label', { class: 'modelo__escolher', for: `sel-${m.id}` }, caixa, el('span', {}, 'Selecionar')));
  }
  return artigo;
}

function montarCatalogo() {
  $('#grade').replaceChildren(...catalogo.map(cartao));
}

function aplicarFiltro() {
  const busca = semAcento(estado.busca.trim());
  let visiveis = 0;
  document.querySelectorAll('.modelo').forEach((artigo) => {
    const m = porId.get(artigo.dataset.id);
    const filtroOk =
      estado.filtro === 'todos' ||
      (estado.filtro === 'selecionados' ? estado.selecionados.has(m.id) : m.status === estado.filtro);
    const buscaOk = !busca || semAcento(m.nome).includes(busca);
    artigo.hidden = !(filtroOk && buscaOk);
    if (!artigo.hidden) visiveis += 1;
  });
  $('#vazio').hidden = visiveis > 0;
}

// ---------------------------------------------------------------- seleção e resumo
function alternar(id, marcado) {
  if (!selecionaveis.some((m) => m.id === id)) return;
  if (marcado) estado.selecionados.add(id); else estado.selecionados.delete(id);
  salvarSelecao();
  atualizar();
}

function atualizar() {
  document.querySelectorAll('.modelo').forEach((artigo) => {
    const marcado = estado.selecionados.has(artigo.dataset.id);
    artigo.classList.toggle('is-selecionado', marcado);
    const caixa = artigo.querySelector('input[type="checkbox"]');
    if (caixa) {
      caixa.checked = marcado;
      caixa.nextElementSibling.textContent = marcado ? 'Selecionado' : 'Selecionar';
    }
  });
  renderResumo();
  if (estado.filtro === 'selecionados') aplicarFiltro();
}

function renderResumo() {
  const c = calcular();
  const n = c.escolhidos.length;
  $('#contagem').textContent = n === 0
    ? 'Nenhum modelo adicional selecionado.'
    : `${plural(n, 'modelo selecionado', 'modelos selecionados')}.`;

  const itens = c.escolhidos.map((m) => {
    const remover = el('button', { type: 'button', 'aria-label': `Remover ${m.nome}`, title: 'Remover' }, '×');
    remover.addEventListener('click', () => alternar(m.id, false));
    const valor = m.status === 'elegivel'
      ? el('span', { class: 'item__valor' }, moeda(precoCentavos(m)))
      : el('span', { class: 'item__valor item__valor--analise' }, 'Sob análise');
    return el('li', {}, el('span', { class: 'item__nome' }, m.nome), valor, remover);
  });
  $('#itens').replaceChildren(...(itens.length ? itens : [el('li', { class: 'resumo__vazio' }, 'Marque os modelos no catálogo.')]));

  $('#valores').replaceChildren(
    el('dt', {}, 'Aplicativo'), el('dd', {}, moeda(c.aplicativo)),
    el('dt', {}, `Modelos adicionais (${c.comPreco.length})`), el('dd', {}, moeda(c.artes)),
    el('dt', { class: 'total' }, 'Total'), el('dd', { class: 'total', id: 'total' }, moeda(c.total)));

  const alerta = $('#alerta');
  alerta.hidden = c.emAnalise.length === 0;
  alerta.textContent = c.emAnalise.length
    ? `O total não inclui ${plural(c.emAnalise.length, 'modelo sob análise', 'modelos sob análise')}. ${c.emAnalise.length === 1 ? 'Esse item depende' : 'Esses itens dependem'} de orçamento complementar.`
    : '';

  $('#barra-texto').textContent = `${plural(n, 'modelo adicional', 'modelos adicionais')} selecionado${n === 1 ? '' : 's'}`;
}

function salvarSelecao() {
  try { localStorage.setItem(CHAVE_SELECAO, JSON.stringify([...estado.selecionados])); } catch { /* navegador sem armazenamento */ }
}
function carregarSelecao() {
  let ids = null;
  try { ids = JSON.parse(localStorage.getItem(CHAVE_SELECAO) || 'null'); } catch { ids = null; }
  // Primeira visita: nenhum modelo adicional é marcado.
  if (!Array.isArray(ids)) ids = [];
  ids.filter((id) => selecionaveis.some((m) => m.id === id)).forEach((id) => estado.selecionados.add(id));
}

// ---------------------------------------------------------------- envio da proposta
function lerSolicitante() {
  const form = $('#formulario');
  const usuario = semAcento(form.elements.usuario.value.trim());
  form.elements.usuario.value = usuario;
  const okUsuario = RE_USUARIO.test(usuario);
  form.elements.usuario.setAttribute('aria-invalid', String(!okUsuario));
  if (okUsuario) return { usuario, dominio: CONFIG.solicitante.dominioFixo };

  mensagem(`Informe somente seu usuário da organização (ex.: ${CONFIG.solicitante.exemploUsuario}), sem @ ou domínio.`, 'erro');
  form.elements.usuario.focus();
  return null;
}

function novoCodigo(data) {
  const d = data.toISOString().slice(0, 10).replace(/-/g, '');
  const sufixo = Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, '0');
  return `CS-${d}-${sufixo}`;
}

export function montarProposta(cliente) {
  const c = calcular();
  const assinatura = JSON.stringify([cliente, c.escolhidos.map((m) => m.id)]);
  const data = new Date();
  if (assinatura !== estado.assinatura) { estado.assinatura = assinatura; estado.codigo = novoCodigo(data); }
  return {
    codigo: estado.codigo,
    data,
    cliente,
    itens: c.escolhidos.map((m) => ({ id: m.id, nome: m.nome, situacao: m.status, precoCentavos: precoCentavos(m) })),
    valores: {
      aplicativo: c.aplicativo, artes: c.artes, total: c.total,
      quantidade: c.escolhidos.length, comPreco: c.comPreco.length, sobAnalise: c.emAnalise.length,
    },
  };
}

function documentoFirestore(p) {
  const reais = (c) => (c === null ? null : c / 100);
  return {
    codigo: p.codigo,
    cliente: { usuario: p.cliente.usuario, dominio: p.cliente.dominio },
    itens: p.itens.map((i) => ({ id: i.id, nome: i.nome, situacao: i.situacao, precoUnitario: reais(i.precoCentavos) })),
    valores: {
      aplicativo: reais(p.valores.aplicativo), artes: reais(p.valores.artes), total: reais(p.valores.total),
      quantidadeArtes: p.valores.quantidade, quantidadeComPreco: p.valores.comPreco, quantidadeSobAnalise: p.valores.sobAnalise,
    },
    versaoApp: CONFIG.versaoApp,
    origem: (location.host || 'arquivo-local').slice(0, 120),
  };
}

const comPrazo = (promessa, ms) => Promise.race([
  promessa,
  new Promise((_, rejeitar) => setTimeout(() => rejeitar(new Error('tempo esgotado')), ms)),
]);

function mensagem(texto, tipo = '') {
  const m = $('#mensagem');
  m.textContent = texto;
  m.className = `mensagem${tipo ? ' is-' + tipo : ''}`;
}

async function baixarPdfCliente(proposta) {
  const { gerarPdf } = await import('./pdf.js');
  const documento = await gerarPdf(proposta);
  documento.save(`Proposta-Credencial-Studio-${proposta.codigo}.pdf`);
}

async function baixarPdfConfirmado() {
  if (!propostaConfirmada) return;
  const botao = $('#baixar-pdf');
  botao.disabled = true;
  try {
    await baixarPdfCliente(propostaConfirmada);
    mensagem(`Proposta ${propostaConfirmada.codigo} enviada. Download do PDF iniciado.`, 'ok');
  } catch (erro) {
    console.warn('Não foi possível baixar o PDF da proposta enviada:', erro);
    mensagem(`Proposta ${propostaConfirmada.codigo} enviada, mas não foi possível baixar o PDF. Tente novamente.`, 'ok');
  } finally {
    botao.disabled = false;
  }
}

async function enviar() {
  const cliente = lerSolicitante();
  if (!cliente) return;
  const retorno = CONFIG.condicoes.retorno ? ` ${CONFIG.condicoes.retorno}` : '';
  const botao = $('.resumo__enviar');
  const p = montarProposta(cliente);
  if (estado.registrado === p.codigo) { mensagem(`Esta proposta já foi enviada (código ${p.codigo}).${retorno}`, 'ok'); return; }
  if (!CONFIG.firebase.ativo) { mensagem('O envio está desligado nesta página.', 'erro'); return; }
  botao.disabled = true;
  mensagem('Enviando a proposta…');
  try {
    const { registrarProposta } = await import('./firebase.js');
    await comPrazo(registrarProposta(documentoFirestore(p)), 12000);
    estado.registrado = p.codigo;
    propostaConfirmada = p;
    $('#baixar-pdf').hidden = false;
    mensagem(`Proposta enviada. Código ${p.codigo}.${retorno} Preparando o PDF…`, 'ok');
    try {
      await baixarPdfCliente(p);
      mensagem(`Proposta enviada. Código ${p.codigo}.${retorno} Download do PDF iniciado.`, 'ok');
    } catch (erroPdf) {
      console.warn('Proposta registrada, mas o PDF não foi baixado:', erroPdf);
      mensagem(`Proposta enviada. Código ${p.codigo}.${retorno} Não foi possível baixar o PDF; use o botão abaixo.`, 'ok');
    }
  } catch (erro) {
    console.warn('Envio da proposta não confirmado:', erro);
    mensagem('Não foi possível enviar agora. Verifique a internet e tente de novo.', 'erro');
  } finally {
    botao.disabled = false;
  }
}

// ---------------------------------------------------------------- início
function iniciar() {
  preencherTextos();
  montarCatalogo();
  carregarSelecao();
  atualizar();
  aplicarFiltro();

  document.querySelectorAll('[data-filtro]').forEach((botao) => {
    botao.addEventListener('click', () => {
      estado.filtro = botao.dataset.filtro;
      document.querySelectorAll('[data-filtro]').forEach((b) => b.setAttribute('aria-pressed', String(b === botao)));
      aplicarFiltro();
    });
  });
  $('#busca').addEventListener('input', (e) => { estado.busca = e.target.value; aplicarFiltro(); });
  $('#formulario').addEventListener('submit', (e) => { e.preventDefault(); enviar(); });
  $('#baixar-pdf').addEventListener('click', baixarPdfConfirmado);
  $('#formulario').addEventListener('input', (e) => { if (e.target.getAttribute('aria-invalid') === 'true') e.target.removeAttribute('aria-invalid'); });

  if (CONFIG.firebase.ativo && CONFIG.firebase.analytics && !LOCAL) {
    const iniciarAnalytics = () => import('./firebase.js').then((m) => m.iniciarAnalytics()).catch(() => {});
    if ('requestIdleCallback' in window) requestIdleCallback(iniciarAnalytics); else setTimeout(iniciarAnalytics, 1500);
  }

  if (LOCAL) {
    // Apoio aos testes locais.
    window.__proposta = {
      calcular, montarProposta, estado, CONFIG, lerSolicitante,
      selecionar: (ids) => { estado.selecionados.clear(); ids.forEach((id) => alternar(id, true)); atualizar(); },
    };
  }
}

iniciar();
