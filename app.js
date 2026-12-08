import { CONFIG } from './config.js';
import { moeda, siteCurto, condicoes } from './comum.js';

// Troque quando substituir imagens ou vídeos em assets/, para o navegador buscar a versão nova.
const VERSAO_ARQUIVOS = '20261208b';
const emCentavos = (reais) => Math.round(Number(reais) * 100);
const LOCAL = ['localhost', '127.0.0.1', '[::1]', ''].includes(location.hostname);
const CHAVE_SELECAO = 'proposta-credencial-studio:selecao';
const RE_USUARIO = /^[a-z0-9][a-z0-9._-]{1,59}$/;
const RE_DOMINIO = /^[a-z0-9][a-z0-9.-]{1,59}$/;

// Catálogo sem repetições: um id aparece uma vez, mesmo que o config o repita.
const vistos = new Set();
const catalogo = CONFIG.modelos
  .map((m) => ({ ...m, id: m.imagem }))
  .filter((m) => !vistos.has(m.id) && vistos.add(m.id));
const selecionaveis = catalogo.filter((m) => m.status === 'elegivel' || m.status === 'analise');
const porId = new Map(catalogo.map((m) => [m.id, m]));

const estado = { selecionados: new Set(), filtro: 'todos', busca: '', assinatura: '', codigo: '', registrado: '' };

const precoCentavos = (m) =>
  m.status === 'elegivel' ? emCentavos(typeof m.preco === 'number' ? m.preco : CONFIG.precos.arteElegivel) : null;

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
const imagemUrl = (m, face) => arquivo(`assets/modelos/${m.imagem}-${face}.webp`);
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
  $('#condicoes-lista').replaceChildren(...condicoes().flatMap(([rotulo, valor]) => [el('dt', {}, rotulo), el('dd', {}, valor)]));
  $('#condicoes').hidden = condicoes().length === 0;
  if (!(CONFIG.firebase.ativo && CONFIG.firebase.analytics)) $('#aviso-analytics').hidden = true;

  // Empresa
  const dados = [['Razão Social', e.razaoSocial], ['Nome Fantasia', e.nomeFantasia], ['CNPJ', e.cnpj], ['Localização', e.localizacao]]
    .filter(([, valor]) => valor);
  $('#empresa-dados').replaceChildren(...dados.flatMap(([rotulo, valor]) => [el('dt', {}, rotulo), el('dd', {}, valor)]));
  const adm = e.administracao || [];
  $('#empresa-adm').replaceChildren(...adm.map((nome) => el('li', {}, nome)));
  $('.empresa__adm-titulo').hidden = adm.length === 0;

  // Formulário
  const { exemploUsuario, dominios } = CONFIG.solicitante;
  $('#dominios').replaceChildren(...dominios.map((d) => el('option', { value: d })));
  const form = $('#formulario');
  form.elements.usuario.placeholder = exemploUsuario;
  form.elements.dominio.placeholder = dominios[0] || 'empresa';
}

// Cartão da primeira tela: a proposta inicial (aplicativo + modelos do pedido inicial).
function preencherPropostaInicial() {
  const aplicativo = emCentavos(CONFIG.precos.aplicativo);
  const iniciais = selecionaveis.filter((m) => m.marcado && m.status === 'elegivel');
  const incluido = catalogo.find((m) => m.status === 'incluido');
  const itens = [
    el('li', {}, el('span', {}, 'Aplicativo Credencial Studio', el('small', {}, 'cobrança única')), el('strong', {}, moeda(aplicativo))),
    incluido ? el('li', { class: 'incluido' }, el('span', {}, `Modelo ${incluido.nome}`, el('small', {}, 'já disponibilizado')), el('strong', {}, 'Incluído')) : null,
    ...iniciais.map((m) => el('li', {}, el('span', {}, m.nome), el('strong', {}, moeda(precoCentavos(m))))),
  ];
  $('#proposta-inicial').replaceChildren(...itens.filter(Boolean));
  $('#proposta-inicial-total').textContent = moeda(aplicativo + iniciais.reduce((soma, m) => soma + precoCentavos(m), 0));
}

// ---------------------------------------------------------------- o aplicativo: vídeos e recursos
const ICONES = {
  pessoa: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.6-4 4.6-6 8-6s6.4 2 8 6"/>',
  foto: '<rect x="3" y="6" width="18" height="14" rx="2"/><circle cx="12" cy="13" r="3.5"/><path d="M8 6l1.5-2h5L16 6"/>',
  tabela: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16"/>',
  impressora: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
  conferencia: '<rect x="3" y="4" width="8" height="12" rx="1.5"/><rect x="13" y="4" width="8" height="12" rx="1.5"/><path d="M8 20h8"/>',
  ajustes: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
};

