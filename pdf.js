// Proposta comercial compacta em uma página A4, gerada na área administrativa.
import { CONFIG } from './config.js';
import { moeda as moedaBr, espacos, siteCurto } from './comum.js';

const JSPDF_URL = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
const miniaturas = new Map();

function carregarJsPdf() {
  if (window.jspdf && window.jspdf.jsPDF) return Promise.resolve(window.jspdf.jsPDF);
  return new Promise((resolver, rejeitar) => {
    const script = document.createElement('script');
    script.src = JSPDF_URL;
    script.async = true;
    script.onload = () => (window.jspdf && window.jspdf.jsPDF
      ? resolver(window.jspdf.jsPDF) : rejeitar(new Error('jsPDF indisponível')));
    script.onerror = () => rejeitar(new Error('Não foi possível carregar o gerador de PDF.'));
    document.head.append(script);
  });
}

// A prévia é convertida para JPEG pequeno: jsPDF não depende do suporte a WebP.
function miniaturaDoModelo(item) {
  const modelo = CONFIG.modelos.find((m) => (m.id || m.imagem) === item.id || m.nome === item.nome);
  if (!modelo || typeof Image === 'undefined') return Promise.resolve(null);
  const caminho = new URL('assets/modelos/' + modelo.imagem + '-frente.webp', import.meta.url).href;
  if (!miniaturas.has(caminho)) {
    miniaturas.set(caminho, new Promise((resolver) => {
      const imagem = new Image();
      imagem.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 76;
          canvas.height = 120;
          canvas.getContext('2d').drawImage(imagem, 0, 0, 76, 120);
          resolver(canvas.toDataURL('image/jpeg', 0.76));
        } catch {
          resolver(null);
        }
      };
      imagem.onerror = () => resolver(null);
      imagem.src = caminho;
    }));
  }
  return miniaturas.get(caminho);
}

const COR = {
  marinho: [15, 23, 42],
  texto: [30, 41, 59],
  secundario: [71, 85, 105],
  discreto: [100, 116, 139],
  azul: [35, 80, 170],
  azulClaro: [239, 246, 255],
  cinza: [241, 245, 249],
  borda: [203, 213, 225],
  branco: [255, 255, 255],
};

