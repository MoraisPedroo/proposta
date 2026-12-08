// Proposta em A4, gerada sob demanda na área administrativa.
import { CONFIG } from './config.js';
import { moeda as moedaBr, espacos, siteCurto, condicoes } from './comum.js';

const JSPDF_URL = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';

function carregarJsPdf() {
  if (window.jspdf && window.jspdf.jsPDF) return Promise.resolve(window.jspdf.jsPDF);
  return new Promise((resolver, rejeitar) => {
    const script = document.createElement('script');
    script.src = JSPDF_URL;
    script.async = true;
    script.onload = () => (window.jspdf && window.jspdf.jsPDF ? resolver(window.jspdf.jsPDF) : rejeitar(new Error('jsPDF indisponível')));
    script.onerror = () => rejeitar(new Error('Não foi possível carregar o gerador de PDF.'));
    document.head.append(script);
  });
}

const moeda = (centavos) => espacos(moedaBr(centavos));
const COR = {
  marinho: [18, 35, 62],
  texto: [28, 43, 66],
  secundario: [75, 91, 114],
  discreto: [105, 121, 143],
  azul: [34, 86, 190],
  azulClaro: [235, 243, 255],
  borda: [218, 227, 239],
  superficie: [247, 250, 254],
  branco: [255, 255, 255],
  ambar: [132, 77, 10],
  ambarClaro: [255, 248, 232],
  ambarBorda: [242, 212, 146],
};

