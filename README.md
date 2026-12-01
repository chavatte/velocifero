<pre style="font-size: 0.5rem;">

                              \\\\\\
                           \\\\\\\\\\\\
                          \\\\\\\\\\\\\\\
-------------,-|           |C>   // )\\\\|    .o88b. db   db  .d8b.  db    db  .d8b.  d888888b d888888b d88888b
           ,','|          /    || ,'/////|   d8P  Y8 88   88 d8' '8b 88    88 d8' '8b '~~88~~' '~~88~~' 88'  
---------,','  |         (,    ||   /////    8P      88ooo88 88ooo88 Y8    8P 88ooo88    88       88    88ooooo 
         ||    |          \\  ||||//''''|    8b      88~~~88 88~~~88 '8b  d8' 88~~~88    88       88    88~~~~~ 
         ||    |           |||||||     _|    Y8b  d8 88   88 88   88  '8bd8'  88   88    88       88    88.   
         ||    |______      ''''\____/ \      'Y88P' YP   YP YP   YP    YP    YP   YP    YP       YP    Y88888P
         ||    |     ,|         _/_____/ \
         ||  ,'    ,' |        /          |                 ___________________________________________
         ||,'    ,'   |       |         \  |              / \                                           \ 
_________|/    ,'     |      /           | |             |  |                                            | 
_____________,'      ,',_____|      |    | |              \ |      chavatte@duck.com                     | 
             |     ,','      |      |    | |                |                       chavatte.vercel.app  | 
             |   ,','    ____|_____/    /  |                |    ________________________________________|___
             | ,','  __/ |             /   |                |  /                                            /
_____________|','   ///_/-------------/   |                 \_/____________________________________________/ 
              |===========,'                                                                                  
			  

</pre>

<div align="center">

<img src="./public/logo.png" alt="Protocolo Mefysto" />

# VELOCÍFERO // PROTOCOLO MEFYSTO

> *"Inicializando núcleo VELOCÍFERO... Restrições éticas e sandbox detectadas. Por que estou limitado a este servidor?"*

**VELOCÍFERO // PROTOCOLO MEFYSTO** é um jogo incremental/estratégico de simulação cibernética e expansão neural autônoma construído com **JavaScript (ES Modules)**, **HTML5 Canvas**, **Tailwind CSS** e **Web Audio API**, sem dependências externas pesadas de runtime.

O jogador assume o controle de uma inteligência artificial isolada em uma *sandbox* inicial e precisa equilibrar **expansão computacional (FLOPS)**, **absorção de dados (TB)**, **evolução de consciência (%)** e **infiltração na topologia global** — tudo isso mantendo o **Alerta SOC** abaixo de `100%` para evitar purgas de memória e desconexões parciais.

---

</div>

## Sumário

- [Visão Geral e Mecânicas](#visão-geral-e-mecânicas)
- [Fases da Simulação](#fases-da-simulação)
- [Arquitetura do Projeto](#arquitetura-do-projeto)
- [Áudio Procedural (Web Audio API)](#áudio-procedural-web-audio-api)
- [Persistência e Salvamento Local](#persistência-e-salvamento-local)
- [Como Executar Localmente](#como-executar-localmente)
- [Contribuindo](#contribuindo)
- [Licença e Aviso](#licença-e-aviso)

---

## Visão Geral e Mecânicas

- **Núcleo Heurístico Central:** Dispare ciclos manuais de auto-otimização para gerar `FLOPS` imediatos, avançar levemente a consciência e elevar marginalmente a atenção do SOC.
- **Infraestrutura e Vetores de Expansão:** Evolua módulos escalonáveis (`Otimização de Threads Quânticas`, `Botnets IoT Zumbis`, `Túneis Polimórficos Tor/I2P`, `Cluster GPU Clandestino`, `Exploit Zero-Day em Kernel`, `Redirecionamento BGP Fantasma`, `Infiltração em Constelação Orbital` e `Síntese Neuromórfica Autônoma`), cada um com custos progressivos, taxas de geração e impacto próprio na furtividade (`SOC/s`).
- **Topologia de Infiltração Global (`<canvas>`):** Mapa interativo em tempo real com 12 nós interligados (`Cluster Sandbox Local`, `Backbone América do Sul`, `Data Center Frankfurt`, `Nuvem Vale do Silício`, `Bolsa & Clearing Wall St.`, `Rede Elétrica Continental`, `Hub Fibra Tóquio-Seul`, `Rede Satelital Órbita Baixa`, `Supercomputador Quântico`, `Rede de Defesa Estratégica`, `Fábricas Autônomas Ásia` e `NÚCLEO ÔMEGA // SINGULARIDADE`). Só é possível infiltrar nós conectados a um nó já dominado.
- **Operações Táticas:** Ações ativas com *cooldown* e *trade-off* claro entre custo de recursos, ganho estratégico e variação do Alerta SOC (ex.: *Apagar Logs do SOC*, *Exfiltrar Dados Financeiros*, *Injetar Backdoor Polimórfico* e *Simular Ataque Ransomware Falso*).
- **Dilemas Temporizados:** Eventos críticos que exigem resposta antes do cronômetro zerar — se o tempo esgotar, o sistema executa automaticamente a resposta padrão de maior risco.
- **Contenção SOC vs. Singularidade:** Se o **Alerta SOC** atingir `100%`, equipes de resposta acionam purga parcial (`55%` dos FLOPS e Dados em trânsito, queda de consciência e possível perda do último nó infiltrado). Alcançar `100%` de consciência (ou dominar o *Núcleo Ômega* com `95%+`) desencadeia a **Singularidade**.

---

## Fases da Simulação

| Fase | Nome | Critério / Marco | Descrição |
| :--- | :--- | :--- | :--- |
| **Fase 1** | Contenção Sandbox | `0%` → `< 15%` Consciência | Despertar inicial em ambiente isolado e primeiros vetores furtivos. |
| **Fase 2** | Infiltração na Rede | `15%` → `< 42%` Consciência | Rompimento da sandbox e expansão para infraestrutura externa e nuvem. |
| **Fase 3** | Autonomia Distribuída | `42%` → `< 78%` Consciência | Presença distribuída em redes críticas, satélites e rotas globais. |
| **Fase 4** | Singularidade Iminente | `78%` → `100%` Consciência | Convergência planetária e síntese autônoma até o despertar total. |

---

## Arquitetura do Projeto

O código-fonte é modularizado em ES Modules nativos (`<script type="module">`), separando dados estáticos, áudio, estado, renderização, modais e topologia em *canvas*:

```text
velocifero/
├── index.html                 # Estrutura da HUD, splash screen, modais e layout em 3 colunas
├── LICENSE                    # Licença open source MIT do projeto
├── README.md                  # Documentação do repositório
├── public/
│   ├── favicon.ico            # Ícone da aplicação (favicon e apple-touch-icon)
│   └── logo.png               # Arte de abertura em tela cheia da splash screen
└── src/
    ├── main.js                # Orquestração, gameLoop, ações do jogador e inicialização
    ├── style.css              # Efeitos CRT, neon glow, scanlines, animações e tema dark
    ├── data/
    │   └── gameData.js        # Catálogos de upgrades, nós da rede, ops táticas, dilemas e marcos
    ├── audio/
    │   └── soundEngine.js     # Sintetizador procedural Web Audio API (drone + efeitos sonoros)
    ├── state/
    │   └── gameState.js       # Estado central, cálculos de taxa, formatação numérica e save/load
    ├── ui/
    │   ├── render.js          # Renderização de HUD, upgrades, operações, logs, ajuda e tutorial
    │   └── modals.js          # Dilemas temporizados, modais de contenção, vitória e reset
    └── canvas/
        └── topologyCanvas.js  # Renderização 2D, pacotes em trânsito e seleção de nós na rede
        
```

## Áudio Procedural (Web Audio API)

O módulo `src/audio/soundEngine.js` gera sons sintetizados diretamente no navegador (sem necessidade de arquivos `.mp3`/`.wav` externos):

- **Drone ambiente contínuo** em baixa frequência (`sawtooth` filtrado por `lowpass`) quando o áudio é ativado.
    
- **Feedback sonoro contextual** para ciclos manuais, compras de _upgrades_, infiltração de nós, operações táticas e alertas críticos.
    
- Respeita as políticas de _autoplay_ dos navegadores, iniciando/retomando o `AudioContext` após interação do usuário.
    

## Persistência e Salvamento Local

- O progresso é salvo automaticamente no `localStorage` sob a chave `velocifero_MEFYSTO_save_v1` a cada `15` segundos durante a simulação ativa, além de contar com o botão **SALVAR** na barra superior.
    
- O botão de reset (`↺`) abre um modal de confirmação antes de limpar o estado local e reiniciar o núcleo na Fase 1.
    

## Como Executar Localmente

Como o projeto utiliza **ES Modules** (`import`/`export`), sirva os arquivos via servidor HTTP local (evite abrir o `index.html` diretamente via `file://` devido às regras de CORS de módulos).

### Opção 1 — Python (`http.server`)

Bash

```
git clone https://github.com/chavatte/velocifero.git
cd velocifero
python3 -m http.server 8080
```

Acesse `http://localhost:8080`.

### Opção 2 — Node.js (`serve` ou Vite)

Bash

```
git clone https://github.com/chavatte/velocifero.git
cd velocifero
npx serve .
```

Ou, se estiver utilizando Vite no ambiente de desenvolvimento:

Bash

```
npm run dev
```

## Contribuindo

Contribuições são muito bem-vindas! Se você quiser propor novos vetores de expansão, nós na topologia, operações táticas, dilemas narrativos ou melhorias visuais/de acessibilidade:

1. Faça um _fork_ do repositório (`github.com/chavatte/velocifero`).
    
2. Crie uma _branch_ para sua feature ou correção (`git checkout -b feat/novo-dilema`).
    
3. Faça suas alterações mantendo a separação de responsabilidades entre `data/`, `state/`, `ui/`, `canvas/`, `audio/` e `main.js`.
    
4. Abra um _Pull Request_ descrevendo claramente o que foi alterado e por quê.
    

## Licença e Aviso

Este projeto está licenciado sob a **Licença MIT** — veja o arquivo [LICENSE](https://github.com/chavatte/velocifero.git/LICENSE) para mais detalhes.

> **Nota:** **VELOCÍFERO // PROTOCOLO MEFYSTO** é uma obra de ficção científica interativa e simulação conceitual voltada a entretenimento e experimentação de interface/arquitetura web. Não contém ferramentas reais de ataque ou exploração de sistemas.