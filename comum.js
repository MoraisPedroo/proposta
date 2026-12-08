// Funções usadas pela página da proposta, pelo PDF e pela área de login.
import { CONFIG } from './config.js';

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const moeda = (centavos) => brl.format(centavos / 100);
// Troca espaços especiais (como o espaço fixo do "R$") por espaço comum, sem mexer nas quebras de linha.
export const espacos = (texto) => String(texto).replace(/[^\S\n]/g, ' ');
export const siteCurto = () => (CONFIG.empresa.site || '').replace(/^https?:\/\//, '').replace(/\/$/, '');

// Condições preenchidas no config, na ordem em que aparecem no site e no PDF.
export function condicoes() {
  const contato = [CONFIG.empresa.email, CONFIG.empresa.telefone].filter(Boolean).join(' · ');
  return [
    ['Prazo de resposta', CONFIG.condicoes.retorno],
    ['Pagamento', CONFIG.condicoes.pagamento],
    ['Prazo de entrega', CONFIG.condicoes.prazoEntrega],
    ['Validade da proposta', CONFIG.condicoes.validadeProposta],
    ['Contato', contato],
  ].filter(([, valor]) => valor);
}

// Converte um documento salvo no Firestore (valores em reais) para o formato usado no PDF (centavos).
export function propostaDoDocumento(d) {
  const centavos = (v) => (typeof v === 'number' ? Math.round(v * 100) : null);
  const cliente = d.cliente || {};
  const valores = d.valores || {};
  const itens = (d.itens || []).map((i) => ({ id: i.id, nome: i.nome, situacao: i.situacao, precoCentavos: centavos(i.precoUnitario) }));
  return {
    codigo: d.codigo || d.id,
    data: d.criadaEm && typeof d.criadaEm.toDate === 'function' ? d.criadaEm.toDate() : new Date(),
    cliente: { usuario: cliente.usuario || cliente.nome || '-', dominio: cliente.dominio || cliente.empresa || '-' },
    itens,
    valores: {
      aplicativo: centavos(valores.aplicativo) ?? 0,
      artes: centavos(valores.artes) ?? 0,
      total: centavos(valores.total) ?? 0,
      quantidade: valores.quantidadeArtes ?? itens.length,
      comPreco: valores.quantidadeComPreco ?? itens.filter((i) => i.situacao === 'elegivel').length,
      sobAnalise: valores.quantidadeSobAnalise ?? itens.filter((i) => i.situacao !== 'elegivel').length,
    },
  };
}
