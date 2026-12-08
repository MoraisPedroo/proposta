// Firebase: registro das propostas no Cloud Firestore e Google Analytics.
// Carregado sob demanda pelo app.js. A configuração fica em config.js.
import { CONFIG } from './config.js';

const VERSAO = '10.12.2';
const BASE = `https://www.gstatic.com/firebasejs/${VERSAO}`;
let aplicativo;

async function app() {
  if (!aplicativo) {
    aplicativo = import(`${BASE}/firebase-app.js`).then(({ initializeApp }) => initializeApp(CONFIG.firebase.config));
  }
  return aplicativo;
}

export async function registrarProposta(documento) {
  const instancia = await app();
  const { getFirestore, collection, addDoc, serverTimestamp } = await import(`${BASE}/firebase-firestore.js`);
  const banco = getFirestore(instancia);
  const ref = await addDoc(collection(banco, CONFIG.firebase.colecao), { ...documento, criadaEm: serverTimestamp() });
  return ref.id;
}

export async function iniciarAnalytics() {
  const instancia = await app();
  const { getAnalytics, isSupported } = await import(`${BASE}/firebase-analytics.js`);
  if (await isSupported()) getAnalytics(instancia);
}
