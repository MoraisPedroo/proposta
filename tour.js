import { CONFIG } from './config.js';
const VERSAO_ARQUIVOS = '20261208b';
const arquivo = (caminho) => `${caminho}?v=${VERSAO_ARQUIVOS}`;
const $ = (sel) => document.querySelector(sel);
function el(tag, atributos = {}, ...filhos) {
  const no = document.createElement(tag);
  for (const [k, v] of Object.entries(atributos)) no.setAttribute(k, String(v));
  for (const filho of filhos.flat()) if (filho !== null && filho !== undefined) no.append(filho);
  return no;
}
function svg(conteudo) {
  const no = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  no.setAttribute('viewBox', '0 0 24 24');
  no.setAttribute('aria-hidden', 'true');
  no.innerHTML = conteudo;
  return no;
}

const ICONES = {
  pessoa: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.6-4 4.6-6 8-6s6.4 2 8 6"/>',
  foto: '<rect x="3" y="6" width="18" height="14" rx="2"/><circle cx="12" cy="13" r="3.5"/><path d="M8 6l1.5-2h5L16 6"/>',
  tabela: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16"/>',
  impressora: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
  conferencia: '<rect x="3" y="4" width="8" height="12" rx="1.5"/><rect x="13" y="4" width="8" height="12" rx="1.5"/><path d="M8 20h8"/>',
  ajustes: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
};

export function iniciarTour() {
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

