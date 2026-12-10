# Echogenesis — Songs of the Deep

Development build 1.4.1. Eating grants DNA energy, and every filled DNA bar unlocks a random mutation choice. The global DNA level (and its energy requirement) never resets on a dive. The first four mutation selections at each depth fill the local growth row and summon that depth's single guardian. Defeat the guardian to earn a body-plan metamorphosis choice; claim it to unlock the dive. Additional mutations remain available after victory, but the local row stays full and no further guardian spawns. Diving resets the local row, guardian and pressure; all mutations, forms, DNA level and leftover energy carry forward. The final depth's gate ascends.

Passive pulse, auto-aimed rail and seeking needles operate independently. Dash and temporary shield are active. Vitality is independent of mass; zero HP ends the run.

Pressure continually increases enemy count, aggression and music tempo. After 15 seconds at maximum pressure (375 seconds into a depth), critical environmental stress drains an increasing percentage of maximum HP each second and bypasses shield/dash/armor. Food grants more DNA at deeper depths (+55% per depth index). Timings and damage are preliminary balancing choices, not playtested.

Run `python -m http.server 8000` from the root for browser testing; `npm test` for logic tests. Android debug APK builds on main via GitHub Actions. Boss-specific attack patterns, balancing and advanced anatomy remain future work.

## v0.4 balance and controls
The player begins without an automatic weapon. Food grants unchanged DNA but only 20% of previous physical growth; body radius is softly limited to 17–26 world units and mass is capped per depth. Guardians have 82–110 unit collision radii, separate HP and visibly larger radial anatomy. Dash rams hostile creatures once per dash, dealing base 30 damage plus 5 per depth index, with Spine Ram synergy bonuses. Dash has no invulnerability: surviving enemies counter, thorned enemies retaliate even on lethal impact, and the timed shield blocks these hits. Shield and dash buttons trigger independently on pointer-down, permitting simultaneous use. Every weaponless mutation offer includes at least one automatic weapon option without forcing it. The compact HUD uses two rows, plus a boss HP strip when relevant. Values are initial tuning and require Android playtesting.

## v0.5 pacing, UI and sound
Pressure levels begin at 110, 160, 210, 260, 310 and 360 seconds of active time at each depth. The late pressure curve is much steeper: max pressure uses up to 68 + 3 × depth-index ordinary hostiles, an approximately 0.38-second spawning interval before the depth adjustment, 2.25× aggression speed before depth adjustment, and +22 ordinary contact damage. Critical membrane stress begins at 6:15. Eat plucks have 0.65 amplitude (about -3.7 dB), including the pick transient, without changing backing arrangement or other sounds. Chorus Sonar starts with a 100-unit radius and maximum pull speed of 24 units/s, fading toward the edge; stacking and synergy bonuses are capped at 155 radius and 54 speed. Notices sit beneath the HUD, and DNA/form choices appear at the top. These are preliminary balance values.

## v0.5.1 mobile onboarding
Landing-page instructions explain touch steering, DASH, SHIELD, feeding, automatic weapons, mutation selection and diving. Keyboard controls remain available for desktop development testing only and are not advertised in the app.

## v0.6 phase one
Mutation inventory strip groups duplicate organs by level. Ambient food drops progressively with depth and is absent at the Maw Beyond, where prey cannot be swallowed and all energy comes from kills. Kill drops gain additional energy at depth. Guardian HP is increased 65–110%, contact damage increased, and six attack modules are arranged into eight depth kits; low health accelerates attacks. Each depth adds a distinct synchronized boss ostinato that fades in/out. Eating and weapon sounds have separate post-distortion gain staging (18% dry, 12% wet input); backing music stays unchanged. See v0.6.1 for the expanded roster and habitat pass. Balance and audio require device testing.

## v0.6.1
Eight animated non-blocking habitats, improved membranes and cilia; seven additional passive weapons, eight support mutations and eight pair synergies; seven new predators. Initial balancing and performance require device tests.

## v0.6.2 encounter and audio tuning
Guardian HP tripled relative to v0.6.1 (first guardian 1,089 HP). Higher initial and local enemy density, faster spawning and larger pressure caps; distant enemies are recycled near the player when the global cap is reached. Pressure timing is unchanged. Mutation and dive chimes use the same quiet post-distortion feedback path as eating. The boss overlay is a sustained, detuned sawtooth bass ostinato with sub reinforcement and depth-specific rhythmic patterns and modal notes. Values require mobile playtesting.

## v0.6.3
Mobile bottom strip reserves space for pause and mute, shrinking visualizers first. Weapon effects have their own dry, limited post-drive bus (gain .025 versus previous .18, about -17 dB before limiting); no weapon delay/reverb spill, rapid needle ticks coalesce. DNA collection and mutation chimes are unchanged. Boss saw ostinato follows the pad's four-chord/eight-bar progression with alternate bar endings; original bass is ducked while the guardian is present. Guardian HP is fixed by depth at 650 / 1700 / 3500 / 6500 / 11000 / 19000 / 32000 / 52000. No adaptive health penalty for extra mutations. Difficulty and audible mix need phone testing.

