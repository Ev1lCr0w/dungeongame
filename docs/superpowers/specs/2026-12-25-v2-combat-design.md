# v2: tactical combat

**Why:** fights were bump-and-wait. Give the player a decision every turn, and show the consequences first.

**Rules (approved)**
- Exploring is unchanged. When a foe notices you, a fight starts; hitting an unaware foe gives you a free first turn.
- Each turn: 5 tiles of movement (split freely), one action, one bonus action. Leaving a foe's reach gives it a free hit.
- Foes show their plan. Area attacks lock onto tiles and can be dodged, or made to hit other foes.
- Oil slows and burns; fire spreads through oil and barrels; ice trips; water carries lightning.
- Fewer, deadlier monsters. Walk-and-attack in one click; on touch, tap to preview and tap again to confirm.
- A bottom bar replaces the side panel.

**Approaches:** full turns (chosen) over today's one-step turns plus previews (faster, less tactical).

**My calls:** foes and hero both move in four directions during fights and strike in eight. Most foes match the hero's speed, so
nobody can be kited forever. Rogues' Cunning Action also hides them, which is how they set up Sneak Attack.
`v2/combat.js` holds the fight; `v2/battlefield.js` draws it. Main.html stays frozen.
