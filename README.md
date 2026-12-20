# Remind by location

Android aplikace, která připomene úkol z Google Tasks, když telefon vstoupí do zvolené oblasti.

Nuxt SPA běží ve WebView Capacitoru. Kotlin registruje geofence, přehrává alarm a drží tokeny v Android Keystore. TypeScript MCP server běží na počítači, ne v telefonu.

## Požadavky

- Node.js 24
- JDK 21
- Android Studio 2026.1.4 nebo novější, Android SDK 37
- `minSdk` 26

## Spuštění

```bash
npm ci
npm run generate
npx cap sync android
```

Vývoj webu: `npm run dev`. Na telefonu otevřete `android/` v Android Studiu a sestavte debug APK.

## Google OAuth

1. V Google Cloud zapněte Google Tasks API a vyplňte OAuth consent screen se scope `https://www.googleapis.com/auth/tasks`.
2. Vytvořte OAuth klienta pro Android s balíčkem `cz.remindbylocation.app` a SHA-1 debug i release certifikátu. U tohoto klienta v Advanced settings zapněte **Enable custom URI scheme**. Bez toho Google vrátí `Custom URI scheme is not enabled for your Android client`.
3. Pro MCP vytvořte samostatného Desktop klienta. Client secret zůstává jen v prostředí procesu MCP.
4. Do aplikace dejte pouze veřejné client ID při sestavení. Do gitu ho neukládejte:

```bash
NUXT_PUBLIC_GOOGLE_CLIENT_ID=... npm run generate
npx cap sync android
```

Aplikace na Androidu otevře přihlášení v systémovém prohlížeči a vrátí se přes `com.googleusercontent.apps.<client-id>:/oauth2redirect`. Webový náhled v prohlížeči používá `/oauth/callback` a pro Android klienta Google tento návrat nepovolí.

Client secret do Nuxt konfigurace nepatří. Refresh token po přihlášení ukládá nativní vrstva do Keystore přes `EncryptedSharedPreferences`. WebView ho do `localStorage` neukládá.

Bez client ID aplikace umí úkoly jen místně, aby šlo vyzkoušet seznam, nový úkol a výběr místa.

Tlačítko **Splněno** se nejdřív zeptá na potvrzení. Zrušení nechá úkol otevřený. Splněné úkoly jsou na obrazovce **Splněné**.

Uložení, synchronizace, přihlášení a dokončení úkolu ukážou průběh a výsledek. Na mapě místa lze česky vyhledat místo; špendlík se přesune. Klepnutí do mapy a aktuální poloha zůstávají.

Když úkol nemá termín z Google, na obrazovce místa lze nastavit **Nejdříve upozornit**. Čas se uloží do stejného bloku `rbl:v1` v `notes` jako poloha. Nativní alarm při vstupu do geofence před tímto časem nezazvoní. Pokud telefon v oblasti zůstane, zazvoní v nastavený čas. Když úkol termín z Google má, platí ten termín.

## MCP

Server je v `packages/mcp`. Výchozí režim je stdio a nic neotevírá do sítě.

```bash
npm run mcp:build
GOOGLE_CLIENT_ID=... GOOGLE_REFRESH_TOKEN=... MCP_TRANSPORT=stdio node packages/mcp/dist/index.js
```

HTTP jen na konkrétní adrese LAN nebo VPN, s bearer tokenem alespoň 32 znaků:

```bash
MCP_TRANSPORT=http \
MCP_BIND_ADDRESS=192.168.1.20 \
MCP_BEARER_TOKEN=... \
MCP_PORT=8743 \
node packages/mcp/dist/index.js
```

Adresa `0.0.0.0` nebo `::` server nespustí. Požadavek bez správného `Authorization: Bearer` vrátí 401. Nástroje jsou `list_tasks`, `create_task`, `set_task_location`, `complete_task` a `test_ring`. `test_ring` zapíše řídicí úkol do Google Tasks; telefon zazvoní při nejbližším sync.

Proměnné bez hodnot jsou v `.env.example`.

## Kontroly

```bash
npm run lint
npx nuxi typecheck
npx tsc --noEmit -p packages/core
npx tsc --noEmit -p packages/mcp
npx vitest run
./android/gradlew -p android ktlintCheck detekt lint
./android/gradlew -p android testDebugUnitTest
```

Instrumented testy (`connectedDebugAndroidTest`) potřebují emulátor nebo zařízení.

OWASP Dependency-Check používá `dependency-check-suppression.xml`. Pravidlo potlačuje falešný zásah CVE-2017-16115 na npm balíčku `time-span`, který není zranitelný balíček `timespan`.

## Release

Tag `v*` spustí GitHub Actions v pořadí lint, test, security, build_release, deploy. Podepsané APK a AAB vzniknou jen tehdy, když jsou v GitHub Secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` a `ANDROID_KEY_PASSWORD`. Keystore ani `.env` do gitu nepatří.

## GitLab

GitLab zrcadlo ani `.gitlab-ci.yml` v tomto repozitáři nejsou. Uživatel GitLab odmítl. CI je jen GitHub Actions.

## Oprávnění na telefonu

Uživatel musí povolit polohu při používání, polohu na pozadí („Povolit vždy“ na Androidu 11+), notifikace, full-screen intent a přesné alarmy. Když full-screen intent chybí, alarm zůstane hlasitou notifikací. Když chybí přesný alarm, odložení o 10 minut použije nepřesné `setAndAllowWhileIdle`.