## v0.7.0
All 25 mutations cap at 10; next duplicate becomes a distinct super evolution and is removed from future offers. A reserved specialization pick supports focused builds. Skip grants +15 max HP and full heal and counts toward depth growth, but cannot skip guardian metamorphosis. Final form triggers an animated ascension and run summary without requiring the final gate.

## v0.7.1
Eight unique guardian mechanics supplement shared patterns: feeding frenzy with exposed recovery, marked teleport ambush, healing brood, crushing circle, four-ray resonance lattice, five vent eruptions, damage-resistant crystal shell broken by ram, and extinction pulse with a marked refuge. Telegraphs are visible in world space and the active special is shown in the objective HUD. Existing HP curve and pressure timing unchanged. Device balance testing pending.

## v0.8.0 — Gesture performance
Hold primary touch to steer, lift to stop; quick first tap then second touch within 300 ms triggers dash toward the second contact (hold it for full dash). Additional touch triggers shield independently; no secondary steering. Cooldown labels replace large buttons. Primary touch X controls pad resonance, Y controls logarithmic cutoff (450–5000 Hz); releasing returns to neutral. Boss sustained saw/sub voices glide through the pad's four-chord progression and filter opens during signature telegraphs/execution. Existing weapon and DNA audio paths, HP, attack damage and pressure timing unchanged. Phone gesture and audio testing required.

## v0.8.1 — Two-finger action gestures
Primary touch steers and modulates music continuously. A secondary tap shorter than 250 ms dashes toward the current primary target on release; holding for 250 ms activates the existing timed shield once, without a dash on release. Lift the primary finger to stop. Cancellation, pause, mutation overlays and primary release cancel pending secondary actions. Original cooldowns, shield duration, dash momentum, and audio remain unchanged.

## v0.8.2 — Camera and touch continuity
Camera uses fast smooth following with a hard screen-space drift cap of 9% of each dimension or 40 CSS pixels, whichever is smaller. Mutation choices, including skip and form rewards, preserve the primary touch and cancel only pending secondary combat actions; direct pointer-release selection supports non-primary Android touches. Combat simulation remains paused during choices. A small golden arrow beside the swimmer points to the nearest dive gate after guardian defeat, disappears upon entering its radius, and is absent during the final ascension. Gesture thresholds, audio balance and difficulty unchanged.

## v0.8.3 — Water inertia
Releasing the primary touch removes active thrust and dash status but preserves velocity. Exponential drag (9/s) gives a brief, frame-rate-independent coast, settling to rest below 3 world units/s. Wall collisions cancel outward drift; explicit reset/pause still clears velocity. Camera, secondary gestures, mutation selection and dive arrow are unchanged.

## v0.9.0 — Living rhythm
All eight depth scores retain their original scales, chord progressions and base BPMs but use a dry four-on-the-floor punch kick, offbeat hats, backbeat claps, chord-aware saw/sub bass, layered synth stabs and sidechained pads. The boss drone remains sustained and independent of the pump filter. Scheduled kick timestamps drive a half-cosine pulse lasting up to 200 ms. Movement multiplier = tempo/baseTempo × (1 − .68 × pulse) / (1 − .68 × duration/(2 × beatPeriod)); the integrated mean is tempo/baseTempo, so more frequent slowdowns are compensated and pressure makes intervening movement faster. Player, critter, food, projectile and particle displacement share this pulse; pressure, cooldowns, HP damage and attack telegraph timers remain on the normal gameplay clock. Habitat, cells and DNA glow gently swell on every kick. Device audio mix and feel require testing.

## v1.0.0 — Twin-stick combat
One random starting weapon; six replaceable weapon organs. Left floating stick moves, right stick aims and attacks while deflected. No dash or shield. 23 universal passive mutations, each with level-10 mastery and an eleventh-pick super form. A replacement weapon is offered at every fifth DNA level or with a 16% chance on other levels, keeping all passives. Ten revised pair synergies and five body plans. Directional melee, ranged, chained and area weapons respond differently to universal stats. Crystal shell breaks under accumulated weapon damage. Existing rhythm, pressure, dive/ascension and touch music retained. New damage values need device balance testing.

## v1.1.0 — Living weapons
Weapon-colored body membranes blend smoothly at replacement. Six distinct gradient-shaded organic organs share an animation pose with projectile and beam origins: jointed sweeping scythe, recoiling needle tube, extending electric tendril, contracting acid sacs, telescoping bone lance and charging rail ridges. All breathe subtly on the musical beat. Projectile shapes and arc lightning are distinct. Damage, fire intervals and target reach values are unchanged; projectile origins now follow the mouth or muzzle, with range compensation and swept first-step collision. Rendering tests cover every organ and animation state.

