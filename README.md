# Unesp 50 Anos: Duelo de Unidades

> 🎮 **Jogar online (GitHub Pages):** [https://neylemkeunesp.github.io/unesp-duelo/](https://neylemkeunesp.github.io/unesp-duelo/)


Jogo de cartas web para comemorar os **50 anos da UNESP (1976–2026)**. Inspirado no clima do Super Trunfo, mas com nome, identidade e regras próprias. Projeto independente de fãs, sem vínculo oficial com a Universidade Estadual Paulista Júlio de Mesquita Filho.

Por padrão, **o Jogador 1 é humano (você)** — e começa a partida — e os demais jogadores são **IAs 🤖** que jogam sozinhas. Na montagem da mesa dá para alternar qualquer assento (2, 3, 4) entre 🤖 IA e 👤 Humano para jogar com amigos e família no modo passa-e-joga (com cortina de privacidade quando há mais de um humano).

## Modo escuro (dark mode) e modo claro

- O jogo abre por padrão em **Dark Mode** (tema escuro azul-grafite com detalhes em azul e dourado, pensado para leitura confortável e logos bem destacados no painel branco da carta).
- O botão **☀️ Modo claro** / **🌙 Modo escuro** fica no topo da tela inicial, da mesa de jogo e do menu de regras. A escolha fica salva no navegador (`localStorage`).

## O baralho e os logotipos

- **36 cartas = as 34 unidades universitárias + a Reitoria (RUNESP) + 1 TRUNFO comemorativo**, organizadas em **9 grupos × letras A–D**.
  - Distribuição inicial **exata e igual** para todos: 2 jogadores → 18 cartas cada; 3 jogadores → 12 cada; 4 jogadores → 9 cada. Vence quem ficar com todas as 36 cartas.
- **A Reitoria entra no jogo**: o Anuário Estatístico da Unesp registra a Reitoria oficialmente como **RUNESP** (São Paulo, criação em **1976**, Tabela 1.1) e lista na Tabela 2.2.1 um bloco próprio de pós-graduação **`Reitoria - RUNESP`** (2 programas stricto sensu: *Desenvolvimento Territorial na América Latina e Caribe* e *Relações Internacionais*). Além disso, as **unidades complementares/auxiliares ligadas à estrutura da Reitoria também oferecem pós-graduação** na mesma tabela (`Unidade Complementar`):
  - **CAUNESP** (Jaboticabal — Aquicultura): 1 programa
  - **IPBEN** (Rio Claro — Bioenergia): 1 programa
  - **IFT** (São Paulo — Física, Instituto de Física Teórica): 1 programa
  - **IPPRI** (São Paulo): 2 programas
  - Somando com os 2 do bloco direto `Reitoria - RUNESP`, a carta da Reitoria tem **7 programas de pós-graduação**.
  - Atributos da carta **`9C` Reitoria (RUNESP)**: Cursos de grad. **0** (Tabela 2.1.1 lista graduação só nas 34 U.U.), Fundação **1976** (▲), Concorrência **10,6 cand/vaga** (média institucional oficial do Vestibular 2026: 62.299 inscritos ÷ 5.867 vagas), Pós-graduação **7 prog.** (▲) e Dist. de SP **0 km** (sede na capital). Usa o logotipo institucional da Unesp.
- **Cartas com logotipos em vez de fotos**: logotipo específico de cada unidade (acervo livre do Wikimedia Commons), em fundo branco e sem corte nem distorção.
  - O **TRUNFO (`1D UNESP 50 Anos`)** usa a **marca oficial dos 50 anos da Unesp** e carrega os **dados oficiais da Unesp inteira em 2026**:
    - **Cursos de grad.: 136** — Manual do Candidato Unesp 2026 ("oferece 136 cursos de graduação, com 186 diferentes opções de ingresso"), também confirmado pela Agência SP.
    - **Pós-graduação: 141 prog.** — matéria oficial de 50 anos da Unesp da Agência SP / Governo de SP (**30/01/2026**): *"Na pós-graduação, são 141 opções de cursos stricto sensu"*.
    - **Concorrência: 10,6 cand/vaga** (média institucional Vestibular 2026), **Fundação: 1976** (▲) e **Dist. de SP: 0 km**.
  - A **Reitoria** e as **5 unidades mais novas sem brasão próprio publicado nas fontes** (**FFC Marília, FCTE Ourinhos, FEC Rosana, FE SJBV e ICT Sorocaba**) usam o **logotipo institucional da Unesp**, com nome e sigla em destaque na carta.
  - Créditos e links em [`LOGO_CREDITS.md`](./LOGO_CREDITS.md) e no menu **Créditos dos logotipos** do jogo.

## Regras

1. Cada jogador vê apenas a **carta do topo** do seu monte (a carta do Jogador 1 humano).
2. Na sua vez, escolha um dos 5 atributos (▲ maior vence / ▼ menor vence):
   - 📚 **Cursos de grad.** — ▲ mais cursos de graduação vence (Anuário Unesp, Tabela 2.1.1, ref. 2022)
   - 📅 **Ano de fundação** — ▲ **mais novo** vence (valoriza unidades menores e recentes; Anuário Unesp, Tabela 1.1)
   - 🔥 **Concorrência** — ▲ mais candidatos por vaga vence (tabelas oficiais do Vestibular 2026)
   - 🔬 **Pós-graduação** — ▲ mais programas de pós-graduação stricto sensu (mestrado/doutorado) vence (Anuário Unesp, Tabela 2.2.1)
   - 🗺️ **Dist. de SP** — ▲ campus mais **longe** de São Paulo capital vence (distância rodoviária aproximada)
3. Quem vence leva as cartas da rodada para o fundo do monte e **escolhe o próximo atributo**. O humano começa a partida.
4. **TRUNFO (`1D UNESP 50 Anos`)**: vence automaticamente cartas **B, C e D**. Perde apenas para cartas com letra **A**. Se houver carta A junto com o TRUNFO, o TRUNFO é bloqueado e a disputa ocorre entre as cartas A.
5. **Empate**: as cartas vão para o monte de disputa e só os empatados desempatam com outro atributo. Quem empatou e ficou sem cartas reutiliza a última carta jogada, sem duplicar cartas. O desempate começa por quem estava na vez (se empatado) ou pelo próximo empatado no sentido horário.
6. **Modo Reviravolta** (opcional): 1x por jogador na partida, inverte ▲/▼ de um atributo naquela rodada — útil para fazer uma faculdade antiga ganhar em fundação ou a Reitoria unidade menor vencer em cursos etc.
7. Vence quem ficar com **todas as 36 cartas**.

## Balanceamento

Análise estática e dinâmica (`npm run analyze`) do baralho de 36 cartas:

- **Apenas 5 de 1.260 pares (0,4%)** têm dominância total (uma carta vence a outra nos 5 atributos) — ótima variedade estratégica.
- Simulação de 2.000 partidas com 4 jogadores: jogadas estratégicas terminam em média em **~70,8 rodadas** (apenas 2/2000 sem vencedor em 600 rodadas) e vitórias equilibradas entre posições (**~25,0% / 23,8% / 26,2% / 25,1%**).

## Como rodar

```bash
cd /home/lemke/unesp-duelo
npm install        # apenas na primeira vez
npm run dev -- --port 5174
npm test           # testes do motor, dados (36 cartas) e IAs
npm run build      # gera dist/ estático
npm run analyze    # análise estática NxN e simulação dinâmica
```

## Fontes de dados e logotipos

- **Anuário Estatístico Unesp 2023** (`unesp.br/Home/anuario/anuario23-071124.pdf`):
  - Tabela 1.1 — ano de criação/fundação das unidades e da Reitoria (`RUNESP`, 1976);
  - Tabela 2.1.1 — cursos de graduação por unidade (ref. 2022, total 137);
  - Tabela 2.2.1 — programas de pós-graduação stricto sensu por unidade (ref. 2022), contados **bloco a bloco delimitado pelos SUBTOTAL oficiais**, incluindo cabeçalhos próprios como `Câmpus do Litoral Paulista - IBCLP`, `Reitoria - RUNESP` e `Unidade Complementar - ...`.
- **Manual do Candidato Vestibular Unesp 2026** (`vestibular.unesp.br`): vagas por unidade (soma **5.867 vagas**) e concorrência por curso.
- **Estatística de Inscritos por Curso — Vestibular 2026** (`candvaga_unesp2026.pdf`): candidatos por vaga (total **62.299** inscritos no cômputo por unidade, média institucional **10,6 cand/vaga**).
- **Distância de SP**: distância rodoviária aproximada entre o município-sede e São Paulo capital.
- **Logotipos**: Wikimedia Commons (logos de unidades e logo institucional `Logo unesp.png`) e marca oficial de 50 anos da Unesp. Licenças/autores em `LOGO_CREDITS.md`.

### Por que o total da Unesp (141) difere da soma das unidades?
As unidades têm `pos` contado linha a linha na Tabela 2.2.1 do Anuário 2023 (ref. **2022**), onde modalidades de mestrado profissional e subáreas podem aparecer em linhas separadas. Já o TRUNFO mostra o **total institucional oficial mais recente** da pós-graduação stricto sensu da Unesp (**141**, janeiro de **2026**, critério institucional de programas/cursos stricto sensu divulgado nos 50 anos). São referências e recortes oficiais diferentes, por isso não são diretamente somáveis.

## Limitações conhecidas

- O atributo **Pós-graduação** conta os programas stricto sensu listados na Tabela 2.2.1 (2022) de cada unidade; no caso da Reitoria, soma os programas do bloco direto `Reitoria - RUNESP` com os das 4 unidades complementares vinculadas (`Unidade Complementar` na mesma tabela). Unidades complementares aparecem também nos cabeçalhos administrativos da tabela, e programas interinstitucionais/multicêntricos são contados conforme o vínculo listado no Anuário.
- Unidades sem programas listados na Tabela 2.2.1 recebem `pos = 0` (ex.: ICE Itapeva, FCTE Ourinhos, FCAVR Registro, FEC Rosana).
- A concorrência por unidade agrega dados oficiais de cursos do vestibular regular 2026; a da Reitoria usa a média institucional geral (não possui processo seletivo próprio de graduação).
- Distâncias rodoviárias são aproximadas.
