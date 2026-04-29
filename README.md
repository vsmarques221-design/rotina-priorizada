# 🐸 Rotina Priorizada

Organizador de tarefas baseado em **"Comece pelo Mais Difícil"** (*Eat That Frog!*) de Brian Tracy. Reset diário automático, priorização ABCDE, gemas, streak, sapo customizável (40 itens), histórico de 30 dias, importação do Google Agenda. PWA instalável em qualquer celular ou desktop.

## Como instalar

- **Android (Chrome):** abra o link, toque em "📲 Instalar app". Vira app na tela inicial.
- **iPhone (Safari):** Compartilhar (□↑) → "Adicionar à Tela de Início".
- **Desktop (Chrome/Edge):** ícone de instalar na barra de endereço.

Funciona offline depois da primeira visita.

## Funcionalidades

- Reset diário automático — toda manhã, lista limpa
- Tarefas recorrentes 🔁 sobrevivem ao reset
- Priorização ABCDE com banner do "sapo" do dia
- Gemas 💎 — cada tarefa concluída dá 1 gema
- Roleta 🎰 — 10 gemas = 1 giro (1x por dia), 40 itens pra coletar
- Streak 🔥 — bônus aos 3, 7, 14 e 21 dias (Faixa Habit Master)
- Histórico 📅 — snapshots de 30 dias com filtros (ontem / 7 / 30 dias)
- Importação Google Agenda 📥 — sobe um .ics e converte compromissos em tarefas
- Sapo customizável — cor, textura, chapéu, óculos, acessório

## Estrutura do projeto

```
index.html          — estrutura HTML
rotina.css          — todos os estilos
frog-items.js       — banco de 40 itens + render do sapo SVG
rotina.js           — lógica principal (estado, tarefas, gamificação, histórico, ICS)
sw.js               — service worker (offline + cache)
manifest.json       — metadados PWA
icon.svg + ícones   — sapo nas resoluções de Android, iOS, favicon
```

## Privacidade

Todos os dados ficam no localStorage do navegador. Nada vai pra servidor.

## Licença

MIT.
