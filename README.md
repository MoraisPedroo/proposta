# Proposta comercial · Credencial Studio

Site estático, sem build, com a proposta comercial da DP Systems para o Credencial Studio 1.7.51. Endereço: <https://propostapardini.vercel.app>.

| Parte | O que mostra |
|---|---|
| Primeira tela | Convite direto para escolher os modelos. Os valores aparecem somente no resumo ao lado do catálogo. |
| O aplicativo (`/aplicativo`) | Página separada com vídeos curtos do Credencial Studio 1.7.51 e resumo dos recursos. |
| Modelos | Hermes Pardini tem prévias de frente e verso nas versões Normal, Aprendiz, Terceiro e Visitante. Todos os adicionais custam R$ 100,00 e começam desmarcados. |
| Envio | O cliente informa somente o **usuário da organização** (ex.: `nome.sobrenome`) e clica em **Enviar proposta**. O domínio `grupofleury` é fixo e segue no registro do Firestore. |
| Empresa | Dados da DP Systems: razão social, nome fantasia, CNPJ, localização e administração. |
| Área DP Systems (`/admin`) | Login e lista das propostas recebidas, com PDF e exclusão individual mediante confirmação. O PDF separa valores, condições e escopo; `docs/Proposta-Credencial-Studio-Exemplo.pdf` mostra uma proposta fictícia. |

O site não cobra, não gera Pix e não aceita contrato. A DP Systems dá retorno em até 2 dias úteis.

## Firebase (projeto `proposta-4cec7`)

Configurado em 08/12/2026:

- **Login por e-mail e senha:** ativado em Authentication.
- **Regras do banco:** `firestore.rules` permite criar propostas, mas reserva a leitura e a exclusão à conta da DP Systems. Alterações nessa regra só entram em vigor depois da publicação no Firebase.

### Conta da área de login

A conta é `admin@proposta.com`. O Firebase cadastra a conta por e-mail e senha; no site, o usuário `admin` é um atalho para esse e-mail. A senha é própria da área administrativa; não é a senha do Teams e nunca fica no código.

Para confirmar se a conta existe, abra o projeto `proposta-4cec7` no Firebase Console e vá a **Authentication → Usuários**. Se ela não existir, crie-a nessa tela com o e-mail acima e uma senha nova. Não compartilhe nem versione a senha.

A senha também pode ser trocada depois em **Authentication → Usuários**, no menu da conta.

Se trocar o e-mail da conta, troque também em `config.js` (`admin.email`) e em `firestore.rules` (função `ehAdmin`), e publique as regras de novo.

Para ativar a exclusão individual na área administrativa, publique o conteúdo atualizado de `firestore.rules` em **Firestore Database → Regras**. A regra permite `delete` somente para `ehAdmin()`; o Git e a Vercel não publicam as regras do Firebase.

### Propostas registradas

Cada proposta vira um documento na coleção `propostas`:

| Campo | Conteúdo |
|---|---|
| `codigo` | Código mostrado ao cliente depois do envio. |
| `cliente.usuario`, `cliente.dominio` | Usuário informado e domínio fixo `grupofleury`. |
| `itens` | Id, nome, `situacao` e `precoUnitario` de cada modelo selecionado. |
| `valores` | Aplicativo, artes, total e quantidades. |
| `versaoApp`, `origem`, `criadaEm` | Versão do app, endereço do site e data. |

Repetir o envio sem recarregar a página não grava outro documento. Depois de recarregar, um novo envio pode gerar outro registro. As propostas aparecem na área de login e em **Firestore Database → Dados**.

## Modelos e valores

- O aplicativo tem cobrança única de R$ 1.500,00.
- O modelo Hermes Pardini pode ser visualizado nas versões Normal, Aprendiz, Terceiro e Visitante; não entra na seleção nem no total de artes.
- Todos os outros modelos do catálogo custam R$ 100,00 cada. Nenhum começa selecionado, incluindo os quatro modelos Fleury.
- O total fica no resumo ao lado dos modelos selecionados. Após a seleção, ela permanece no navegador para que o cliente possa continuar depois.

Preços e lista de modelos ficam em `config.js`.

## Executar localmente

```powershell
cd "C:\Users\Pedro Morais\Documents\Projetos\proposta"
python -m http.server 8080
```

Abra <http://localhost:8080>; a área de login fica em <http://localhost:8080/admin.html>. Em localhost o Google Analytics fica desligado. As propostas enviadas ali também vão para o Firestore.

## Publicação

A Vercel publica de novo a cada push na branch `main`. O `vercel.json` faz três coisas:

- libera `/admin` sem o `.html`;
- envia `X-Robots-Tag: noindex`;
- guarda imagens e vídeos em cache por uma hora.

O `robots.txt` bloqueia buscadores.

## Arquivos

| Arquivo | Conteúdo |
|---|---|
| `config.js` | Preços, modelos, condições, dados da empresa, textos dos vídeos, conta da área de login e Firebase. É o único arquivo a editar no dia a dia. |
| `index.html`, `styles.css` | Página da proposta em tema claro, para celular e computador. |
| `app.js` | Catálogo, seleção, resumo e envio. |
| `aplicativo.html`, `app-page.js`, `tour.js` | Página separada de demonstração e seus vídeos. |
| `admin.html`, `admin.js` | Área DP Systems: login e lista de propostas. |
| `comum.js`, `pdf.js`, `firebase.js` | Funções comuns, PDF (jsPDF 2.5.1, só na área de login) e Firebase (SDK 10.12.2). |
| `assets/modelos/` | Prévias dos modelos geradas pelo Credencial Studio 1.7.51; as três versões adicionais do Hermes Pardini usam as faces renderizadas pelo aplicativo. |
| `assets/videos/` | Vídeos de 1120 × 680 e capas, gravados no aplicativo 1.7.51 com a base de demonstração. |
| `ferramentas/gravar-demo.ps1` | Script que gravou os vídeos. Ele abre o app com uma pasta de dados isolada e nunca envia nada à impressora. |
| `docs/` | Capturas do site. |

As pessoas das prévias, das telas e dos vídeos são fictícias. As fotos de "Ana Beatriz Moreira" e "Carlos Eduardo Nunes" foram criadas no Gemini.

Depois de trocar imagens ou vídeos, mude `VERSAO_ARQUIVOS` em `app.js` e `tour.js` para o navegador buscar a versão nova.
