# 2 proyectos × 3 stores — runbook

Estado al 16 dic, 3:45am. Todo lo que no cuesta dinero está hecho o en marcha esta noche.
Lo único que te queda a ti: las cuentas y los pagos. ~45 minutos tuyos en total.

## Proyecto 1 — Trust the Signal Desk (long-tail / Seeker app)

| Pieza | Estado |
|---|---|
| APK release firmada (22MB, arm64) | ✅ `ttsdesk-release.apk` — verificada en emulador, datos mainnet en vivo |
| Keystore release | ✅ en `~/.keystores/ttsdesk-release.keystore` — **haz backup, es irreemplazable** |
| Copy de Play Store | ✅ `seeker/store/play-store.md` |
| Política de privacidad | ✅ `seeker/store/privacy-policy.md` |
| Screenshots | esta noche |
| Publisher keypair Solana | pendiente — paso 3 abajo |

## Proyecto 2 — Trust the Signal (la publicación)

| Pieza | Estado |
|---|---|
| App Expo (Dispatch/Episodes/About) | ✅ ya existía en `TrustTheSignal/mobile` |
| Build Android verificado | en marcha esta noche |
| Copy de tiendas + privacidad | ✅ `mobile/store/` |
| Tip jar on-chain (requisito dApp Store) | pendiente — siguiente tarea mía |
| iOS | requiere tu cuenta Apple |

## Lo que solo puedes hacer tú (dinero/identidad)

### 1. Google Play — $25 una vez (las dos apps)
1. https://play.google.com/console → crea cuenta de desarrollador, paga $25
2. Cuando exista, yo subo ambas apps (AAB para Play — la build de bundle sale del mismo gradle)

### 2. Apple App Store — $99/año (las dos apps)
1. https://developer.apple.com → enrola, paga $99
2. Los builds de iOS se hacen en la nube de Expo (EAS) — no hace falta Mac
3. EAS necesita cuenta Expo gratuita: https://expo.dev — créala y pásame el token o haz login una vez

### 3. Solana dApp Store — gratis salvo gas (~0.2 SOL) — la app Seeker primero
1. Genera el publisher keypair (o lo genero yo con `--silent` y te lo entrego — recomendado: tú)
2. https://publish.solanamobile.com → conecta ese wallet, registra publisher, crea el listing de "Trust the Signal Desk" (package `media.trustthesignal.desk`), mint del App NFT (~0.2 SOL)
3. Dashboard → Settings → API keys → genera una y guárdala en Devin secrets como `DAPP_STORE_API_KEY`
4. Con eso yo publico la release con `dapp-store publish` — todo lo demás está listo

## Lo que NO necesitas hacer

- Nada de builds, firmas, gradle, keystores técnicos — hecho
- Nada de copy de tienda — escrito
- Nada de privacy policies — escritas
