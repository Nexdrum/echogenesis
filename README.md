# Echogenesis — Songs of the Deep

Development build 0.1.0. Run `python -m http.server 8000` and visit localhost:8000. Touch, mouse or WASD steering; tap/Space dash; F or FIRE activates weapons.

- Eight original musical depths and ecosystem simulation.
- Feed for permanent DNA independent of mass. Four mutation nodes per row unlock a separate body-plan choice weighted by prior mutations.
- Five body plans and five initial functional synergies. Procedural animated anatomy for player and NPCs, with visible organs for mutations. Collision shapes are still inherited from the prototype.
- Threat pressure increases tempo target by 4% per level; the clock approaches it smoothly while quantizing bites to its scheduled grid. Diving resets pressure.
- Offline web app and Android WebView wrapper with packaged local assets.

## Android
GitHub Actions builds a debug APK on pushes to main and manual runs. Download the Echogenesis-debug artifact from a successful run and extract app-debug.apk. This is a development build, not a Play Store release. For local builds use JDK 17, Android SDK 35 and Gradle 8.9: `gradle -p android :app:assembleDebug`.

Run `npm test` for initial biology tests. Device playtesting, polished art, anatomy-aware collisions and balancing remain open.
