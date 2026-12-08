# Proposta comercial · Credencial Studio

Site estático, sem build, com a proposta comercial do Credencial Studio 1.7.51.

- **Primeira tela:** apresentação do aplicativo, valores e telas do app em abas (Cadastros, Cadastro em lote e Conferência). Cabe inteira em um notebook de 1366 × 600 sem rolar.
- **Catálogo:** modelos com prévia de frente e verso. Os quatro do pedido inicial já vêm marcados, e o resumo mostra o total em reais na hora.
- **Envio:** o cliente informa só o **usuário da organização** (ex.: `pedro.assis`) e o **domínio** (ex.: `grupofleury` ou `grupopardini`). Depois gera o PDF ou copia o resumo em texto. A proposta fica registrada no Cloud Firestore.
- **Área DP Systems (`/admin`):** login com usuário e senha e lista das propostas recebidas, com o PDF de cada uma.

O site não cobra, não gera Pix e não aceita contrato. A DP Systems dá retorno em até 2 dias úteis.

![Primeira tela em 1366 × 600](docs/captura-notebook-inicio.png)
![Catálogo e resumo em 1366 × 600](docs/captura-notebook-modelos.png)

## Antes de enviar o link ao cliente

No [console do Firebase](https://console.firebase.google.com/project/proposta-4cec7), siga estes passos.

1. **Ative o login por e-mail e senha.** Abra **Authentication → Começar → Método de login → E-mail/senha**, ative e salve.
2. **Crie a conta da DP Systems.** Em **Authentication → Usuários → Adicionar usuário**, use:
   - E-mail: `admin@proposta-4cec7.firebaseapp.com`
   - Senha: a senha combinada para a área de login.

   No site, quem digita o usuário `admin` entra com esse e-mail. A senha não fica no código nem no GitHub: ela existe só no Firebase.
3. **Bloqueie novos cadastros.** Em **Authentication → Configurações → Ações do usuário**, desmarque **Ativar criação (inscrição)**. Assim ninguém cria outra conta.
4. **Publique as regras do banco.** Abra **Firestore Database → Regras**, apague o conteúdo, cole o arquivo `firestore.rules` e clique em **Publicar**.
   - Com as regras, o site só cria propostas e só a conta da DP Systems consegue lê-las.
   - Sem elas, o banco fica no modo de teste, aberto a qualquer pessoa. Esse modo também expira em 30 dias e, depois disso, o site para de registrar propostas.
5. **Teste no celular e no computador:** gere um PDF e entre na área de login.

Se trocar o e-mail da conta, troque também em `config.js` (`admin.email`) e em `firestore.rules` (`ehAdmin`).

## Área DP Systems

Acesse `https://<seu-domínio>/admin`. Também há o botão **Entrar** no topo do site.

Para entrar, use o usuário `admin` e a senha cadastrada no Firebase. A sessão termina quando a aba é fechada.

A tabela mostra, da mais recente para a mais antiga:

- data, código, usuário e domínio;
- os modelos escolhidos, com os itens sob análise marcados;
- o total.

O botão **PDF** gera de novo o PDF de cada proposta.

## Situação dos modelos (1.7.51)

| Situação no site | Modelos | Observação |
|---|---|---|
| Incluído | Hermes Pardini | Versão inicial já disponibilizada. Não entra na seleção. |
| R$ 100,00, já marcados | Grupo Fleury · Corporativo, Fleury, Terceiro · Grupo Fleury, A+ Medicina Diagnóstica | Pedido inicial. Arte pronta no 1.7.51, ainda sem prova em cartão físico na ZC300. O verso usa o número do cartão de acesso, que precisa estar no cadastro. |
| Sob análise | CPC, Diagmax, Clínica Felippe Mattoso, Fertilidade, Inlab, IRN, Lafe, Vita, Serdil Weinmann, Weinmann | Arte adaptada à grade Fleury (1.7.50), aguardando validação comercial. |
| Sob análise | Bioclínico, CIP, Genesis, Marcelo Magalhães, Pretti, Hospital SAHA, São Lucas · SC, São Lucas · SP | Posição dos campos a definir. |
| Sob análise | Campana · Pardini Express, Clínica Dr. Moacir Cunha, Retina Clinic | Só a frente tem arte. |
| Sob análise | Diagnostika, DLE, Toxicologia Pardini, Centro de Medicina, Labclass, Pardis, Clínica Dra. Odivânia, Ecoar, IACS, Laboratório Paulo C. Azevedo, CSV, Laboratório Hugo, Méthodos, Padrão Medicina Diagnóstica | Modelos anteriores com arte pronta; preço desta fase não confirmado. |

Os itens "Sob análise" podem ser marcados. Eles ficam fora do total e geram o aviso de orçamento complementar.

Para mudar um modelo, edite a lista `modelos` em `config.js`:

- **Liberar a R$ 100:** troque `status: 'analise'` por `status: 'elegivel'`.
- **Preço próprio:** acrescente `preco: 150`.
- **Já vir marcado:** acrescente `marcado: true`.

Os preços gerais ficam em `precos`. O prazo de retorno fica em `condicoes.retorno`. Pagamento, prazo de entrega, validade, e-mail e telefone aparecem no site e no PDF só quando preenchidos.

## Executar localmente

O site precisa de um servidor HTTP. Os módulos JavaScript não carregam com duplo clique no arquivo.

```powershell
cd "C:\Users\Pedro Morais\Documents\Projetos\proposta"
python -m http.server 8080
```

Abra <http://localhost:8080>. A área de login fica em <http://localhost:8080/admin.html>.

Em localhost o Google Analytics fica desligado. As propostas geradas ali também são gravadas no Firestore, com `origem` igual a `localhost:8080`.

## Firebase (projeto `proposta-4cec7`)

Cada proposta vira um documento na coleção `propostas`, com estes campos:

| Campo | Conteúdo |
|---|---|
| `codigo` | O mesmo código impresso no PDF. |
| `cliente.usuario`, `cliente.dominio` | Quem pediu a proposta. |
| `itens` | Id, nome, `situacao` e `precoUnitario` de cada modelo (`null` quando está sob análise). |
| `valores` | Aplicativo, artes, total e quantidades. |
| `versaoApp`, `origem`, `criadaEm` | Versão do app, endereço do site e data da gravação. |

O registro acontece quando o cliente gera o PDF ou copia o resumo. Repetir a ação com os mesmos dados não grava de novo. Se o registro falhar, o PDF continua funcionando e o site pede que o cliente envie o arquivo à DP Systems.

- **Desligar o Analytics:** `firebase.analytics: false`.
- **Desligar todo o Firebase:** `firebase.ativo: false`. O PDF e o texto continuam funcionando, mas a área de login fica sem dados.
- **Chave da API:** a `apiKey` do Firebase web é pública por natureza; quem protege os dados são as regras e o login.

## Publicar na Vercel

O projeto já está ligado à Vercel. Cada push na branch `main` publica de novo. O `vercel.json` faz três coisas:

- libera `/admin` sem o `.html`;
- envia `X-Robots-Tag: noindex`;
- guarda as imagens em cache por uma hora.

O `robots.txt` bloqueia buscadores.

## Arquivos

| Arquivo | Conteúdo |
|---|---|
| `config.js` | Preços, modelos, condições, exemplos do formulário, conta da área de login e Firebase. É o único arquivo a editar no dia a dia. |
| `index.html`, `styles.css` | Página da proposta. Funciona no celular e no computador. |
| `app.js` | Catálogo, filtros, busca, seleção, resumo, formulário e texto da proposta. |
| `admin.html`, `admin.js` | Área DP Systems: login e lista de propostas. |
| `comum.js` | Funções usadas pela página, pelo PDF e pela área de login. |
| `pdf.js` | PDF da proposta. Usa o jsPDF 2.5.1 do cdnjs, carregado só quando alguém pede o PDF. |
| `firebase.js` | Firestore, login e Analytics. Usa o SDK 10.12.2, carregado sob demanda. |
| `firestore.rules`, `firebase.json`, `.firebaserc` | Regras do banco e configuração da CLI do Firebase. |
| `assets/modelos/` | Prévias de 380 × 602 px geradas pelo Credencial Studio 1.7.51 (`Core.Render`). |
| `assets/telas/` | Telas do aplicativo 1.7.51 com a base de demonstração. |
| `docs/` | Capturas do site. Não são publicadas na Vercel. |

As pessoas das prévias e das telas são fictícias. As fotos de "Ana Beatriz Moreira" e "Carlos Eduardo Nunes" foram criadas no Gemini e não representam pessoas reais.

Para trocar a prévia de um modelo, siga estes passos:

1. Gere a imagem pelo aplicativo, com dados fictícios.
2. Substitua `assets/modelos/<imagem>-frente.webp` e `-verso.webp`, mantendo 380 × 602 px.
3. Mude `VERSAO_IMAGENS` em `app.js`, para o navegador buscar a imagem nova.
