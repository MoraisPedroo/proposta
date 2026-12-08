// =====================================================================================
// CONFIGURAÇÃO DA PROPOSTA — edite somente este arquivo.
// Preços, lista de modelos, situação de cada modelo, dados da empresa, condições e Firebase.
// =====================================================================================

export const CONFIG = {
  versaoApp: '1.7.51',

  empresa: {
    nome: 'DP Systems',
    nomeFantasia: 'Dp Systems',
    slogan: 'Tecnologia corporativa',
    descricao: 'Transformamos desafios complexos em software exclusivo. Engenharia on-demand para impulsionar qualquer modelo de negócio.',
    site: 'https://www.dpsystemsbrasil.com.br',
    razaoSocial: 'PEDRO HENRIQUE MORAIS DE ASSIS & CIA LTDA',
    cnpj: '65.147.732/0001-54',
    localizacao: 'Pinheiros, São Paulo - SP',
    situacao: 'Ativa',
    fundacao: '2026',
    administracao: ['Pedro H. Morais', 'Diego H. Pereira'],
    // Opcionais: aparecem nas condições e no PDF só quando preenchidos.
    email: '',
    telefone: '',
  },

  // Seção "O aplicativo": vídeos gravados no Credencial Studio 1.7.51 com a base de demonstração.
  // "video" é o nome dos arquivos em assets/videos/<video>.mp4 e <video>.webp (capa).
  aplicativo: {
    recursos: [
      { video: 'cadastro', icone: 'pessoa', titulo: 'Cadastro e prévia',
        resumo: 'Cada colaborador com nome, função, crachá, admissão, foto e modelo. A busca encontra por nome, crachá ou função, e a prévia mostra a frente e o verso na hora.',
        legenda: 'Busca, troca de pessoa e prévia da frente e do verso' },
      { video: 'foto', icone: 'foto', titulo: 'Fotos',
        resumo: 'A foto salva em C:\\FOTOS com o número do crachá entra sozinha no cadastro. O tamanho da foto pode ser ajustado em cada pessoa.',
        legenda: 'Ajuste do tamanho da foto e cadastro salvo' },
      { video: 'lote', icone: 'tabela', titulo: 'Cadastro em lote',
        resumo: 'Cole as linhas copiadas do Excel na tabela. Cada linha é conferida antes de salvar.',
        legenda: 'Quatro linhas coladas do Excel de uma vez' },
      { video: 'impressao', icone: 'impressora', titulo: 'Impressão na ZC300',
        resumo: 'Escolha as pessoas, defina as cópias e envie frente e verso para a Zebra ZC300.',
        legenda: 'Seleção das pessoas para imprimir' },
      { video: 'conferencia', icone: 'conferencia', titulo: 'Conferência',
        resumo: 'Antes de imprimir, a frente e o verso de cada cartão aparecem para conferência, um por um.',
        legenda: 'Conferência da frente e do verso, cartão a cartão' },
      { video: 'configuracoes', icone: 'ajustes', titulo: 'Configuração e backup',
        resumo: 'Faces do cartão, giro do verso, ajuste de posição, importação do Access e de CSV, exportação, pasta compartilhada e backup completo.',
        legenda: 'Ajustes de impressão, dados e backups' },
    ],
  },

  condicoes: {
    retorno: 'A DP Systems dá retorno em até 2 dias úteis.',
    // Opcionais: aparecem só quando preenchidos.
    pagamento: '',
    prazoEntrega: '',
    validadeProposta: '',
  },

  // Quem pede a proposta informa o usuário da organização e o domínio.
  solicitante: {
    exemploUsuario: 'pedro.assis',
    dominios: ['grupofleury', 'grupopardini'],   // sugestões; o cliente pode digitar outro
  },

  // Área de login (admin.html). A senha NÃO fica no site: ela é a da conta criada no
  // Firebase Authentication com o e-mail abaixo. O mesmo e-mail está em firestore.rules.
  admin: {
    usuario: 'admin',
    email: 'admin@proposta-4cec7.firebaseapp.com',
  },

  precos: {
    aplicativo: 1500,      // cobrança única
    arteElegivel: 100,     // valor desta fase, por modelo com escopo e base visual definidos
  },

  // Situação de cada modelo:
  //   'incluido'  → já disponibilizado; não entra na seleção.
  //   'elegivel'  → entra no total com o preço de precos.arteElegivel (ou "preco" do próprio modelo).
  //   'analise'   → "Sob análise": pode ser marcado, mas não entra no total (orçamento complementar).
  // Para liberar um modelo a R$ 100, troque 'analise' por 'elegivel'.
  // marcado: true → o modelo já vem marcado na primeira visita (o cliente pode desmarcar).
  // "imagem" é o nome das prévias em assets/modelos/<imagem>-frente.webp e -verso.webp.
  modelos: [
    { imagem: 'hermes-pardini', nome: 'Hermes Pardini', status: 'incluido',
      nota: 'Versão inicial já disponibilizada, com faixas Aprendiz, Terceiro e Visitante.' },

    // Pedido inicial do cliente
    { imagem: 'layout-grupo-fleury-corporativo', nome: 'Grupo Fleury · Corporativo', status: 'elegivel', destaque: 'Pedido inicial', marcado: true,
      nota: 'Verso com QR e número do cartão de acesso.' },
    { imagem: 'layout-fleury', nome: 'Fleury', status: 'elegivel', destaque: 'Pedido inicial', marcado: true,
      nota: 'Verso com QR e número do cartão de acesso.' },
    { imagem: 'layout-terceiro-grupo-fleury', nome: 'Terceiro · Grupo Fleury', status: 'elegivel', destaque: 'Pedido inicial', marcado: true,
      nota: 'Verso com QR e número do cartão de acesso.' },
    { imagem: 'layout-a-plus', nome: 'A+ Medicina Diagnóstica', status: 'elegivel', destaque: 'Pedido inicial', marcado: true,
      nota: 'Verso com QR e número do cartão de acesso.' },

    // Artes adaptadas à grade dos modelos Fleury (1.7.50); aguardam validação comercial
    { imagem: 'layout-cpc', nome: 'CPC', status: 'analise' },
    { imagem: 'layout-diagmax', nome: 'Diagmax', status: 'analise' },
    { imagem: 'layout-felippe-mattoso', nome: 'Clínica Felippe Mattoso', status: 'analise' },
    { imagem: 'layout-fertilidade', nome: 'Fertilidade', status: 'analise' },
    { imagem: 'layout-inlab', nome: 'Inlab', status: 'analise' },
    { imagem: 'layout-irn', nome: 'IRN', status: 'analise' },
    { imagem: 'layout-lafe', nome: 'Lafe', status: 'analise' },
    { imagem: 'layout-vita', nome: 'Vita', status: 'analise' },
    { imagem: 'layout-serdil-weinmann', nome: 'Serdil Weinmann', status: 'analise' },
    { imagem: 'layout-weinmann', nome: 'Weinmann', status: 'analise' },

    // Artes que pedem nova distribuição dos campos
    { imagem: 'layout-bioclinico', nome: 'Bioclínico', status: 'analise', nota: 'Posição dos campos a definir.' },
    { imagem: 'layout-cip', nome: 'CIP', status: 'analise', nota: 'Posição dos campos a definir.' },
    { imagem: 'layout-genesis', nome: 'Genesis', status: 'analise', nota: 'Posição dos campos a definir.' },
    { imagem: 'layout-marcelo-magalhaes', nome: 'Marcelo Magalhães', status: 'analise', nota: 'Posição dos campos a definir.' },
    { imagem: 'layout-pretti', nome: 'Pretti', status: 'analise', nota: 'Posição dos campos a definir.' },
    { imagem: 'layout-saha', nome: 'Hospital SAHA', status: 'analise', nota: 'Posição dos campos a definir.' },
    { imagem: 'layout-sao-lucas-sc', nome: 'São Lucas · SC', status: 'analise', nota: 'Posição dos campos a definir.' },
    { imagem: 'layout-sao-lucas-sp', nome: 'São Lucas · SP', status: 'analise', nota: 'Posição dos campos a definir.' },

    // Só a frente foi fornecida
    { imagem: 'layout-campana-pardini-express', nome: 'Campana · Pardini Express', status: 'analise', nota: 'Verso ainda sem arte.' },
    { imagem: 'layout-moacir', nome: 'Clínica Dr. Moacir Cunha', status: 'analise', nota: 'Verso ainda sem arte.' },
    { imagem: 'layout-retina-clinic', nome: 'Retina Clinic', status: 'analise', nota: 'Verso ainda sem arte.' },

    // Modelos anteriores com arte pronta no aplicativo; preço desta fase ainda não confirmado
    { imagem: 'diagnostika', nome: 'Diagnostika', status: 'analise' },
    { imagem: 'dle', nome: 'DLE', status: 'analise' },
    { imagem: 'toxicologia', nome: 'Toxicologia Pardini', status: 'analise' },
    { imagem: 'centro-medicina', nome: 'Centro de Medicina', status: 'analise' },
    { imagem: 'labclass', nome: 'Labclass', status: 'analise' },
    { imagem: 'pardis', nome: 'Pardis', status: 'analise' },
    { imagem: 'odivania', nome: 'Clínica Dra. Odivânia', status: 'analise' },
    { imagem: 'ecoar', nome: 'Ecoar', status: 'analise' },
    { imagem: 'iacs', nome: 'IACS', status: 'analise' },
    { imagem: 'paulo-azevedo', nome: 'Laboratório Paulo C. Azevedo', status: 'analise' },
    { imagem: 'csv', nome: 'CSV', status: 'analise' },
    { imagem: 'hugo', nome: 'Laboratório Hugo', status: 'analise' },
    { imagem: 'methodos', nome: 'Méthodos', status: 'analise' },
    { imagem: 'padrao-rosa', nome: 'Padrão Medicina Diagnóstica', status: 'analise' },
  ],

  // Banco de dados das propostas (Cloud Firestore). As chaves web do Firebase são públicas por natureza;
  // quem protege os dados são as regras em firestore.rules.
  firebase: {
    ativo: true,
    colecao: 'propostas',
    analytics: true,          // Google Analytics; fica desligado em localhost
    config: {
      apiKey: 'AIzaSyCrgszkFdvivUyPq7Lyou8VEn_W1b5FtNk',
      authDomain: 'proposta-4cec7.firebaseapp.com',
      projectId: 'proposta-4cec7',
      storageBucket: 'proposta-4cec7.firebasestorage.app',
      messagingSenderId: '1097825960958',
      appId: '1:1097825960958:web:d49fc39337bf021b7cb6af',
      measurementId: 'G-GW75NVH1TH',
    },
  },
};