function iniciarTour() {
  const recursos = (CONFIG.aplicativo && CONFIG.aplicativo.recursos) || [];
  const video = $('#tour-video');
  const legenda = $('#tour-legenda');
  const barra = $('#tour-barra');
  const pausa = $('#tour-pausa');
  if (!recursos.length || !video) return;
  // Os vídeos tocam sem som e têm botão de pausa; começam quando a seção aparece na tela.
  let atual = 0;
  let pausadoPeloUsuario = false;
  let visivel = false;

  const itens = recursos.map((r, i) => {
    const botao = el('button', { type: 'button', 'aria-expanded': 'false', 'aria-controls': `tour-resumo-${i}` },
      el('span', { class: 'tour__icone' }, svg(ICONES[r.icone] || ICONES.pessoa)), r.titulo);
    botao.addEventListener('click', () => { pausadoPeloUsuario = false; mostrar(i); });
    return el('li', { class: 'tour__item' }, botao, el('p', { id: `tour-resumo-${i}` }, r.resumo));
  });
  $('#tour-lista').replaceChildren(...itens);

  function atualizarBotao() {
    const parado = video.paused;
    pausa.classList.toggle('is-pausado', parado);
    pausa.setAttribute('aria-label', parado ? 'Reproduzir o vídeo' : 'Pausar o vídeo');
  }
  function tocar() {
    if (visivel && !pausadoPeloUsuario) video.play().catch(() => {});
    else video.pause();
    atualizarBotao();
  }
  function mostrar(i) {
    atual = (i + recursos.length) % recursos.length;
    itens.forEach((li, k) => {
      li.classList.toggle('is-ativo', k === atual);
      li.querySelector('button').setAttribute('aria-expanded', String(k === atual));
    });
    const r = recursos[atual];
    video.poster = arquivo(`assets/videos/${r.video}.webp`);
    video.src = arquivo(`assets/videos/${r.video}.mp4`);
    video.setAttribute('aria-label', `Vídeo: ${r.titulo}`);
    legenda.textContent = r.legenda;
    barra.style.width = '0%';
    tocar();
  }

  video.addEventListener('timeupdate', () => { if (video.duration) barra.style.width = `${(video.currentTime / video.duration) * 100}%`; });
  video.addEventListener('ended', () => mostrar(atual + 1));
  video.addEventListener('play', atualizarBotao);
  video.addEventListener('pause', atualizarBotao);
  pausa.addEventListener('click', () => {
    pausadoPeloUsuario = !video.paused;
    if (pausadoPeloUsuario) video.pause(); else { visivel = true; video.play().catch(() => {}); }
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entrada]) => { visivel = entrada.isIntersecting; tocar(); }, { threshold: 0.35 }).observe($('.tour__tela'));
  } else {
    visivel = true;
  }
  mostrar(0);
}

// ---------------------------------------------------------------- catálogo
function selo(m) {
  if (m.status === 'incluido') return el('span', { class: 'selo selo--incluido' }, 'Incluído');
  if (m.status === 'elegivel') return el('span', { class: 'selo selo--elegivel' }, moeda(precoCentavos(m)));
  return el('span', { class: 'selo selo--analise' }, 'Sob análise');
}

