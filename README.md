# Proposta comercial · Credencial Studio

Site estático, sem build, com a proposta comercial da DP Systems para o Credencial Studio 1.7.51. Endereço: <https://propostapardini.vercel.app>.

| Parte | O que mostra |
|---|---|
| Primeira tela | Convite direto para escolher os modelos. Os valores aparecem somente no resumo ao lado do catálogo. |
| O aplicativo (`/aplicativo`) | Página separada com vídeos curtos do Credencial Studio 1.7.51 e resumo dos recursos. |
| Modelos | Hermes Pardini tem prévias de frente e verso nas versões Normal, Aprendiz, Terceiro e Visitante. Todos os adicionais custam R$ 100,00 e começam desmarcados. |
| Envio | O cliente informa somente o **usuário da organização** (ex.: `pedro.assis`) e clica em **Enviar proposta**. O domínio `grupofleury` é fixo e segue no registro do Firestore. |
| Empresa | Dados da DP Systems: razão social, nome fantasia, CNPJ, localização e administração. |
| Área DP Systems (`/admin`) | Login e lista das propostas recebidas, com o PDF de cada uma. |

O site não cobra, não gera Pix e não aceita contrato. A DP Systems dá retorno em até 2 dias úteis.

## Firebase (projeto `proposta-4cec7`)

Configurado em 08/12/2026:

- **Login por e-mail e senha:** ativado em Authentication.
- **Regras do banco:** `firestore.rules` publicado. O site só cria propostas, só a conta da DP Systems lê, e ninguém altera nem apaga pelo navegador.

### Conta da área de login

A conta é `admin@proposta-4cec7.firebaseapp.com`. No site, quem digita o usuário `admin` entra com esse e-mail. A senha fica só no Firebase, nunca no código.

Para criar a conta, rode uma vez no PowerShell, trocando `SENHA` pela senha combinada:

```powershell
Invoke-RestMethod -Method Post -Uri "https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=AIzaSyCrgszkFdvivUyPq7Lyou8VEn_W1b5FtNk" -ContentType "application/json" -Body '{"email":"admin@proposta-4cec7.firebaseapp.com","password":"SENHA"}' | Select-Object email
```

A senha também pode ser trocada depois em **Authentication → Usuários**, no menu da conta.

Se trocar o e-mail da conta, troque também em `config.js` (`admin.email`) e em `firestore.rules` (função `ehAdmin`), e publique as regras de novo.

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
