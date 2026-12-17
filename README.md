# Travel — mapa híbrido online/offline

Aplicação Vite + React + TypeScript com MapLibre GL JS. A interface web continua publicável na Vercel; o app pode receber Capacitor para GPS nativo e armazenamento local.

## Desenvolvimento
```bash
npm install
npm run dev
npm run build
npm run preview
```

## Modos de mapa
- Online: estilo Positron da instância pública OpenFreeMap, configurado em `src/config.ts`.
- Offline: protocolo PMTiles registrado em `src/map/createMap.ts`; o estilo offline aponta para `/offline/brazil-southeast.pmtiles`.
- **Importante:** o repositório ainda não contém o arquivo PMTiles regional. O modo offline só renderizará depois de instalar um pacote compatível no caminho configurado. Não coloque um planeta de dezenas de GB no GitHub ou na Vercel.
- Para produção, hospede pacotes online em servidor com HTTP Range; para uso offline nativo, implemente download em streaming para Filesystem/armazenamento do dispositivo. A função atual de catálogo/estado em `src/services/offlineMaps.ts` é o scaffold de gerenciamento, não um downloader completo.

## GPS
`src/hooks/useUserLocation.ts` usa Capacitor Geolocation em Android/iOS e a Geolocation API do navegador na web. Web exige HTTPS e consentimento do usuário. Para Capacitor, instale/sincronize a plataforma e configure as permissões de localização no projeto nativo.

## Busca offline
`src/services/offlineSearch.ts` consulta `public/data/places.index.json`. O índice incluído é apenas uma amostra demonstrativa de países/cidades; substitua por um índice geográfico licenciado e completo antes de produção.

## Arquitetura
- `src/map`: renderização MapLibre e protocolo PMTiles; não importa UI/features.
- `src/services/offlineMaps.ts`: catálogo e estado de regiões offline.
- `src/services/offlineSearch.ts`: pesquisa no índice local.
- `src/hooks/useUserLocation.ts`: localização web/nativa.
- `src/config.ts`: nome do app, estilo online, estilo offline e regiões instaláveis.

## Capacitor
Dependências instaladas: `@capacitor/core`, `@capacitor/geolocation`, `@capacitor/filesystem`. Depois de adicionar as plataformas Android/iOS, execute `npx cap sync`. A configuração nativa e a interface de download/gerenciamento de regiões ainda precisam ser concluídas.

## Publicação Vercel
Framework Vite, build `npm run build`, saída `dist`. Vercel hospeda o front-end, não os grandes arquivos de mapa offline.

## Atribuição e licenças
O estilo online exibe atribuição OpenFreeMap, © OpenMapTiles e © OpenStreetMap contributors. Verifique os termos atuais dos provedores e as licenças dos dados antes de redistribuir pacotes. OSM é ODbL; PMTiles é um formato/contêiner, não uma licença dos dados.