export async function gerarPdf(p) {
  const JsPDF = await carregarJsPdf();
  const imagens = await Promise.all(p.itens.map(miniaturaDoModelo));
  const doc = new JsPDF({ unit: 'mm', format: 'a4', compress: true });
  doc.setLineHeightFactor(1.18);
  doc.setProperties({
    title: 'Proposta Credencial Studio ' + p.codigo,
    subject: 'Proposta comercial do Credencial Studio',
    author: CONFIG.empresa.nome,
    creator: 'Credencial Studio',
  });

  const M = 15;
  const W = 180;
  const R = M + W;
  const emissao = p.data instanceof Date ? p.data : new Date(p.data || Date.now());
  const data = emissao.toLocaleDateString('pt-BR');
  const validade = CONFIG.condicoes.validadeProposta || 'Válida por 10 dias';
  const versao = CONFIG.versaoApp;
  const compacto = p.itens.length > 15;
  let y = 0;

  function fonte(tamanho, negrito = false, cor = COR.texto) {
    doc.setFont('helvetica', negrito ? 'bold' : 'normal');
    doc.setFontSize(tamanho);
    doc.setTextColor(...cor);
  }
  function linhas(texto, largura, tamanho, negrito = false) {
    fonte(tamanho, negrito);
    return doc.splitTextToSize(espacos(String(texto)), largura);
  }
  function linhasAjustadas(texto, largura, tamanho, maxLinhas, minimo = 5.4) {
    let atual = tamanho;
    let partes = linhas(texto, largura, atual);
    while (partes.length > maxLinhas && atual > minimo) {
      atual -= 0.25;
      partes = linhas(texto, largura, atual);
    }
    return { partes, tamanho: atual };
  }
  function titulo(numero, texto) {
    y += compacto ? 2.4 : 3.5;
    doc.setFillColor(...COR.azul);
    doc.roundedRect(M, y, 6, 5.4, 1, 1, 'F');
    fonte(7, true, COR.branco);
    doc.text(numero, M + 3, y + 3.7, { align: 'center' });
    fonte(compacto ? 9 : 9.5, true, COR.marinho);
    doc.text(texto, M + 9, y + 4.2);
    y += compacto ? 6.7 : 8;
  }
  function linhaSimples(rotulo, valor, altura = 8.2, destaque = false) {
    if (destaque) {
      doc.setFillColor(...COR.cinza);
      doc.rect(M, y, W, altura, 'F');
      doc.setDrawColor(...COR.marinho);
      doc.setLineWidth(0.8);
      doc.line(M, y, R, y);
    } else {
      doc.setDrawColor(...COR.borda);
      doc.setLineWidth(0.18);
      doc.line(M, y + altura, R, y + altura);
    }
    fonte(destaque ? 10 : 8.4, destaque, destaque ? COR.marinho : COR.texto);
    doc.text(rotulo, M + 3, y + altura * 0.67);
    fonte(destaque ? 13 : 8.8, true, destaque ? COR.marinho : COR.texto);
    doc.text(valor, R - 3, y + altura * 0.67, { align: 'right' });
    y += altura;
  }

  // Cabeçalho e identificação.
  doc.setFillColor(...COR.marinho);
  doc.rect(0, 0, 210, 25, 'F');
  fonte(16, true, COR.branco);
  doc.text('Proposta comercial', M, 11);
  fonte(8.5, false, [203, 213, 225]);
  doc.text('Credencial Studio · versão ' + versao, M, 18);
  fonte(11, true, COR.branco);
  doc.text(CONFIG.empresa.nome, R, 11, { align: 'right' });
  const site = siteCurto();
  if (site) {
    fonte(8, false, [203, 213, 225]);
    doc.text(site, R, 18, { align: 'right' });
    doc.link(R - doc.getTextWidth(site), 14.5, doc.getTextWidth(site), 5, { url: CONFIG.empresa.site });
  }

  doc.setFillColor(...COR.cinza);
  doc.roundedRect(M, 28.5, W, 12.5, 1.8, 1.8, 'F');
  const metadados = [
    ['CÓDIGO DA PROPOSTA', p.codigo],
    ['DATA DE EMISSÃO', data],
    ['VALIDADE', validade],
  ];
  metadados.forEach(([rotulo, valor], indice) => {
    const x = M + 4 + indice * 59;
    fonte(6.8, true, COR.discreto);
    doc.text(rotulo, x, 33);
    const ajustado = linhasAjustadas(valor, 55, 8.5, 1, 6.5);
    fonte(ajustado.tamanho, true, COR.marinho);
    doc.text(ajustado.partes[0], x, 38.2);
  });

  fonte(7, true, COR.discreto);
  doc.text('PREPARADA PARA', M, 46);
  const solicitante = p.cliente.usuario + (p.cliente.dominio ? ' · ' + p.cliente.dominio : '');
  const nome = linhasAjustadas(solicitante, 145, 9, 1, 6.5);
  fonte(nome.tamanho, true, COR.marinho);
  doc.text(nome.partes[0], M + 32, 46);

  const introducao = 'Este documento formaliza o licenciamento do Credencial Studio (versão ' +
    versao + ', já implantada com o layout padrão Hermes Pardini) e consolida os modelos de crachás adicionais selecionados para a operação.';
  const intro = linhas(introducao, W, 8.2);
  fonte(8.2, false, COR.secundario);
  doc.text(intro, M, 52);
  y = 52 + intro.length * 3.7;

  // Composição financeira. As miniaturas sempre representam a frente do modelo.
  titulo('01', 'Resumo financeiro');
  doc.setFillColor(...COR.azulClaro);
  doc.rect(M, y, W, 6.4, 'F');
  fonte(7, true, COR.secundario);
  doc.text('ITEM / MODELO', M + 3, y + 4.3);
  doc.text('VALOR', R - 3, y + 4.3, { align: 'right' });
  y += 6.4;
  linhaSimples('Aplicativo Credencial Studio · licença', moedaBr(p.valores.aplicativo), 8.3);
  linhaSimples('Hermes Pardini · Normal, Aprendiz, Terceiro e Visitante', 'Gratuito', 8.3);

  if (p.itens.length) {
    const quantidade = p.itens.length;
    const colunas = quantidade <= 6 ? 2 : quantidade <= 12 ? 3 : quantidade <= 24 ? 4 : 5;
    const espaco = colunas === 5 ? 1.5 : 2.5;
    const largura = (W - (colunas - 1) * espaco) / colunas;
    const altura = colunas === 2 ? 12.2 : colunas === 3 ? 10.2 : colunas === 4 ? 8.2 : 6.6;
    const fotoW = colunas === 2 ? 7.3 : colunas === 3 ? 6.1 : colunas === 4 ? 4.8 : 3.8;
    const fotoH = altura - 0.8;
    const fonteNome = colunas === 2 ? 7.4 : colunas === 3 ? 6.9 : colunas === 4 ? 6.3 : 5.9;
    const baseY = y;
    const linhasGrade = Math.ceil(quantidade / colunas);
    doc.setFillColor(...COR.cinza);
    doc.rect(M, baseY, W, linhasGrade * altura, 'F');
    p.itens.forEach((item, indice) => {
      const coluna = indice % colunas;
      const linha = Math.floor(indice / colunas);
      const x = M + coluna * (largura + espaco);
      const posY = baseY + linha * altura;
      if (imagens[indice]) {
        try { doc.addImage(imagens[indice], 'JPEG', x + 0.5, posY + 0.4, fotoW, fotoH); } catch { /* nome permanece legível */ }
      }
      const nomeX = x + fotoW + 2;
      const precoReservado = colunas <= 4 ? 14 : 0;
      const nomeLargura = largura - fotoW - 3.5 - precoReservado;
      const ajustado = linhasAjustadas(item.nome, nomeLargura, fonteNome, 2, 5.1);
      fonte(ajustado.tamanho, false, COR.texto);
      doc.text(ajustado.partes, nomeX, posY + (colunas === 5 ? 2.8 : 4));
      if (colunas <= 4) {
        fonte(colunas <= 2 ? 7 : 6.2, true, COR.marinho);
        doc.text(item.precoCentavos == null ? 'A orçar' : moedaBr(item.precoCentavos),
          x + largura - 1, posY + altura / 2 + 1, { align: 'right' });
      }
    });
    y += linhasGrade * altura;
    const precoPorModelo = typeof p.itens[0].precoCentavos === 'number' &&
      p.itens.every((item) => item.precoCentavos === p.itens[0].precoCentavos)
      ? ' · ' + moedaBr(p.itens[0].precoCentavos) + ' por modelo' : '';
    linhaSimples('Modelos adicionais (' + quantidade + ')' + precoPorModelo, moedaBr(p.valores.artes), 7);
  }
  linhaSimples('TOTAL', moedaBr(p.valores.total), 10.5, true);

  // Recursos incluídos em duas colunas.
  titulo('02', 'Incluído no aplicativo');
  const recursos = [
    ['01', 'Cadastro individual e busca'],
    ['02', 'Cadastro em lote via Excel'],
    ['03', 'Fotos vinculadas em C:\\FOTOS'],
    ['04', 'Prévia de frente e verso'],
    ['05', 'Impressão na Zebra ZC300'],
    ['06', 'Backup e importação CSV/Access'],
  ];
  const recursoH = compacto ? 5.5 : 6.6;
  recursos.forEach(([badge, texto], indice) => {
    const coluna = indice % 2;
    const linha = Math.floor(indice / 2);
    const x = M + coluna * 91;
    const posY = y + linha * recursoH;
    doc.setFillColor(...COR.azulClaro);
    doc.roundedRect(x, posY + 0.2, 6, 4.6, 1, 1, 'F');
    fonte(6.5, true, COR.azul);
    doc.text(badge, x + 3, posY + 3.5, { align: 'center' });
    fonte(compacto ? 7 : 7.8, false, COR.texto);
    doc.text(texto, x + 9, posY + 3.7);
  });
  y += 3 * recursoH;

  titulo('03', 'Condições e implantação');
  const condicoes = [
    ['Retorno e faturamento', 'Análise da DP Systems em até 2 dias úteis; depois, dados para Pix, boleto ou transferência e emissão de NFS-e.'],
    ['Validação de artes e campos', 'Etapa obrigatória de revisão e confirmação individual de textos, fotos e códigos antes da liberação definitiva.'],
    ['Testes e homologação física', 'Bateria de testes e validação do crachá físico na Zebra ZC300 do cliente, garantindo alinhamento e qualidade.'],
    ['Implantação e treinamento', 'Configuração no posto de trabalho e treinamento remoto ou presencial, conforme combinado, para a equipe responsável.'],
    ['Suporte técnico', 'Atendimento remoto em horário comercial, auxílio na impressão e acompanhamento pós-implantação.'],
  ];
  condicoes.forEach(([rotulo, texto], indice) => {
    const fonteCorpo = compacto ? 6.5 : 7.4;
    const corpo = linhas(texto, W - 49, fonteCorpo);
    const linhaH = compacto ? 2.45 : 2.9;
    const altura = Math.max(compacto ? 5.4 : 6.8, corpo.length * linhaH + 1.6);
    fonte(compacto ? 6.8 : 7.5, true, COR.marinho);
    doc.text(rotulo, M + 1, y + 3.3);
    fonte(fonteCorpo, false, COR.secundario);
    doc.text(corpo, M + 46, y + 3.3);
    if (indice < condicoes.length - 1) {
      doc.setDrawColor(...COR.borda);
      doc.setLineWidth(0.15);
      doc.line(M, y + altura, R, y + altura);
    }
    y += altura;
  });

  titulo('04', 'Garantia e evoluções');
  const garantia = [
    ['Correção de defeito', 'Quando uma função descrita nesta proposta falhar na versão ' + versao + ', o ajuste é feito sem custo como garantia do que foi entregue.'],
    ['Nova solicitação ou evolução', 'Novas artes, mudanças de layout ou campos após a homologação, recursos e integrações serão orçados em nova proposta ou por horas técnicas.'],
  ];
  const garantiaH = compacto ? 13 : 16;
  garantia.forEach(([rotulo, texto], indice) => {
    const x = M + indice * 91;
    doc.setFillColor(...COR.cinza);
    doc.roundedRect(x, y, 88, garantiaH, 1.5, 1.5, 'F');
    fonte(compacto ? 7 : 7.7, true, COR.marinho);
    doc.text(rotulo, x + 3, y + 4);
    const corpo = linhasAjustadas(texto, 82, compacto ? 6.4 : 7, 3, 5.7);
    fonte(corpo.tamanho, false, COR.secundario);
    doc.text(corpo.partes, x + 3, y + 7.5);
  });
  y += garantiaH;

  // Quadro opcional de aceite, sem substituir a análise técnica da DP Systems.
  y += compacto ? 2.5 : 3.5;
  const aceiteH = compacto ? 22 : 27;
  doc.setDrawColor(...COR.borda);
  doc.setLineWidth(0.25);
  doc.roundedRect(M, y, W, aceiteH, 2, 2, 'S');
  fonte(compacto ? 8 : 8.5, true, COR.marinho);
  doc.text('Aprovação da Proposta (Opcional para agilizar o atendimento)', M + 4, y + 4.6);
  const textoAceite = 'Caso esteja de acordo com os valores e condições acima, assine abaixo e devolva este documento. Após a análise técnica da DP Systems (em até 2 dias úteis), seguiremos com o faturamento.';
  const aceite = linhasAjustadas(textoAceite, W - 8, compacto ? 6.5 : 7.1, 2, 6.1);
  fonte(aceite.tamanho, false, COR.secundario);
  doc.text(aceite.partes, M + 4, y + (compacto ? 8.2 : 9.5));
  const camposY = y + (compacto ? 15.6 : 19);
  fonte(compacto ? 6.8 : 7.5, false, COR.texto);
  doc.text('Data: ____/____/' + emissao.getFullYear(), M + 4, camposY);
  doc.text('Nome / Cargo: ______________________________', M + 48, camposY);
  doc.text('Assinatura: __________________________________________', M + 4, camposY + (compacto ? 4 : 5));
  y += aceiteH;

  // Uma página é uma exigência deste documento. Nunca cria página adicional.
  if (y > 278) throw new Error('O conteúdo selecionado não cabe com legibilidade em uma página A4.');
  doc.setDrawColor(...COR.borda);
  doc.setLineWidth(0.25);
  doc.line(M, 282, R, 282);
  const legal = [CONFIG.empresa.razaoSocial, CONFIG.empresa.cnpj && 'CNPJ ' + CONFIG.empresa.cnpj]
    .filter(Boolean).join(' · ');
  fonte(7, true, COR.marinho);
  doc.text(CONFIG.empresa.nome, M, 287);
  fonte(7, false, COR.discreto);
  if (site) doc.text(site, R, 287, { align: 'right' });
  const legalAjustado = linhasAjustadas(legal, W, 6.8, 1, 5.8);
  fonte(legalAjustado.tamanho, false, COR.discreto);
  doc.text(legalAjustado.partes[0], M, 292);
  return doc;
}
