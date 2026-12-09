# Echogenesis — Songs of the Deep

Development build 0.4.0. Eating grants DNA energy, and every filled DNA bar unlocks a random mutation choice. The global DNA level (and its energy requirement) never resets on a dive. The first four mutation selections at each depth fill the local growth row and summon that depth's single guardian. Defeat the guardian to earn a body-plan metamorphosis choice; claim it to unlock the dive. Additional mutations remain available after victory, but the local row stays full and no further guardian spawns. Diving resets the local row, guardian and pressure; all mutations, forms, DNA level and leftover energy carry forward. The final depth's gate ascends.

Passive pulse, auto-aimed rail and seeking needles operate independently. Dash and temporary shield are active. Vitality is independent of mass; zero HP ends the run.

Pressure continually increases enemy count, aggression and music tempo. After 30 seconds at maximum pressure (initially 165 seconds into a depth), critical environmental stress drains an increasing percentage of maximum HP each second and bypasses shield/dash/armor. Food grants more DNA at deeper depths (+55% per depth index). Timings and damage are preliminary balancing choices, not playtested.

Run `python -m http.server 8000` from the root for browser testing; `npm test` for logic tests. Android debug APK builds on main via GitHub Actions. Boss-specific attack patterns, balancing and advanced anatomy remain future work.

## v0.4 balance and controls
The player begins without an automatic weapon. Food grants unchanged DNA but only 20% of previous physical growth; body radius is softly limited to 17–26 world units and mass is capped per depth. Guardians have 82–110 unit collision radii, separate HP and visibly larger radial anatomy. Dash rams hostile creatures once per dash, dealing base 30 damage plus 5 per depth index, with Spine Ram synergy bonuses. Dash has no invulnerability: surviving enemies counter, thorned enemies retaliate even on lethal impact, and the timed shield blocks these hits. Shield and dash buttons trigger independently on pointer-down, permitting simultaneous use. Every weaponless mutation offer includes at least one automatic weapon option without forcing it. The compact HUD uses two rows, plus a boss HP strip when relevant. Values are initial tuning and require Android playtesting.
