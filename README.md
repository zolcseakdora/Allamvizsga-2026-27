# MMDSZ App – multiplatformos rendezvénykezelő rendszer

Rendezvénykezelő rendszer a Marosvásárhelyi Magyar Diákszövetség (MMDSZ) **Diáknapok** és **Februtális** rendezvényeinek támogatására. Egyetlen Expo / React Native kódbázisból fut weben, Androidon és iOS-en; a háttérrendszert a Google Firebase adja.

**Élő alkalmazás:** https://mmdszapp-regi.expo.app
**Dokumentáció:** [`docs/MMDSZ_dokumentacio.pdf`](docs/MMDSZ_dokumentacio.pdf)

## Funkciók

- Regisztráció közös kapitányi kóddal vagy e-mailes meghívóval, e-mail-megerősítés, jelszó-visszaállítás
- Szerepkörök: főszervező, szervező, zsűri, csapatkapitány, alcsapatkapitány, csapattag – szerveroldali jogosultságkezeléssel
- Diákigazolvány feltöltése és főszervezői elbírálás
- Két esemény (Diáknapok, Februtális) egy alkalmazásban, eseményváltóval
- Programnaptár napokra bontva, kiemelt programmal és közvetlen linkekkel
- Célcsoportos értesítések
- Csapatok, csapatprofilok és szponzorok kezelése
- Galéria, játékok, Photo Hunt, térkép
- Magyar és angol nyelvű felület

## Technológiák

| Terület | Technológia |
|---|---|
| Kliens | Expo 57, React Native 0.86, React Native Web, Expo Router, TypeScript |
| Háttérrendszer | Firebase Authentication, Cloud Firestore, Cloud Storage, Cloud Functions (2. gen., Node.js 22, europe-west1), Trigger Email bővítmény |
| Többnyelvűség | i18next, react-i18next |
| Tesztelés | Node.js test runner, @firebase/rules-unit-testing, Firebase emulátorok, Playwright |
| CI / kitelepítés | GitHub Actions, Firebase CLI, EAS Hosting |

## A tároló felépítése

```
MMDSZApp_Regi/            Expo / React Native kliens
  app/                    képernyők (Expo Router útvonalak)
  src/                    komponensek, szolgáltatásréteg, kontextusok, i18n, téma
  functions/              "events" függvénycsomag (Februtális, események)
  tests/                  egység-, szabály- és E2E tesztek
functions/                "default" függvénycsomag (regisztráció, meghívók)
firestore.rules           Firestore biztonsági szabályok
storage.rules             Storage-szabályok
firestore.indexes.json    Firestore-indexek
docs/                     dokumentáció (.docx, .pdf), diagramok, drótváz, kitelepítési útmutató
.github/workflows/        CI-folyamat
```

## Futtatás helyben

Előfeltételek: Node.js 22, npm, a teszteléshez Java 21 (Firebase emulátorok).

```bash
cd MMDSZApp_Regi
npm ci
npx expo start --web      # webes változat
npx expo start            # mobil (Expo Go)
```

## Ellenőrzések

```bash
cd MMDSZApp_Regi
npx tsc --noEmit
node --test tests/registration-functions.test.cjs tests/invite-security.test.cjs tests/registration-review.test.cjs
npm run test:rules
```

Ugyanezeket (és az integrációs, E2E teszteket) a GitHub Actions minden pull requestnél lefuttatja.

## Kitelepítés

A pontos, kötött sorrendű lépéseket a [`docs/KITELEPITES.md`](docs/KITELEPITES.md) írja le (Firestore-index → Cloud Functions → szabályok → webes alkalmazás).

## Munkafolyamat

- `main` – védett ág, csak pull requesttel és zöld CI-vel módosítható
- `develop` – integrációs ág
- `feature/…`, `fix/…`, `refactor/…`, `doc/…` – rövid életű munkaágak
- Commitüzenetek: a projekt utolsó szakaszától Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`)

## Csapat

| Név | Szerepkör |
|---|---|
| Zolcseák Dóra | Product Owner, fejlesztő – a projekt ötlete és alapjai, követelmények, PR-jóváhagyás, Firebase |
| Német-Deák Bence | fejlesztő – hibajavítás, diagramok |
| Butyka Hunor | fejlesztő – üzleti terv, dokumentáció |
