// Gera o PDF do resumo da proposta com o jsPDF (carregado só quando o cliente pede o PDF).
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

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const moeda = (centavos) => brl.format(centavos / 100).replace(/\u00a0/g, ' ');

const COR = {
  tinta: [15, 23, 42], tinta2: [51, 65, 85], tinta3: [100, 116, 139],
  azul: [37, 99, 235], azulClaro: [239, 246, 255], fundo: [241, 245, 249], borda: [226, 232, 240],
  ambar: [120, 53, 15], ambarClaro: [255, 251, 235], ambarBorda: [252, 211, 77],
};

const FATOR_LINHA = 1.25;
const alturaLinha = (tamanho) => (tamanho * FATOR_LINHA * 25.4) / 72;   // mm por linha

export async function gerarPdf(p, CONFIG) {
  const JsPDF = await carregarJsPdf();
  const doc = new JsPDF({ unit: 'mm', format: 'a4', compress: true });
  doc.setLineHeightFactor(FATOR_LINHA);
  const M = 16;                 // margem
  const LARGURA = 210 - 2 * M;
  const LIMITE = 270;           // abaixo disso fica o rodapé
  let y = 0;
  let tamanhoAtual = 10;

  const cor = (c) => doc.setTextColor(c[0], c[1], c[2]);
  const fonte = (tamanho, estilo = 'normal') => { tamanhoAtual = tamanho; doc.setFont('helvetica', estilo); doc.setFontSize(tamanho); };
  const linhas = (texto, largura) => doc.splitTextToSize(String(texto).replace(/\u00a0/g, ' '), largura);
  const garantir = (altura) => { if (y + altura > LIMITE) { doc.addPage(); y = 20; return true; } return false; };
  // Escreve um bloco de texto e avança y pela altura real das linhas.
  const bloco = (texto, x, largura, depois = 0) => {
    const ls = linhas(texto, largura);
    doc.text(ls, x, y);
    y += ls.length * alturaLinha(tamanhoAtual) + depois;
  };
  const empresa = CONFIG.empresa.nome;
  const site = (CONFIG.empresa.site || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
  const aCombinar = `A combinar com a ${empresa}`;

  // Cabeçalho
  doc.setFillColor(...COR.tinta); doc.rect(0, 0, 210, 30, 'F');
  doc.setFillColor(...COR.azul); doc.rect(0, 30, 210, 1.2, 'F');
  fonte(17, 'bold'); doc.setTextColor(255, 255, 255); doc.text('Proposta comercial', M, 14);
  fonte(10); doc.setTextColor(165, 180, 200); doc.text(`Credencial Studio ${CONFIG.versaoApp}`, M, 21);
  fonte(11, 'bold'); doc.setTextColor(255, 255, 255); doc.text(empresa, 210 - M, 14, { align: 'right' });
  if (site) { fonte(9); doc.setTextColor(165, 180, 200); doc.text(site, 210 - M, 21, { align: 'right' }); }
  y = 40;

  fonte(9); cor(COR.tinta3);
  doc.text(`Código ${p.codigo}   ·   ${p.data.toLocaleDateString('pt-BR')}`, M, y);
  y += 8;

  // Cliente
  fonte(8, 'bold'); cor(COR.tinta3); doc.text('PARA', M, y); y += 5;
  fonte(12, 'bold'); cor(COR.tinta); bloco(p.cliente.nome, M, LARGURA, 0.4);
  fonte(10); cor(COR.tinta2);
  bloco(p.cliente.empresa, M, LARGURA);
  bloco(`${p.cliente.email}   ·   ${p.cliente.telefone}`, M, LARGURA, 4);

  // Apresentação
  fonte(10); cor(COR.tinta2);
  bloco(
    `A versão inicial do Credencial Studio, com o modelo Hermes Pardini, já foi disponibilizada. Esta proposta formaliza o uso do ` +
    `aplicativo e inclui os modelos adicionais escolhidos. Ela segue para análise e confirmação da ${empresa}.`, M, LARGURA, 5);

  // Tabela
  const xPreco = M + 128, xValor = 210 - M;
  const cabecalhoTabela = () => {
    doc.setFillColor(...COR.fundo); doc.rect(M, y - 4.5, LARGURA, 7.5, 'F');
    fonte(8.5, 'bold'); cor(COR.tinta2);
    doc.text('Item', M + 2, y); doc.text('Preço unitário', xPreco, y, { align: 'right' }); doc.text('Valor', xValor - 2, y, { align: 'right' });
    y += 7;
  };
  const linhaTabela = (item, preco, valor, opcoes = {}) => {
    const tamanho = opcoes.tamanho || 9.5;
    fonte(tamanho, opcoes.negrito ? 'bold' : 'normal');
    const nome = linhas(item, 100);
    const altura = nome.length * alturaLinha(tamanho) + 2.4;
    if (garantir(altura + 2)) { cabecalhoTabela(); fonte(tamanho, opcoes.negrito ? 'bold' : 'normal'); }
    if (opcoes.fundo) { doc.setFillColor(...opcoes.fundo); doc.rect(M, y - 4.4, LARGURA, altura + 0.6, 'F'); }
    cor(opcoes.cor || COR.tinta); doc.text(nome, M + 2, y);
    cor(opcoes.corPreco || COR.tinta2); doc.text(preco, xPreco, y, { align: 'right' });
    cor(opcoes.cor || COR.tinta); doc.text(valor, xValor - 2, y, { align: 'right' });
    y += altura;
    doc.setDrawColor(...COR.borda); doc.setLineWidth(0.2); doc.line(M, y - 3.9, M + LARGURA, y - 3.9);
  };

  garantir(30);
  fonte(11, 'bold'); cor(COR.tinta); doc.text('Resumo', M, y); y += 7;
  cabecalhoTabela();
  linhaTabela('Aplicativo Credencial Studio (cobrança única)', moeda(p.valores.aplicativo), moeda(p.valores.aplicativo));
  linhaTabela('Modelo Hermes Pardini (já disponibilizado)', 'incluído', 'incluído');
  if (p.itens.length === 0) linhaTabela('Nenhum modelo adicional selecionado', '', '', { cor: COR.tinta3 });
  for (const item of p.itens) {
    if (item.situacao === 'elegivel') linhaTabela(item.nome, moeda(item.precoCentavos), moeda(item.precoCentavos));
    else linhaTabela(item.nome, 'sob análise', 'a orçar', { corPreco: COR.ambar });
  }
  linhaTabela(`Modelos com preço (${p.valores.comPreco})`, '', moeda(p.valores.artes), { negrito: true, cor: COR.tinta2 });
  linhaTabela('Total', '', moeda(p.valores.total), { negrito: true, tamanho: 11, fundo: COR.azulClaro, cor: COR.tinta });
  y += 2;

  if (p.valores.sobAnalise) {
    const n = p.valores.sobAnalise;
    fonte(9.5);
    const aviso = linhas(
      `O total não inclui ${n} ${n === 1 ? 'modelo sob análise' : 'modelos sob análise'}. ` +
      `${n === 1 ? 'Esse item depende' : 'Esses itens dependem'} de orçamento complementar.`, LARGURA - 8);
    const altura = aviso.length * alturaLinha(9.5) + 4.6;
    garantir(altura + 2);
    doc.setFillColor(...COR.ambarClaro); doc.setDrawColor(...COR.ambarBorda); doc.rect(M, y - 1, LARGURA, altura, 'FD');
    cor(COR.ambar); doc.text(aviso, M + 4, y + 3.6);
    y += altura + 3;
  }

  const secao = (titulo, paragrafos) => {
    garantir(14);
    y += 2.5;
    fonte(11, 'bold'); cor(COR.tinta); doc.text(titulo, M, y); y += 5.5;
    fonte(9.5); cor(COR.tinta2);
    for (const paragrafo of paragrafos) {
      const ls = linhas(paragrafo, LARGURA);
      garantir(ls.length * alturaLinha(9.5) + 1.2);
      doc.text(ls, M, y);
      y += ls.length * alturaLinha(9.5) + 1.2;
    }
  };

  const contato = [CONFIG.empresa.email, CONFIG.empresa.telefone].filter(Boolean).join(' · ');
  secao('Condições', [
    `Pagamento: ${CONFIG.condicoes.pagamento || aCombinar}`,
    `Prazo de entrega: ${CONFIG.condicoes.prazoEntrega || aCombinar}`,
    `Validade da proposta: ${CONFIG.condicoes.validadeProposta || aCombinar}`,
    `Contato: ${contato || aCombinar}`,
  ]);
  secao('Incluído no aplicativo', [
    '- Cadastro individual, com busca por nome, crachá ou função.',
    '- Cadastro em lote: linhas coladas do Excel, conferidas antes de salvar.',
    '- Fotos vinculadas pelo número na pasta C:\\FOTOS, com ajuste de tamanho.',
    '- Prévia da frente e do verso de cada crachá.',
    '- Conferência cartão a cartão e impressão frente e verso na Zebra ZC300.',
    '- Configuração da impressão, backup completo e restauração, importação do Access e de CSV, exportação em CSV e pasta compartilhada.',
  ]);
  secao('Correção de defeito e solicitação nova', [
    `Correção de defeito: quando uma função descrita nesta proposta não funciona como apresentado na versão ${CONFIG.versaoApp}, o ajuste é tratado como correção do que já foi entregue.`,
    'Solicitação nova ou evolução: novas artes, mudanças de layout ou de campos, novos recursos e integrações não fazem parte desta etapa. Depois do fechamento, terão valores definidos em nova proposta, assim como horas técnicas.',
  ]);

  // Rodapé em todas as páginas
  const total = doc.getNumberOfPages();
  const legal = [empresa, site, CONFIG.empresa.razaoSocial, CONFIG.empresa.cnpj && `CNPJ ${CONFIG.empresa.cnpj}`].filter(Boolean).join(' · ');
  for (let i = 1; i <= total; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(...COR.borda); doc.setLineWidth(0.3); doc.line(M, 280, 210 - M, 280);
    fonte(8); cor(COR.tinta3);
    doc.text(legal, M, 285);
    doc.text(`Página ${i} de ${total}`, 210 - M, 285, { align: 'right' });
    doc.text(`Proposta para análise e confirmação da ${empresa}. Não é contrato, cobrança nem aceite.`, M, 289.5);
  }
  return doc;
}