export async function gerarPdf(p) {
  const JsPDF = await carregarJsPdf();
  const doc = new JsPDF({ unit: 'mm', format: 'a4', compress: true });
  doc.setLineHeightFactor(1.25);
  doc.setProperties({
    title: `Proposta Credencial Studio ${p.codigo}`,
    subject: 'Proposta comercial do Credencial Studio',
    author: CONFIG.empresa.nome,
    creator: 'Credencial Studio',
  });

  const M = 16;
  const DIREITA = 210 - M;
  const LARGURA = DIREITA - M;
  const LIMITE = 268;
  const xPreco = 158;
  const xValor = DIREITA - 3;
  const alturaLinha = (tamanho) => tamanho * 1.25 * 25.4 / 72;
  let y = 0;

  function fonte(tamanho, negrito = false, cor = COR.texto) {
    doc.setFont('helvetica', negrito ? 'bold' : 'normal');
    doc.setFontSize(tamanho);
    doc.setTextColor(...cor);
  }

  function quebrar(texto, largura, tamanho = 9) {
    fonte(tamanho);
    return doc.splitTextToSize(espacos(String(texto)), largura);
  }

  function cabecalho(primeiraPagina) {
    const altura = primeiraPagina ? 35 : 25;
    doc.setFillColor(...COR.marinho);
    doc.rect(0, 0, 210, altura, 'F');
    doc.setFillColor(...COR.azul);
    doc.roundedRect(M, primeiraPagina ? 10 : 6, 12, 12, 2, 2, 'F');
    fonte(10, true, COR.branco);
    doc.text('DP', M + 6, primeiraPagina ? 18 : 14, { align: 'center' });
    fonte(11.5, true, COR.branco);
    doc.text('Credencial Studio', M + 17, primeiraPagina ? 16 : 12);
    fonte(8, false, [183, 205, 236]);
    const yAssinatura = primeiraPagina ? 23 : 19;
    doc.text('by dpsystems', M + 17, yAssinatura);
    if (CONFIG.empresa.site) doc.link(M + 17, yAssinatura - 3.3, doc.getTextWidth('by dpsystems'), 4.5, { url: CONFIG.empresa.site });
    fonte(8, true, [183, 205, 236]);
    doc.text('PROPOSTA COMERCIAL', DIREITA, primeiraPagina ? 18 : 15, { align: 'right' });
    doc.setFillColor(...COR.azul);
    doc.rect(0, altura, 210, 1, 'F');
    y = primeiraPagina ? 44 : 34;
  }

  function novaPagina() {
    doc.addPage();
    cabecalho(false);
  }

  function garantir(altura) {
    if (y + altura > LIMITE) novaPagina();
  }

  function secao(numero, titulo) {
    garantir(17);
    y += 4;
    doc.setFillColor(...COR.azul);
    doc.roundedRect(M, y - 3, 7, 7, 1.5, 1.5, 'F');
    fonte(8, true, COR.branco);
    doc.text(numero, M + 3.5, y + 1.9, { align: 'center' });
    fonte(11, true, COR.marinho);
    doc.text(titulo, M + 12, y + 2);
    y += 11;
    doc.setDrawColor(...COR.borda);
    doc.setLineWidth(0.25);
    doc.line(M, y - 2, DIREITA, y - 2);
  }

  function paragrafo(texto, depois = 3) {
    const tamanho = 9;
    const linhas = quebrar(texto, LARGURA, tamanho);
    const altura = linhas.length * alturaLinha(tamanho) + depois;
    garantir(altura);
    fonte(tamanho, false, COR.secundario);
    doc.text(linhas, M, y);
    y += altura;
  }

  function cabecalhoTabela(continuacao = false) {
    if (continuacao) {
      fonte(10, true, COR.marinho);
      doc.text('Itens e valores · continuação', M, y);
      y += 8;
    }
    doc.setFillColor(...COR.azulClaro);
    doc.roundedRect(M, y, LARGURA, 8, 2, 2, 'F');
    fonte(7.5, true, COR.secundario);
    doc.text('ITEM', M + 3, y + 5.2);
    doc.text('UNITÁRIO', xPreco, y + 5.2, { align: 'right' });
    doc.text('VALOR', xValor, y + 5.2, { align: 'right' });
    y += 9;
  }

  function linhaTabela(nome, preco, valor, opcoes = {}) {
    const tamanho = opcoes.tamanho || 9;
    const linhas = quebrar(nome, 108, tamanho);
    const altura = Math.max(10, linhas.length * alturaLinha(tamanho) + 4);
    if (y + altura > LIMITE) {
      novaPagina();
      cabecalhoTabela(true);
    }
    if (opcoes.fundo) {
      doc.setFillColor(...opcoes.fundo);
      doc.rect(M, y, LARGURA, altura, 'F');
    }
    fonte(tamanho, Boolean(opcoes.negrito), opcoes.cor || COR.texto);
    doc.text(linhas, M + 3, y + 5);
    fonte(opcoes.tamanhoPreco || 8.5, Boolean(opcoes.negrito), opcoes.corPreco || COR.secundario);
    if (preco) doc.text(preco, xPreco, y + 5, { align: 'right' });
    fonte(opcoes.tamanhoValor || tamanho, Boolean(opcoes.negrito), opcoes.corValor || opcoes.cor || COR.texto);
    if (valor) doc.text(valor, xValor, y + 5, { align: 'right' });
    y += altura;
    doc.setDrawColor(...COR.borda);
    doc.setLineWidth(0.2);
    doc.line(M, y, DIREITA, y);
  }

  function avisoAnalise(quantidade) {
    if (!quantidade) return;
    const texto = `O total não inclui ${quantidade} ${quantidade === 1 ? 'modelo sob análise' : 'modelos sob análise'}. ` +
      `${quantidade === 1 ? 'Esse item depende' : 'Esses itens dependem'} de orçamento complementar.`;
    const linhas = quebrar(texto, LARGURA - 12, 8.8);
    const altura = linhas.length * alturaLinha(8.8) + 9;
    garantir(altura + 5);
    y += 5;
    doc.setFillColor(...COR.ambarClaro);
    doc.setDrawColor(...COR.ambarBorda);
    doc.roundedRect(M, y, LARGURA, altura, 2, 2, 'FD');
    fonte(8.8, false, COR.ambar);
    doc.text(linhas, M + 6, y + 6);
    y += altura;
  }

  function itemEscopo(texto) {
    const linhas = quebrar(texto, LARGURA - 11, 9);
    const altura = linhas.length * alturaLinha(9) + 4;
    garantir(altura);
    doc.setFillColor(...COR.azul);
    doc.circle(M + 2, y + 3.6, 0.9, 'F');
    fonte(9, false, COR.secundario);
    doc.text(linhas, M + 7, y + 5);
    y += altura;
  }

  function subtitulo(texto) {
    garantir(9);
    y += 2;
    fonte(9, true, COR.marinho);
    doc.text(texto, M, y);
    y += 5;
  }

  // Abertura e identificação da proposta.
  cabecalho(true);
  fonte(8, true, COR.azul);
  doc.text(`PROPOSTA Nº ${p.codigo}`, M, y);
  fonte(8.5, false, COR.discreto);
  doc.text(p.data.toLocaleDateString('pt-BR'), DIREITA, y, { align: 'right' });
  y += 10;
  fonte(22, true, COR.marinho);
  doc.text('Proposta comercial', M, y);
  y += 7.5;
  fonte(9.5, false, COR.secundario);
  doc.text('Credencial Studio · aplicativo e modelos de crachá', M, y);
  y += 6;

  const infoY = y;
  doc.setFillColor(...COR.superficie);
  doc.setDrawColor(...COR.borda);
  doc.roundedRect(M, infoY, LARGURA, 25, 3, 3, 'FD');
  fonte(7.3, true, COR.discreto);
  doc.text('PREPARADA PARA', M + 4, infoY + 6);
  doc.text('MODELOS', M + 107, infoY + 6);
  doc.text('DATA', M + 143, infoY + 6);
  let tamanhoUsuario = 10.5;
  let nomeUsuario = quebrar(p.cliente.usuario, 98, tamanhoUsuario);
  while (nomeUsuario.length > 2 && tamanhoUsuario > 8) {
    tamanhoUsuario -= 0.5;
    nomeUsuario = quebrar(p.cliente.usuario, 98, tamanhoUsuario);
  }
  fonte(tamanhoUsuario, true, COR.marinho);
  doc.text(nomeUsuario.slice(0, 2), M + 4, infoY + 14);
  fonte(9.5, true, COR.marinho);
  doc.text(`${p.itens.length} adicionais`, M + 107, infoY + 14);
  doc.text(p.data.toLocaleDateString('pt-BR'), M + 143, infoY + 14);
  y = infoY + 31;

  const resumo = [
    ['APLICATIVO', moeda(p.valores.aplicativo), 'Cobrança única'],
    ['MODELOS ADICIONAIS', moeda(p.valores.artes), `${p.valores.comPreco} com preço`],
    ['TOTAL', moeda(p.valores.total), 'Valor apresentado'],
  ];
  const distancia = 4;
  const larguraCartao = (LARGURA - 2 * distancia) / 3;
  resumo.forEach(([rotulo, valor, detalhe], indice) => {
    const x = M + indice * (larguraCartao + distancia);
    doc.setFillColor(...(indice === 2 ? COR.azulClaro : COR.branco));
    doc.setDrawColor(...(indice === 2 ? COR.azul : COR.borda));
    doc.roundedRect(x, y, larguraCartao, 29, 3, 3, 'FD');
    fonte(7.2, true, indice === 2 ? COR.azul : COR.discreto);
    doc.text(rotulo, x + 4, y + 7);
    fonte(13, true, indice === 2 ? COR.azul : COR.marinho);
    doc.text(valor, x + 4, y + 17);
    fonte(7.5, false, COR.secundario);
    doc.text(detalhe, x + 4, y + 24);
  });
  y += 34;

  secao('01', 'Itens e valores');
  cabecalhoTabela();
  linhaTabela('Aplicativo Credencial Studio · cobrança única', moeda(p.valores.aplicativo), moeda(p.valores.aplicativo));
  linhaTabela('Modelo Hermes Pardini', 'Incluído', 'Incluído');
  if (!p.itens.length) linhaTabela('Nenhum modelo adicional selecionado', '', '', { cor: COR.discreto });
  for (const item of p.itens) {
    if (item.situacao === 'elegivel') {
      const valor = item.precoCentavos == null ? '—' : moeda(item.precoCentavos);
      linhaTabela(item.nome, valor, valor);
    } else {
      linhaTabela(item.nome, 'Sob análise', 'A orçar', { corPreco: COR.ambar, corValor: COR.ambar });
    }
  }
  linhaTabela(`Modelos com preço (${p.valores.comPreco})`, '', moeda(p.valores.artes), { negrito: true, fundo: COR.superficie });
  linhaTabela('Total da proposta', '', moeda(p.valores.total), { negrito: true, tamanho: 10.5, fundo: COR.azulClaro, corValor: COR.azul });
  avisoAnalise(p.valores.sobAnalise);

  // Os detalhes comerciais começam numa folha própria para não separar títulos de conteúdo.
  novaPagina();
  fonte(8, true, COR.azul);
  doc.text(`DETALHES · PROPOSTA ${p.codigo}`, M, y);
  y += 10;
  fonte(18, true, COR.marinho);
  doc.text('Condições e escopo', M, y);
  y += 7;
  fonte(9.5, false, COR.secundario);
  doc.text('Referência dos itens apresentados na composição comercial.', M, y);
  y += 8;
  doc.setFillColor(...COR.azulClaro);
  doc.roundedRect(M, y, LARGURA, 23, 3, 3, 'F');
  fonte(7.5, true, COR.secundario);
  doc.text('VALOR APRESENTADO', M + 5, y + 7);
  doc.text('MODELOS SOB ANÁLISE', M + 111, y + 7);
  fonte(13, true, COR.azul);
  doc.text(moeda(p.valores.total), M + 5, y + 17);
  fonte(10.5, true, COR.marinho);
  doc.text(String(p.valores.sobAnalise), M + 111, y + 17);
  y += 28;

  const termos = condicoes();
  if (termos.length) {
    secao('02', 'Condições comerciais');
    for (const [rotulo, valor] of termos) {
      const linhas = quebrar(valor, LARGURA - 47, 9);
      const altura = Math.max(10, linhas.length * alturaLinha(9) + 4);
      garantir(altura);
      fonte(8.5, true, COR.marinho);
      doc.text(rotulo, M + 2, y + 5);
      fonte(9, false, COR.secundario);
      doc.text(linhas, M + 45, y + 5);
      y += altura;
      doc.setDrawColor(...COR.borda);
      doc.line(M, y, DIREITA, y);
    }
  }

  secao('03', 'O que está incluído');
  [
    'Cadastro individual e busca por nome, crachá ou função.',
    'Cadastro em lote com conferência das linhas copiadas do Excel antes de salvar.',
    'Fotos vinculadas pelo número do crachá na pasta C:\\FOTOS, com ajuste de tamanho.',
    'Prévia de frente e verso, conferência cartão a cartão e impressão na Zebra ZC300.',
    'Configuração da impressão, backup, restauração, importação do Access e de CSV, exportação em CSV e pasta compartilhada.',
  ].forEach(itemEscopo);

  secao('04', 'Ajustes e novos pedidos');
  subtitulo('Correções do aplicativo');
  paragrafo('Se algum recurso descrito nesta proposta não funcionar como apresentado, a DP Systems corrige o item entregue.');
  subtitulo('Novos pedidos');
  paragrafo('Novas artes, mudanças de layout ou de campos, recursos e integrações são orçados em outra proposta, com horas técnicas e valores definidos para cada pedido.');

  // Identificação discreta e paginação em todas as folhas.
  const totalPaginas = doc.getNumberOfPages();
  const legal = [CONFIG.empresa.razaoSocial, CONFIG.empresa.cnpj && `CNPJ ${CONFIG.empresa.cnpj}`].filter(Boolean).join(' · ');
  for (let numero = 1; numero <= totalPaginas; numero += 1) {
    doc.setPage(numero);
    doc.setDrawColor(...COR.borda);
    doc.setLineWidth(0.3);
    doc.line(M, 278, DIREITA, 278);
    fonte(8, true, COR.marinho);
    doc.text('Credencial Studio by dpsystems', M, 284);
    if (CONFIG.empresa.site) doc.link(M, 280.5, doc.getTextWidth('Credencial Studio by dpsystems'), 4.5, { url: CONFIG.empresa.site });
    fonte(7.5, false, COR.discreto);
    const site = siteCurto();
    if (site) doc.text(site, DIREITA, 284, { align: 'right' });
    fonte(7, false, COR.discreto);
    doc.text(legal, M, 289);
    doc.text(`Página ${numero} de ${totalPaginas}`, DIREITA, 289, { align: 'right' });
  }
  return doc;
}
