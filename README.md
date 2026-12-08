# Proposta comercial · Credencial Studio

Site estático, sem build, com a proposta comercial da DP Systems para o Credencial Studio 1.7.51. Endereço: <https://propostapardini.vercel.app>.

| Parte | O que mostra |
|---|---|
| Primeira tela | A proposta inicial (aplicativo, modelo Hermes Pardini incluído e os quatro modelos do pedido inicial, total de R$ 1.900,00) e como os valores funcionam. Cabe inteira em um notebook de 1366 × 600 sem rolar. |
| O aplicativo | Vídeos curtos gravados no próprio Credencial Studio 1.7.51, com pessoas fictícias, e um resumo de cada recurso ao lado. |
| Modelos | Catálogo com frente e verso de cada modelo. Os quatro do pedido inicial já vêm marcados; o resumo mostra o total em reais na hora. |
| Envio | O cliente informa o **usuário da organização** (ex.: `pedro.assis`) e o **domínio** (ex.: `grupofleury`) e clica em **Enviar proposta**. A proposta fica registrada no Firestore. |
| Empresa | Dados da DP Systems: razão social, nome fantasia, CNPJ, localização e administração. |
| Área DP Systems (`/admin`) | Login e lista das propostas recebidas, com o PDF de cada uma. |

O site não cobra, não gera Pix e não aceita contrato. A DP Systems dá retorno em até 2 dias úteis.

![Primeira tela em 1366 × 600](docs/captura-notebook-inicio.png)
![O aplicativo](docs/captura-notebook-aplicativo.png)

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
| `cliente.usuario`, `cliente.dominio` | Quem enviou a proposta. |
| `itens` | Id, nome, `situacao` e `precoUnitario` de cada modelo (`null` quando está sob análise). |
| `valores` | Aplicativo, artes, total e quantidades. |
| `versaoApp`, `origem`, `criadaEm` | Versão do app, endereço do site e data. |

Enviar de novo a mesma proposta, com o mesmo usuário, o mesmo domínio e a mesma seleção, não grava outro documento. As propostas aparecem na área de login e em **Firestore Database → Dados**.

## Situação dos modelos (1.7.51)

| Situação no site | Modelos | Observação |
|---|---|---|
| Incluído | Hermes Pardini | Versão inicial já disponibilizada. |
| R$ 100,00, já marcados | Grupo Fleury · Corporativo, Fleury, Terceiro · Grupo Fleury, A+ Medicina Diagnóstica | Pedido inicial. Arte pronta no 1.7.51, ainda sem prova em cartão físico na ZC300. O verso usa o número do cartão de acesso. |
| Sob análise | CPC, Diagmax, Clínica Felippe Mattoso, Fertilidade, Inlab, IRN, Lafe, Vita, Serdil Weinmann, Weinmann | Arte adaptada à grade Fleury, aguardando validação comercial. |
| Sob análise | Bioclínico, CIP, Genesis, Marcelo Magalhães, Pretti, Hospital SAHA, São Lucas · SC, São Lucas · SP | Posição dos campos a definir. |
| Sob análise | Campana · Pardini Express, Clínica Dr. Moacir Cunha, Retina Clinic | Só a frente tem arte. |
| Sob análise | Diagnostika, DLE, Toxicologia Pardini, Centro de Medicina, Labclass, Pardis, Clínica Dra. Odivânia, Ecoar, IACS, Laboratório Paulo C. Azevedo, CSV, Laboratório Hugo, Méthodos, Padrão Medicina Diagnóstica | Modelos anteriores com arte pronta; preço desta fase não confirmado. |

Em `config.js`:

- **Liberar a R$ 100:** troque `status: 'analise'` por `status: 'elegivel'`.
- **Preço próprio:** acrescente `preco: 150`.
- **Já vir marcado:** acrescente `marcado: true`.

Os preços ficam em `precos`, o prazo de retorno em `condicoes.retorno` e os dados da empresa em `empresa`.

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
| `index.html`, `styles.css` | Página da proposta, em tema escuro, para celular e computador. |
| `app.js` | Proposta inicial, vídeos, catálogo, resumo e envio. |
| `admin.html`, `admin.js` | Área DP Systems: login e lista de propostas. |
| `comum.js`, `pdf.js`, `firebase.js` | Funções comuns, PDF (jsPDF 2.5.1, só na área de login) e Firebase (SDK 10.12.2). |
| `assets/modelos/` | Prévias de 380 × 602 px geradas pelo Credencial Studio 1.7.51 (`Core.Render`). |
| `assets/videos/` | Vídeos de 1120 × 680 e capas, gravados no aplicativo 1.7.51 com a base de demonstração. |
| `ferramentas/gravar-demo.ps1` | Script que gravou os vídeos. Ele abre o app com uma pasta de dados isolada e nunca envia nada à impressora. |
| `docs/` | Capturas do site. |

As pessoas das prévias, das telas e dos vídeos são fictícias. As fotos de "Ana Beatriz Moreira" e "Carlos Eduardo Nunes" foram criadas no Gemini.

Depois de trocar imagens ou vídeos, mude `VERSAO_ARQUIVOS` em `app.js` para o navegador buscar a versão nova.