## v1.1.1 — Paired scythes and translucent weapon tissue
Two mirrored jointed scythe arms close inward simultaneously, meet on the aim axis at 72% of the animation, and reopen. Paired slash trails converge on the same axis. Both arms represent one attack; damage and all other combat stats remain unchanged. Weapon tissue now uses body-like translucent gradients and subdued outlines, with softer muzzle flashes, projectiles and beams. Enemy warning effects remain unchanged.

## v1.2.0 — Twin-stick musical expression
Left stick vertical deflection modulates the pad low-pass cutoff (320–6000 Hz; 900 Hz neutral). Right stick horizontal deflection controls a separate dotted-eighth chord-stab delay mix (0–60%; 18% neutral). Both smoothly return to neutral on release and preserve current stick values across dives. Drum, DNA and guardian buses are independent. Six distinct scale-based weapon instruments use a new clean .12 gain bus into the existing weapon limiter; legacy SFX remain on the quieter .025 bus. Musical notes coalesce per subdivision without delaying attacks. Device mix requires listening tests.

## v1.3.0 — Circular ecosystems and guardian endurance
Each depth is circular with its original diameter (21.5% less area than the square). Natural reef, vegetation, rock, crystal, vents and organic tissue replace the force field. Circular containment applies to swimmers, food, gates, shots and guardian warning positions. Fixed guardian HP: 2400,6000,12000,23000,40000,68000,110000,175000. DNA, kill and mutation cues retain the guitar timbre with clean .12 gain through the shared weapon limiter, without a separate wet bypass. Shorter decay and two notes per slot reduce stacked peaks; a final soft ceiling limits sample amplitude below .90. Device balance and listening tests remain necessary.

## v1.4.0 — Interactive tutorial
Landing screen has Start Game and Tutorial. A separate seven-step practice session uses real twin-stick movement, attacks, DNA drops, mutation cards, four growth nodes, a weaker guardian, metamorphosis and dive gate. A nonblocking guide highlights targets and DNA. Pressure and ambient predators are disabled in practice, damage cannot kill, and scripted DNA accelerates progression. The completion screen starts a fresh normal campaign or returns to the menu; practice upgrades do not carry over.

## v1.4.1 — Growth melody mix correction
High-combo accompaniment now uses the same controlled feedback guitar channel as collection and mutation melodies. Growth fanfares cannot stack, and their velocity is .42; guardian spawn/pressure stings use the limited musical instrument bus. Weapon, pad, drum and DNA collection settings remain unchanged. Device listening is still needed.

## v1.5.0 — Evolution Archive (round 2, phase 1)
Each real guardian awards one persistent Super DNA. Purchases expand the random weapon and universal mutation pools, with no permanent stat bonuses. Six new weapons are implemented; four can be purchased, while Prismatic Organ and Gravity Maw are reserved for future Labyrinth discoveries. Six new unlockable passives include kick damage, swimming damage, hit protection, DNA yield, kill healing and critical damage. First completed campaign is recorded in localStorage; a run started after a prior victory qualifies for the future Labyrinth. No Labyrinth rooms are present in this phase. Tutorial gives no meta rewards. Existing beta wins were not saved by older builds.

## v1.6.0 — The Labyrinth
A second victorious dive run can continue into a 22-room procedural endgame. The original organism, weapon and mutations carry over, with a 25% max-health recovery on entry. Real square, wide, L, T, tall and cross-shaped chambers seal until all enemies die; cleared rooms retain their state and uncollected DNA. No pressure or guardian nodes, slower DNA drops, six new enemies, hidden final boss entrance eleven passages from the start; hidden passages to Prismatic Organ and Gravity Maw permanent unlocks, healing sanctuaries and a DNA cache. A fogged minimap shows explored and adjacent rooms. The three-phase Primordial Architect has 260,000 HP, regenerative shielding organs, lattice beams, collapse circles, barrages and refuge mechanics. Three new 148 BPM dark electronic grooves add FM pulses and escalation in boss phases. The final victory records persistent Labyrinth wins and awards one Super DNA. Device playtesting is necessary for balance and layout.

## v1.7.0 — Ancient depths polish
Rounded physical chamber outlines and organic walls/portals, richer procedural decorations, shape-and-exit minimap, 8–16 tougher enemies per chamber with six additional enemy species. Prismatic Sentinel (125k HP) and Gravitic Leviathan (165k HP) guard the ancient organs and use their respective weapon attacks. Architect has sequential 240k/320k/440k HP bars (1 million total), with mandatory phase transitions. Dimmed acid pools. Ascension now leaves safe interactive exit portals, including the Labyrinth portal after a prior victory. Separate 126 BPM Dorian electronic menu overture. Android permits immediate WebView audio; browsers may need a tap. Device playtesting required for difficulty and performance.
