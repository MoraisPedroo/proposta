import { CONFIG } from './config.js';
import { gerarPdf } from './pdf.js';

// ---------------------------------------------------------------- valores
const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const moeda = (centavos) => brl.format(centavos / 100);
const emCentavos = (reais) => Math.round(Number(reais) * 100);
const LOCAL = ['localhost', '127.0.0.1', '[::1]', ''].includes(location.hostname);
const CHAVE_SELECAO = 'proposta-credencial-studio:selecao';
const A_COMBINAR = `A combinar com a ${CONFIG.empresa.nome}`;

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
const $ = (sel) => document.querySelector(sel);
const semAcento = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const imagem = (m, face) => `assets/modelos/${m.imagem}-${face}.webp`;
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

// ---------------------------------------------------------------- textos vindos do config
function preencherTextos() {
  const site = CONFIG.empresa.site || '';
  const textos = {
    versaoApp: CONFIG.versaoApp,
    empresa: CONFIG.empresa.nome,
    site: site.replace(/^https?:\/\//, '').replace(/\/$/, ''),
  };
  document.querySelectorAll('[data-texto]').forEach((n) => { n.textContent = textos[n.dataset.texto] ?? ''; });
  document.querySelectorAll('[data-valor]').forEach((n) => {
    n.textContent = moeda(emCentavos(CONFIG.precos[n.dataset.valor]));
  });
  document.querySelectorAll('[data-link="site"]').forEach((n) => { if (site) n.href = site; else n.removeAttribute('href'); });

  const legal = [CONFIG.empresa.razaoSocial, CONFIG.empresa.cnpj && `CNPJ ${CONFIG.empresa.cnpj}`].filter(Boolean).join(' · ');
  $('#rodape-legal').textContent = legal ? `· ${legal}` : '';

  const contato = [CONFIG.empresa.email, CONFIG.empresa.telefone].filter(Boolean).join(' · ');
  const condicoes = [
    ['Pagamento', CONFIG.condicoes.pagamento],
    ['Prazo de entrega', CONFIG.condicoes.prazoEntrega],
    ['Validade da proposta', CONFIG.condicoes.validadeProposta],
    ['Contato', contato],
  ];
  $('#condicoes-lista').replaceChildren(...condicoes.flatMap(([rotulo, valor]) => [el('dt', {}, rotulo), el('dd', {}, valor || A_COMBINAR)]));

  if (!(CONFIG.firebase.ativo && CONFIG.firebase.analytics)) $('#aviso-analytics').hidden = true;

  if (LOCAL) {
    const faltam = [
      ['e-mail', CONFIG.empresa.email], ['telefone', CONFIG.empresa.telefone], ['razão social', CONFIG.empresa.razaoSocial],
      ['CNPJ', CONFIG.empresa.cnpj], ['condições de pagamento', CONFIG.condicoes.pagamento],
      ['prazo de entrega', CONFIG.condicoes.prazoEntrega], ['validade da proposta', CONFIG.condicoes.validadeProposta],
    ].filter(([, v]) => !v).map(([n]) => n);
    if (faltam.length) {
      const aviso = $('#aviso-revisao');
      aviso.textContent = `Revisão local: preencha em config.js — ${faltam.join(', ')}. Enquanto estiverem vazios, aparecem como “${A_COMBINAR}”.`;
      aviso.hidden = false;
    }
  }
}

// ---------------------------------------------------------------- catálogo
function selo(m) {
  if (m.status === 'incluido') return el('span', { class: 'selo selo--incluido' }, 'Incluído');
  if (m.status === 'elegivel') return el('span', { class: 'selo selo--elegivel' }, moeda(precoCentavos(m)));
  return el('span', { class: 'selo selo--analise' }, 'Sob análise');
}

function cartao(m) {
  const artigo = el('article', { class: 'modelo', 'data-id': m.id, 'data-status': m.status });
  const foto = el('img', { src: imagem(m, 'frente'), alt: `Frente do crachá ${m.nome}`, loading: 'lazy', width: 380, height: 602 });
  const faces = el('div', { class: 'modelo__faces', role: 'group', 'aria-label': `Face do crachá ${m.nome}` });
  const botaoFace = (face, rotulo) => {
    const botao = el('button', { type: 'button', 'aria-pressed': String(face === 'frente') }, rotulo);
    botao.addEventListener('click', () => {
      foto.src = imagem(m, face);
      foto.alt = `${rotulo} do crachá ${m.nome}`;
      faces.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === botao)));
    });
    return botao;
  };
  faces.append(botaoFace('frente', 'Frente'), botaoFace('verso', 'Verso'));
  const info = el('div', { class: 'modelo__info' },
    el('h3', {}, m.nome),
    el('div', { class: 'selos' }, selo(m), m.destaque ? el('span', { class: 'selo selo--destaque' }, m.destaque) : null),
    m.nota ? el('p', { class: 'modelo__nota' }, m.nota) : null);
  artigo.append(el('div', { class: 'modelo__previa' }, foto, faces), info);

  if (m.status === 'incluido') {
    artigo.append(el('div', { class: 'modelo__incluido' }, 'Já disponibilizado'));
  } else {
    const caixa = el('input', { type: 'checkbox', id: `sel-${m.id}`, value: m.id });
    caixa.addEventListener('change', () => alternar(m.id, caixa.checked));
    artigo.append(el('label', { class: 'modelo__escolher', for: `sel-${m.id}` }, caixa, el('span', {}, 'Incluir na proposta')));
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
      caixa.nextElementSibling.textContent = marcado ? 'Incluído na proposta' : 'Incluir na proposta';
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
    : `${plural(n, 'modelo selecionado', 'modelos selecionados')}: ${plural(c.comPreco.length, 'com preço', 'com preço')}` +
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
    el('dt', {}, 'Aplicativo (cobrança única)'), el('dd', {}, moeda(c.aplicativo)),
    el('dt', {}, 'Modelo Hermes Pardini'), el('dd', {}, 'Incluído'),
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

// ---------------------------------------------------------------- proposta
function validarCliente() {
  const form = $('#formulario');
  const ler = (nome) => form.elements[nome].value.trim();
  const dados = { nome: ler('nome'), empresa: ler('empresa'), email: ler('email'), telefone: ler('telefone') };
  const erros = [];
  const marcar = (campo, ok, texto) => {
    form.elements[campo].setAttribute('aria-invalid', String(!ok));
    if (!ok) erros.push([campo, texto]);
  };
  marcar('nome', dados.nome.length >= 2, 'nome');
  marcar('empresa', dados.empresa.length >= 1, 'empresa');
  marcar('email', /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(dados.email), 'e-mail válido');
  const digitos = dados.telefone.replace(/\D/g, '');
  marcar('telefone', digitos.length >= 10 && digitos.length <= 13, 'telefone com DDD');
  if (erros.length) {
    mensagem(`Preencha ${erros.map(([, t]) => t).join(', ')}.`, 'erro');
    form.elements[erros[0][0]].focus();
    return null;
  }
  return dados;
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

export function textoResumo(p) {
  const linhas = [
    `PROPOSTA COMERCIAL — CREDENCIAL STUDIO ${CONFIG.versaoApp}`,
    `${CONFIG.empresa.nome}${CONFIG.empresa.site ? ' · ' + CONFIG.empresa.site.replace(/^https?:\/\//, '') : ''}`,
    `Código: ${p.codigo} · Data: ${p.data.toLocaleDateString('pt-BR')}`,
    '',
    `Cliente: ${p.cliente.nome}`,
    `Empresa: ${p.cliente.empresa}`,
    `E-mail: ${p.cliente.email}`,
    `Telefone: ${p.cliente.telefone}`,
    '',
    `Aplicativo Credencial Studio (cobrança única): ${moeda(p.valores.aplicativo)}`,
    'Modelo Hermes Pardini: incluído (já disponibilizado)',
    '',
    `Modelos adicionais selecionados (${p.valores.quantidade}):`,
    ...(p.itens.length
      ? p.itens.map((i) => `- ${i.nome}: ${i.situacao === 'elegivel' ? moeda(i.precoCentavos) : 'sob análise (orçamento complementar)'}`)
      : ['- nenhum']),
    '',
    `Modelos com preço (${p.valores.comPreco}): ${moeda(p.valores.artes)}`,
    `TOTAL: ${moeda(p.valores.total)}`,
  ];
  if (p.valores.sobAnalise) {
    const n = p.valores.sobAnalise;
    linhas.push(`Atenção: o total não inclui ${plural(n, 'modelo sob análise', 'modelos sob análise')}, que ${n === 1 ? 'depende' : 'dependem'} de orçamento complementar.`);
  }
  linhas.push(
    '',
    `Pagamento: ${CONFIG.condicoes.pagamento || A_COMBINAR}`,
    `Prazo de entrega: ${CONFIG.condicoes.prazoEntrega || A_COMBINAR}`,
    `Validade da proposta: ${CONFIG.condicoes.validadeProposta || A_COMBINAR}`,
    '',
    `Proposta para análise e confirmação da ${CONFIG.empresa.nome}. Não é contrato, cobrança nem aceite.`);
  return linhas.join('\n').replace(/\u00a0/g, ' ');
}

function nomeArquivo(p) {
  const empresa = semAcento(p.cliente.empresa).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'cliente';
  return `Proposta-Credencial-Studio-${empresa}-${p.codigo}.pdf`;
}

// ---------------------------------------------------------------- registro no Firebase
function documentoFirestore(p) {
  const reais = (c) => (c === null ? null : c / 100);
  return {
    codigo: p.codigo,
    cliente: { ...p.cliente },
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

async function registrar(p, prefixo) {
  if (!CONFIG.firebase.ativo) { mensagem(prefixo, 'ok'); return; }
  if (estado.registrado === p.codigo) { mensagem(`${prefixo} Proposta ${p.codigo} já registrada.`, 'ok'); return; }
  try {
    const { registrarProposta } = await import('./firebase.js');
    await comPrazo(registrarProposta(documentoFirestore(p)), 12000);
    estado.registrado = p.codigo;
    mensagem(`${prefixo} Proposta registrada com o código ${p.codigo}. A ${CONFIG.empresa.nome} vai analisar e confirmar com você.`, 'ok');
  } catch (erro) {
    console.warn('Registro da proposta não confirmado:', erro);
    const contato = CONFIG.empresa.email ? ` para ${CONFIG.empresa.email}` : '';
    mensagem(`${prefixo} Não foi possível registrar a proposta online agora; envie o PDF${contato} à ${CONFIG.empresa.nome}.`, 'erro');
  }
}

function mensagem(texto, tipo = '') {
  const m = $('#mensagem');
  m.textContent = texto;
  m.className = `mensagem${tipo ? ' is-' + tipo : ''}`;
}

async function copiarTexto(texto) {
  try { await navigator.clipboard.writeText(texto); return true; } catch { /* usa o método antigo */ }
  const area = el('textarea', { readonly: true, style: 'position:fixed;left:-9999px;top:0' });
  area.value = texto;
  document.body.append(area);
  area.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  area.remove();
  return ok;
}

async function executar(acao) {
  const cliente = validarCliente();
  if (!cliente) return;
  const p = montarProposta(cliente);
  if (acao === 'pdf') {
    mensagem('Gerando o PDF…');
    try {
      const doc = await gerarPdf(p, CONFIG);
      doc.save(nomeArquivo(p));
    } catch (erro) {
      console.error(erro);
      mensagem('Não foi possível gerar o PDF. Use “Copiar resumo em texto” e tente de novo mais tarde.', 'erro');
      return;
    }
    await registrar(p, 'PDF gerado.');
  } else {
    const ok = await copiarTexto(textoResumo(p));
    if (!ok) { mensagem('Não foi possível copiar automaticamente. Gere o PDF da proposta.', 'erro'); return; }
    await registrar(p, 'Resumo copiado.');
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
  $('#formulario').addEventListener('submit', (e) => { e.preventDefault(); executar('pdf'); });
  document.querySelector('[data-acao="copiar"]').addEventListener('click', () => executar('copiar'));
  $('#formulario').addEventListener('input', (e) => { if (e.target.getAttribute('aria-invalid') === 'true') e.target.removeAttribute('aria-invalid'); });

  if (CONFIG.firebase.ativo && CONFIG.firebase.analytics && !LOCAL) {
    const iniciarAnalytics = () => import('./firebase.js').then((m) => m.iniciarAnalytics()).catch(() => {});
    if ('requestIdleCallback' in window) requestIdleCallback(iniciarAnalytics); else setTimeout(iniciarAnalytics, 1500);
  }

  if (LOCAL) {
    // Apoio aos testes locais.
    window.__proposta = {
      calcular, montarProposta, textoResumo, estado, CONFIG,
      selecionar: (ids) => { estado.selecionados.clear(); ids.forEach((id) => alternar(id, true)); atualizar(); },
      pdf: (p) => gerarPdf(p, CONFIG),
    };
  }
}

iniciar();
