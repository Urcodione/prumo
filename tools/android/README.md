# APK do PRUMO (caminho de teste no celular)

A 4.0 saiu só como zip web. Da 4.1 em diante o empacotador mora no repo:
`build-apk.sh` monta um APK WebView com o `prototype/` inteiro nos assets
(sem Gradle: `javac` + `d8` + `aapt2` + `zipalign` + `apksigner`), e o
workflow `.github/workflows/prumo-41.yml` gera o APK a cada push na `main`
(artifact `prumo-apk-<sha>`) e republica na release quando sai uma tag
`v4.1*` — correção empurrada gera asset novo, nunca sai verde sem republicar.

## Local

Requer JDK 17+ e Android SDK com `platforms;android-34` e `build-tools`:

```sh
export ANDROID_HOME="$HOME/Android/Sdk"
tools/android/build-apk.sh prumo-4.1.apk
```

## Assinatura (importante para instalar por cima)

O APK de teste é assinado com `tools/android/debug.keystore`, gerado na
primeira execução se não existir. **Guarde esse arquivo**: um APK assinado
com outra chave não instala por cima do anterior (precisa desinstalar, e
desinstalar apaga o save). No CI o workflow restaura/salva o keystore via
cache; se o cache expirar, o próximo APK exigirá desinstalar o anterior.
Para uma chave estável de verdade, defina o secret `PRUMO_KEYSTORE_B64`
(base64 do keystore) — o workflow usa ele quando presente.

## WebView e file://

Módulos ES (`sceneArt.js` → `scene3d.js` → `vendor/`) em `file://` exigem
`allowFileAccessFromFileURLs`. A casca só carrega
`file:///android_asset/www/` e bloqueia navegação para qualquer outra URL;
nenhum conteúdo remoto entra. O save vive em `localStorage` (DomStorage
ligado), como no navegador.