function cartao(m) {
  const artigo = el('article', { class: 'modelo', 'data-id': m.id, 'data-status': m.status });
  let face = 'frente';
  const previa = el('div', { class: 'modelo__previa' });
  const foto = el('img', { src: imagemUrl(m, face), alt: `Frente do crachá ${m.nome}`, loading: 'lazy', decoding: 'async', width: 380, height: 602 });
  foto.addEventListener('load', () => { previa.classList.remove('is-sem-imagem'); delete foto.dataset.tentativa; });
  foto.addEventListener('error', () => {
    // Uma nova tentativa sem cache; se falhar de novo, mostra "Prévia indisponível" em vez da imagem quebrada.
    if (!foto.dataset.tentativa) { foto.dataset.tentativa = '1'; foto.src = `${imagemUrl(m, face)}&r=${Date.now()}`; }
    else previa.classList.add('is-sem-imagem');
  });

  const faces = el('div', { class: 'modelo__faces', role: 'group', 'aria-label': `Face do crachá ${m.nome}` });
  const botaoFace = (qual, rotulo) => {
    const botao = el('button', { type: 'button', 'aria-pressed': String(qual === 'frente') }, rotulo);
    botao.addEventListener('click', () => {
      face = qual;
      delete foto.dataset.tentativa;
      foto.src = imagemUrl(m, qual);
      foto.alt = `${rotulo} do crachá ${m.nome}`;
      faces.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === botao)));
    });
    return botao;
  };
  faces.append(botaoFace('frente', 'Frente'), botaoFace('verso', 'Verso'));
  previa.append(foto, faces);

  const info = el('div', { class: 'modelo__info' },
    el('h3', {}, m.nome),
    el('div', { class: 'selos' }, selo(m), m.destaque ? el('span', { class: 'selo selo--destaque' }, m.destaque) : null),
    m.nota ? el('p', { class: 'modelo__nota' }, m.nota) : null);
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
    : `${plural(n, 'modelo selecionado', 'modelos selecionados')}: ${c.comPreco.length} com preço` +
      (c.emAnalise.length ? ` e ${c.emAnalise.length} sob análise.` : '.');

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
    el('dt', {}, `Modelos com preço (${c.comPreco.length})`), el('dd', {}, moeda(c.artes)),
    el('dt', { class: 'total' }, 'Total'), el('dd', { class: 'total', id: 'total' }, moeda(c.total)));

  const alerta = $('#alerta');
  alerta.hidden = c.emAnalise.length === 0;
  alerta.textContent = c.emAnalise.length
    ? `O total não inclui ${plural(c.emAnalise.length, 'modelo sob análise', 'modelos sob análise')}. ${c.emAnalise.length === 1 ? 'Esse item depende' : 'Esses itens dependem'} de orçamento complementar.`
    : '';

  $('#barra-texto').textContent = `${plural(n, 'modelo', 'modelos')} · ${moeda(c.total)}` + (c.emAnalise.length ? ' + sob análise' : '');
}

function salvarSelecao() {
  try { localStorage.setItem(CHAVE_SELECAO, JSON.stringify([...estado.selecionados])); } catch { /* navegador sem armazenamento */ }
}
function carregarSelecao() {
  let ids = null;
  try { ids = JSON.parse(localStorage.getItem(CHAVE_SELECAO) || 'null'); } catch { ids = null; }
  // Primeira visita: vêm marcados os modelos com "marcado: true" no config (o cliente pode desmarcar).
  if (!Array.isArray(ids)) ids = selecionaveis.filter((m) => m.marcado).map((m) => m.id);
  ids.filter((id) => selecionaveis.some((m) => m.id === id)).forEach((id) => estado.selecionados.add(id));
}

// ---------------------------------------------------------------- envio da proposta
function lerSolicitante() {
  const form = $('#formulario');
  let usuario = semAcento(form.elements.usuario.value.trim());
  let dominio = semAcento(form.elements.dominio.value.trim()).replace(/^@/, '');
  if (usuario.includes('@')) {            // digitou o e-mail inteiro no campo de usuário
    const [local, resto = ''] = usuario.split('@');
    usuario = local;
    if (!dominio && resto) dominio = resto.split('.')[0];
  }
  form.elements.usuario.value = usuario;
  form.elements.dominio.value = dominio;
  const okUsuario = RE_USUARIO.test(usuario);
  const okDominio = RE_DOMINIO.test(dominio);
  form.elements.usuario.setAttribute('aria-invalid', String(!okUsuario));
  form.elements.dominio.setAttribute('aria-invalid', String(!okDominio));
  if (okUsuario && okDominio) return { usuario, dominio };

  const { exemploUsuario, dominios } = CONFIG.solicitante;
  const exDominio = dominios[0] || 'empresa';
  mensagem(
    !okUsuario && !okDominio ? `Informe seu usuário (ex.: ${exemploUsuario}) e o domínio (ex.: ${exDominio}).`
      : !okUsuario ? `Informe seu usuário da organização (ex.: ${exemploUsuario}).`
        : `Informe o domínio da organização (ex.: ${exDominio}).`,
    'erro');
  (okUsuario ? form.elements.dominio : form.elements.usuario).focus();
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
    mensagem(`Proposta enviada. Código ${p.codigo}.${retorno}`, 'ok');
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
  preencherPropostaInicial();
  iniciarTour();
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
