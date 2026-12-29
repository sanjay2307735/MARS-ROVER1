ARES-7 Mars Rover — Audio Assets
================================

This game uses a self-contained procedural Web Audio API synthesizer built into
`game.js` (class `SoundEngine`). All sound effects — rover electric drive hum,
RCS thruster flames, crystal pickups, sonar scanner pings, landing impacts,
dust storm wind ambience, checkpoint beacons, and UI feedback — are synthesized
in real time with zero external downloads or CORS requirements.

This ensures the game runs 100% locally offline, even when opened directly via
`file://index.html`.
