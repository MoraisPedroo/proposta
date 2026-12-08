// Firebase: registro das propostas no Cloud Firestore, login da área DP Systems e Google Analytics.
// Carregado sob demanda. A configuração fica em config.js.
import { CONFIG } from './config.js';

const VERSAO = '10.12.2';
const BASE = `https://www.gstatic.com/firebasejs/${VERSAO}`;
let aplicativo;

function app() {
  if (!aplicativo) {
    aplicativo = import(`${BASE}/firebase-app.js`).then(({ initializeApp }) => initializeApp(CONFIG.firebase.config));
  }
  return aplicativo;
}

async function firestore() {
  const [instancia, f] = await Promise.all([app(), import(`${BASE}/firebase-firestore.js`)]);
  return { banco: f.getFirestore(instancia), f };
}

async function autenticacao() {
  const [instancia, m] = await Promise.all([app(), import(`${BASE}/firebase-auth.js`)]);
  return { auth: m.getAuth(instancia), m };
}

// Página pública da proposta: visitantes só criam documentos.
export async function registrarProposta(documento) {
  const { banco, f } = await firestore();
  const ref = await f.addDoc(f.collection(banco, CONFIG.firebase.colecao), { ...documento, criadaEm: f.serverTimestamp() });
  return ref.id;
}

// Área DP Systems (admin.html).
export async function entrarAdmin(email, senha) {
  const { auth, m } = await autenticacao();
  await m.setPersistence(auth, m.browserSessionPersistence);   // sai ao fechar a aba
  return m.signInWithEmailAndPassword(auth, email, senha);
}

export async function sairAdmin() {
  const { auth, m } = await autenticacao();
  return m.signOut(auth);
}

export async function observarAdmin(aoMudar) {
  const { auth, m } = await autenticacao();
  return m.onAuthStateChanged(auth, aoMudar);
}

export async function listarPropostas(maximo = 500) {
  const { banco, f } = await firestore();
  const consulta = f.query(f.collection(banco, CONFIG.firebase.colecao), f.orderBy('criadaEm', 'desc'), f.limit(maximo));
  const resultado = await f.getDocs(consulta);
  return resultado.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function apagarProposta(id) {
  const { banco, f } = await firestore();
  return f.deleteDoc(f.doc(banco, CONFIG.firebase.colecao, id));
}

export async function iniciarAnalytics() {
  const instancia = await app();
  const { getAnalytics, isSupported } = await import(`${BASE}/firebase-analytics.js`);
  if (await isSupported()) getAnalytics(instancia);
}
