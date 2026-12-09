# Echogenesis — Songs of the Deep

Development build 0.2.0. Eat to earn DNA; pick one of three mutations per node. Complete four nodes to choose a new form and attract a guardian boss. Defeat all summoned bosses to unlock diving. Stay and feed or descend for richer nutrition and stronger enemies. Each depth requires a new metamorphosis; additional forms summon additional bosses, queued if necessary. The eighth depth's unlocked gate ascends.

- Passive pulse (starter organ), auto-aimed piercing rail and seeking needle weapons work simultaneously.
- Dash and timed shield are the two active abilities. Touch buttons, Space for dash, F/Shift for shield.
- Health is separate from mass. Hostile contacts and boss projectiles damage vitality; zero HP ends the run. Food, heart mutations, boss defeats and dives restore some health.
- Continuous pressure-driven spawning and tempo; deeper food gives +55% DNA per depth index without changing physical growth. No scripted waves.
- Initial tuning: 100 HP, 1.6-second shield with 8-second cooldown, escalating DNA thresholds, one shared guardian attack pattern across eight named bosses. Future work: boss-specific behavior and balance, polished rendering and anatomy-aware collisions.

Run `python -m http.server 8000` in the root for browser testing. Run `npm test` for logic tests. Android debug APK builds in GitHub Actions on main; local build with JDK 17, Android SDK 35 and Gradle 8.9: `gradle -p android :app:assembleDebug`.
