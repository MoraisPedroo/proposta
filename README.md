# Proposta comercial · Credencial Studio

Site estático, sem build, com a proposta comercial do Credencial Studio 1.7.51. Ele mostra:

- a apresentação do aplicativo;
- o catálogo de modelos com prévia de frente e verso;
- a seleção de modelos, com o resumo e o total em reais atualizados na hora;
- o PDF e o texto do resumo para o cliente;
- o registro de cada proposta no Cloud Firestore.

O site não cobra, não gera Pix e não aceita contrato. A proposta segue para análise e confirmação da DP Systems.

![Catálogo e resumo da proposta](docs/captura-desktop-modelos.png)

## Antes de enviar o link ao cliente

1. **Publique as regras do Firestore.** Hoje o banco está em modo de teste. Nesse modo, qualquer pessoa com a configuração do site lê e apaga as propostas. Ele também expira em 30 dias e, depois disso, o site deixa de registrar propostas. O passo a passo está na seção Firebase.
2. **Preencha os dados comerciais em `config.js`.** Os campos são `empresa.email`, `empresa.telefone`, `empresa.razaoSocial`, `empresa.cnpj`, `condicoes.pagamento`, `condicoes.prazoEntrega` e `condicoes.validadeProposta`. Campo vazio aparece no site e no PDF como "A combinar com a DP Systems". Ao abrir o site em localhost, uma faixa amarela lista os campos que ainda faltam.
3. **Revise a situação dos modelos.** A tabela está na seção seguinte.
4. Gere um PDF de teste no celular e no computador.

## Situação dos modelos (1.7.51)

| Situação no site | Modelos | Observação |
|---|---|---|
| Incluído | Hermes Pardini | Versão inicial já disponibilizada. Não entra na seleção. |
| R$ 100,00, já marcados | Grupo Fleury · Corporativo, Fleury, Terceiro · Grupo Fleury, A+ Medicina Diagnóstica | Pedido inicial. A arte está pronta no 1.7.51, mas falta a prova em cartão físico na ZC300. O verso usa o número do cartão de acesso, que precisa estar no cadastro. |
| Sob análise | CPC, Diagmax, Clínica Felippe Mattoso, Fertilidade, Inlab, IRN, Lafe, Vita, Serdil Weinmann, Weinmann | Arte adaptada à grade Fleury (1.7.50). Aguarda validação comercial. |
| Sob análise | Bioclínico, CIP, Genesis, Marcelo Magalhães, Pretti, Hospital SAHA, São Lucas · SC, São Lucas · SP | Posição dos campos a definir. |
| Sob análise | Campana · Pardini Express, Clínica Dr. Moacir Cunha, Retina Clinic | Só a frente tem arte. |
| Sob análise | Diagnostika, DLE, Toxicologia Pardini, Centro de Medicina, Labclass, Pardis, Clínica Dra. Odivânia, Ecoar, IACS, Laboratório Paulo C. Azevedo, CSV, Laboratório Hugo, Méthodos, Padrão Medicina Diagnóstica | Modelos anteriores com arte pronta. O preço desta fase ainda não foi confirmado. |

Os itens "Sob análise" podem ser marcados pelo cliente, mas ficam fora do total e geram o aviso de orçamento complementar.

Para mudar a situação de um modelo, edite a lista `modelos` em `config.js`:

- **Liberar a R$ 100:** troque `status: 'analise'` por `status: 'elegivel'`.
- **Preço próprio:** acrescente `preco: 150` ao modelo.
- **Já vir marcado:** acrescente `marcado: true`.
- **Mudar valores:** os preços gerais ficam em `precos.aplicativo` e `precos.arteElegivel`.

Ainda faltam, para fechar a proposta:

- o preço dos modelos sob análise;
- os dados comerciais da DP Systems;
- um arquivo de logo da DP Systems. O projeto não tem esse arquivo, por isso o topo mostra só o nome.

## Executar localmente

O site precisa de um servidor HTTP. Os módulos JavaScript não carregam com duplo clique no arquivo.

```powershell
cd "C:\Users\Pedro Morais\Documents\Projetos\proposta"
python -m http.server 8080
```

