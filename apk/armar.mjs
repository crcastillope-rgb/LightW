/* Arma el proyecto de Android en apk/android: lo crea Capacitor y aquí se le pone la versión, los permisos, los textos, el ícono y la firma.
   Se rehace desde cero cada vez: no edites apk/android a mano. */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
process.chdir(dirname(fileURLToPath(import.meta.url)));
const version = JSON.parse(readFileSync('../package.json', 'utf8')).version, [a, b, c] = version.split('.').map(Number), numero = a * 10000 + b * 100 + c, A = 'android/app/', R = A + 'src/main/res/';
rmSync('android', { recursive: true, force: true }); execFileSync(process.execPath, ['node_modules/@capacitor/cli/bin/capacitor', 'add', 'android'], { stdio: 'inherit' });
/** Cambia un texto y se detiene si no lo encuentra: así un cambio de Capacitor no pasa callado. */
const cambia = (f, ...l) => { let s = readFileSync(f, 'utf8'); for (const [x, y] of l) { if (!(x instanceof RegExp ? x.test(s) : s.includes(x))) throw new Error(`No encontré «${x}» en ${f}: revisa si cambió Capacitor.`); s = s.replace(x, () => y); } writeFileSync(f, s); }, pon = (f, s) => { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, s.trim() + '\n'); };

cambia(A + 'build.gradle', [/versionCode \d+/, `versionCode ${numero}`], [/versionName "[^"]*"/, `versionName "${version}"`],
  ['    buildTypes {\n        release {\n', `    signingConfigs {
        lightw {
            def p = new Properties()
            def f = rootProject.file('../llave.properties')
            if (f.exists()) { p.load(f.newInputStream()); storeFile rootProject.file('../llave.p12'); storeType 'pkcs12'; storePassword p.clave; keyAlias 'lightw'; keyPassword p.clave }
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.lightw
`]);
cambia(A + 'src/main/AndroidManifest.xml', ['android:allowBackup="true"', 'android:allowBackup="false"'], ['android:launchMode="singleTask"', 'android:launchMode="singleTask"\n            android:screenOrientation="portrait"'],
  ['    <uses-permission android:name="android.permission.INTERNET" />', `    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.VIBRATE" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.USE_EXACT_ALARM" />
    <uses-feature android:name="android.hardware.camera" android:required="false" />
    <uses-feature android:name="android.hardware.location.gps" android:required="false" />`]);
cambia(R + 'values/strings.xml', ['</resources>', `    <string name="capacitor_background_geolocation_notification_channel_name">Rutas que se están midiendo</string>
    <string name="capacitor_background_geolocation_notification_icon">drawable/ic_stat_lightw</string>
    <string name="capacitor_background_geolocation_notification_color">#FF5364</string>
</resources>`]);

// ---- ícono: la misma pesa de la web (tools/mkicons.py), dibujada en vector ----
const caja = (x, y, w, h, r) => `M${x + r},${y}h${w - 2 * r}a${r},${r} 0 0 1 ${r},${r}v${h - 2 * r}a${r},${r} 0 0 1 -${r},${r}h-${w - 2 * r}a${r},${r} 0 0 1 -${r},-${r}v-${h - 2 * r}a${r},${r} 0 0 1 ${r},-${r}z`, disco = (x, y, w, h, r) => caja(x, y, w, h, r) + caja(512 - x - w, y, w, h, r), pesa = caja(150, 242, 212, 28, 8) + disco(124, 168, 46, 176, 14) + disco(86, 194, 34, 124, 12) + disco(70, 232, 18, 48, 6);
const vector = (lado, k, sombra, color = '#FFFFFF') => `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="${lado}dp" android:height="${lado}dp" android:viewportWidth="${lado}" android:viewportHeight="${lado}">
${(sombra ? [[16, '#050308'], [0, color]] : [[0, color]]).map(([d, col]) => `    <group android:scaleX="${k}" android:scaleY="${k}" android:translateX="${(lado / 2 + (d - 256) * k).toFixed(3)}" android:translateY="${(lado / 2 + (d - 256) * k).toFixed(3)}">
        <path android:fillColor="${col}" android:pathData="${pesa}" />
    </group>`).join('\n')}
</vector>`;
for (const d of readdirSync(R)) if (/^(mipmap-.*dpi$|drawable-(land|port)-)/.test(d)) rmSync(join(R, d), { recursive: true }); for (const f of ['drawable/splash.png', 'drawable-v24/ic_launcher_foreground.xml', 'values/ic_launcher_background.xml']) if (existsSync(R + f)) rmSync(R + f);
pon(R + 'drawable/ic_launcher_background.xml', `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <gradient android:angle="315" android:startColor="#FF5A6A" android:endColor="#8B5CF6" />
</shape>`);
pon(R + 'drawable/ic_launcher_foreground.xml', vector(108, 0.158, true)); pon(R + 'drawable/ic_launcher_monochrome.xml', vector(108, 0.158, false)); pon(R + 'drawable/ic_stat_lightw.xml', vector(24, 0.0585, false));
for (const f of ['ic_launcher', 'ic_launcher_round']) pon(`${R}mipmap-anydpi-v26/${f}.xml`, `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_launcher_background" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
    <monochrome android:drawable="@drawable/ic_launcher_monochrome" />
</adaptive-icon>`);
// ---- al abrir: fondo de LightW con el ícono al centro ----
pon(R + 'drawable/splash.xml', `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:drawable="@color/lightw_fondo" />
</layer-list>`);
pon(R + 'values/lightw.xml', `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="lightw_fondo">#160C1F</color>
</resources>`);
cambia(R + 'values/styles.xml', ['<item name="android:background">@drawable/splash</item>', '<item name="android:background">@drawable/splash</item>\n        <item name="windowSplashScreenBackground">@color/lightw_fondo</item>']);
console.log(`Proyecto listo: LightW ${version} (${numero})`);
