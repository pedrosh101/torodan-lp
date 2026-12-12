# Torodan Studio

Plataforma de criação de artes para redes sociais. Vive em `/creative`, isolada do
site institucional (nenhum arquivo existente do site foi alterado).

## Estrutura

- `src/app/creative/*` — rotas (server) com metadata `noindex`; renderizam as telas
- `src/creative/screens` — telas (client): landing, painel, marca, modelos, editor
- `src/creative/templates` — templates **declarativos**: cada layout é uma função do formato
  (Feed, Quadrado, Stories) que devolve camadas em pixels de design. Carrosséis têm vários
  tipos de slide (capa, item, fechamento…)
- `src/creative/components/EditorPanel.tsx` + `BottomSheet.tsx` — painel (desktop) / gaveta arrastável (celular)
- `src/creative/components/Exporter.tsx` — gera PNG/JPG em resolução real (ZIP nos carrosséis)
- `src/creative/components/ArtCanvas.tsx` — renderizador Konva (único lugar que usa Konva)
- `src/creative/lib/storage.ts` — persistência local; trocar por API + Prisma na Fase 2
- `src/creative/lib/assets.ts` — fotos em IndexedDB; trocar por Cloudflare R2 na Fase 2

## Criar um novo template

Adicione um objeto `Template` em `src/creative/templates/index.ts` e inclua-o em
`TEMPLATES`. Use os helpers `rect`, `text`, `photo`, `logo`, `grad`, `pager`, `arrow` e `split`
(divide uma faixa vertical em caixas proporcionais — é o que adapta o layout a cada formato). Cores são
*tokens* (`bg`, `fg`, `panel`, `panelFg`, `accent`, `accentFg`) resolvidos pela
paleta + marca do cliente.