Depois abra <http://localhost:8080>. Em localhost o Google Analytics fica desligado e aparece a faixa de revisão. As propostas geradas em localhost também são gravadas no Firestore, com `origem` igual a `localhost:8080`.

## Firebase (projeto `proposta-4cec7`)

### Regras do banco (obrigatório)

1. No [console do Firebase](https://console.firebase.google.com/project/proposta-4cec7/firestore/rules), abra **Firestore Database → Regras**.
2. Apague o conteúdo e cole o arquivo `firestore.rules`.
3. Clique em **Publicar**.

Pela linha de comando, rode `npx firebase-tools login` e depois `npx firebase-tools deploy --only firestore:rules`.

Com essas regras, o site só pode **criar** documentos na coleção `propostas`, com os campos e tamanhos esperados. Ninguém lê, altera ou apaga propostas pelo navegador.

### Ver as propostas

Abra **Firestore Database → Dados → `propostas`**. Cada documento traz:

- `codigo`: o mesmo código impresso no PDF;
- `cliente`: nome, empresa, e-mail e telefone;
- `itens`: id, nome, `situacao` e `precoUnitario` de cada modelo (`null` quando está sob análise);
- `valores`: aplicativo, artes, total e as quantidades;
- `versaoApp`, `origem` e `criadaEm`.

O registro acontece quando o cliente gera o PDF ou copia o resumo. Se ele repetir a ação com os mesmos dados e a mesma seleção, nada é gravado de novo. Se o registro falhar, o PDF continua funcionando e o site pede que o cliente envie o arquivo à DP Systems.

### Analytics e desligamento

- O Google Analytics só liga fora de localhost.
- Para desligar o Analytics: `firebase.analytics: false` em `config.js`.
- Para desligar todo o Firebase: `firebase.ativo: false`. O PDF e o texto continuam funcionando.

### Chave da API

A `apiKey` do Firebase web é pública por natureza; quem protege os dados são as regras. Se quiser, restrinja a chave do navegador ao domínio da Vercel em **Google Cloud Console → APIs e serviços → Credenciais**. Se fizer isso, inclua também `localhost` para continuar testando.

## Publicar na Vercel

1. Na Vercel, escolha **Add New → Project** e importe `MoraisPedroo/proposta`.
2. Em **Framework Preset**, escolha **Other**. Deixe Build Command e Output Directory em branco.
3. Clique em **Deploy**.

Cada push na branch `main` publica de novo. O `vercel.json` envia `X-Robots-Tag: noindex`, e o `robots.txt` bloqueia buscadores. Assim, o link só chega a quem o recebe.

## Arquivos

| Arquivo | Conteúdo |
|---|---|
| `config.js` | Preços, modelos e situação de cada um, dados da empresa, condições e Firebase. É o único arquivo a editar no dia a dia. |
| `index.html`, `styles.css` | Página. Funciona no celular e no computador. |
| `app.js` | Catálogo, filtros, busca, seleção, resumo, validação do formulário e texto da proposta. |
| `pdf.js` | PDF do resumo. Usa o jsPDF 2.5.1 do cdnjs, carregado só quando o cliente pede o PDF. |
| `firebase.js` | Gravação no Firestore e Analytics. Usa o SDK 10.12.2, carregado sob demanda. |
| `firestore.rules`, `firebase.json`, `.firebaserc` | Regras do banco e configuração da CLI do Firebase. |
| `assets/modelos/` | Prévias de 380 × 602 px geradas pelo Credencial Studio 1.7.51 (`Core.Render`), com pessoa e foto fictícias. Não há dados reais. |
| `assets/telas/` | Telas do aplicativo 1.7.51 com a base de demonstração fictícia. |
| `docs/` | Capturas do site. Não são publicadas na Vercel. |
| `vercel.json`, `robots.txt`, `.vercelignore` | Publicação sem indexação. |

Para trocar a prévia de um modelo, substitua `assets/modelos/<imagem>-frente.webp` e `-verso.webp` mantendo 380 × 602 px. Gere a imagem pelo aplicativo, com dados fictícios.
