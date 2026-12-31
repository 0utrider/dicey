# Things Got Dicey

<div align="center">

[![Part of Outrider's Outpost](https://img.shields.io/badge/Part%20of-Outrider%27s%20Outpost-7000d6?style=for-the-badge)](https://0utrider.github.io/outpost/)
[![Available on Foundry Package Browser](https://img.shields.io/badge/Foundry-Package%20Page-7000d6?style=for-the-badge)](https://foundryvtt.com/packages/dicey)

<img src="media/dice.gif" width="600" alt="Eight animated d20s: Glitter Hearts, Black Dragon, Warpstone, Nian, I Hate Valentine's, Amethyst Dragon, Red Envelope and New Moon">

*The odd sibling of the dice family.*

</div>

Holiday, dragon and damage type dice sets for [Dice So Nice](https://foundryvtt.com/packages/dice-so-nice), with screen effects and sounds. Even better with [Dicer](https://github.com/roileaf/dicer).

Foundry VTT v14 and Dice So Nice 7 or later. Dicer is optional; if you use it, update it to 2.0.5 or later.

| | Dice So Nice alone | With Dicer 2 |
|---|---|---|
| Holiday sets | Countdown, Gelt, Blue and Silver, Gingerbread, Harvest Corn, Ugly Sweater, Dreidel, Red Envelope, Dragon Dance, Lantern Glow, Hoa Mai, Hoa Đào, Saekdong, White Month, Wind Horse | all of them |
| Dragons | yes | yes |
| Axehead dice and the cut-tip d4 | yes | yes |
| Warpstone, Glitter Hearts, I Hate Valentine's and Dark Skulls dice | yes | yes |
| Holiday dice, screen effects, jingles | yes | yes |
| Damage type and Hero Die sets, to wear | yes | yes |
| Damage type sets on damage rolls, Starry Night | | yes |
| Moving insides, trails, landing effects, blinking LEDs | | yes |
| Holiday Hero Die, pet hats, theme browser tabs | | yes |

Dicer can be switched on or off at any time. The next time a player loads the world their set changes to the version that fits, and their own dice are kept. Dicer 1 is not supported: with it, Dicey works as if Dicer were not there. To stay on Dicer 1 or Dice So Nice 6, use [Dicey 1.2.1](https://github.com/0utrider/dicey/releases/tag/v1.2.1). Without Dicer, a GM sees a short note about it once.

Dicey's settings are in [Outrider's Outpost](https://github.com/0utrider/outpost), a free module with one settings window for all Outrider modules. See [Settings](#settings).

[Outrider's RNG](https://github.com/0utrider/outrider-rng) is recommended too, but not needed.

## Install

Paste this manifest URL into **Add-on Modules → Install Module**:

```
https://github.com/0utrider/dicey/releases/latest/download/module.json
```

## Dice So Nice looks

Without Dicer, pick a Dicey set in **3D Dice Settings**, under **Things Got Dicey** in the theme list, or let **Holiday dice** pick one. **Warpstone** (light moving through a cracked crystal), **Glitter Hearts** (hearts and glitter drifting inside the die), **I Hate Valentine's** (black glass, with white hearts that rise to the faces and sink again) and **Dark Skulls** (the same with skulls) are in the same list, with or without Dicer. With Dicer they are also sets in its theme browser: Warpstone and Glitter Hearts under All year, I Hate Valentine's and Dark Skulls with their holidays. Their materials are listed there as well, with settings of their own.

| Warpstone | Glitter Hearts | I Hate Valentine's |
|---|---|---|
| ![Warpstone dice](media/warpstone.webp) | ![Glitter Hearts dice](media/glitter-hearts.webp) | ![I Hate Valentine's dice](media/i-hate-valentines.webp) |

## Dice shapes

**Cut-tip d4**: a d4 with its tips cut off and the number on each cut, so you read the number on top. In **3D Dice Settings** click the D4 and pick it as **Dice Pack**. The gear beside it sets the surface (solid, forged steel, Warpstone, Glitter Hearts, Dark Hearts or Dark Skulls), colours and font. It has its own colours and does not take those of your set. It stays on when you change sets or a holiday set takes over, until you change the D4 there again. Works with or without Dicer.

**The D4 of our sets** is the axehead one: while you wear a Dicey set, every D4 you roll is long and bladed, damage dice included. To have another one with every set, click the D4 in **3D Dice Settings** and pick its **Dice Pack**, or switch off **Axehead D4 with Dicey sets** under **Dice shapes** in Dicey settings. With dice that are not ours, nothing changes.

<img src="media/axehead-d4.gif" width="600" alt="Eight turning axehead d4s: Jester, Bead Throw, King Cake, Rose Under Glass, Candy Hearts, Cupid's Quiver, I Hate Valentine's and Void">

**Axehead**: a full set (D4, D6, D8, D10, D12, D20 and D100) of long, bladed dice in dark hammered steel with bright honed edges. The D20 keeps its usual shape. In **3D Dice Settings** pick Axehead as **Dice Pack** for all dice, or click a die to pick it for that one. **Axehead, pointed D20** is a bladed D20, picked on the D20; it rolls a little longer. They have the same settings and stay on the same way.

**Axehead, in your own look** and **Axehead, pointed D20, in your own look** are the same shapes in whatever your dice wear: any Dicey or Dicer set, or plain Dice So Nice colours, with its insides, font and effects. Change your set and the shape stays. The first has no D20 of its own; pick the pointed one on the D20 if you want it bladed too.

![Axehead dice on the table](media/axehead.webp)

## Dragons

Fifteen sets in three families. On a natural 20 that dragon flies across the screen and breathes. They work with or without Dicer; with it, they have their own **Dragons** tab in the theme browser.

![The fifteen dragon d20s](media/dragons.webp)

- **Chromatic** (Black, Blue, Green, Red, White): keeled scales with acid, lightning, poison, fire or frost running under them.
- **Metallic** (Brass, Bronze, Copper, Gold, Silver): plates of polished metal, a gleam passing over them.
- **Crystal** (Amethyst, Quartz, Emerald, Sapphire, Topaz): cut stones whose facets catch the light one by one.

![A gold dragon and a black dragon crossing the screen on a natural 20](media/dragon-nat20.webp)

## Damage type sets

You can wear any of the 14 damage type sets, with or without Dicer: pick it in **3D Dice Settings**. Everything else in this section needs Dicer 2.

A set of 14 damage type dice themes plus Starry Night, built for readable numbers (every theme uses the blackletter font, including over animated interiors): acid, bleed, cold, electricity, fire, force, mental, physical, poison, precision, sonic, spirit, vitality, void.

They show up in Dicer's theme browser by name (`Fire`, `Cold` and so on) with a **Things Got Dicey** tag, and a landing effect and sound where the matching Dicer built-in has one. Acid, Poison and Mental have their own: a corrosive splash with a chemical hiss, purple fumes with thick drips and a sinking gulp, and a psychic ping that swells in backwards. Effects and sounds play for these sets by default or as a **World choice**; Dicer plays none for a **My override** pick.

Damage dice use these sets by default, for everyone in the world. A GM can go back to Dicer's own with **Dicey damage dice** on the **Damage dice** tab of Dicey settings. A type the GM or a player has picked in Dicer's damage type map keeps that pick, and nothing is written into Dicer's settings.

Dicer's **Damage type map** only lists its own looks, so this module lays out the **World choice** and **My override** dropdowns as: Default, then **Things Got Dicey · Damage types**, then Dicer's own choices, then **Things Got Dicey** (every other Dicey set, holiday sets included). **Default** is the Dicey damage set while **Dicey damage dice** is on.

## Holiday dice

With Dicer, Dicey adds two tabs to its theme browser. **Dicey** has the regular Dicey sets, with any holiday sets in season at the top. **Holidays** has every holiday set, the ones in season first, then the rest in the order they come up.

The bottom row of the settings window has buttons for the theme browser (**Browse themes**) and Dice So Nice's own window (**3D Dice Settings**).

In the **All** tab, holiday sets show only while their holiday is in season, and Dicey's in-season sets sit just after the sets you already use (your default and any assigned to a slot). Both can be turned off in the settings.

Hover a Dicey card for a line or two about the set: the holiday, the culture it comes from and why it looks the way it does.

The **Holidays** tab shows the sets of holidays in season, then the next holiday under **Coming up**. Every other holiday is one simple card (the Dicey logo, no 3D preview): click it to see its sets, which stay open until you close the window. Holidays still in the works share a single **Coming soon** card.

Each holiday has a featured set and can have more. **Holiday dice** is on by default: your dice switch to a holiday set while one is in season, by default a random holiday in season and then one of its sets, each time you load the game (or the main set of the holiday that started most recently, if you prefer). Each player can turn it off, or leave out holidays they do not want, in the settings (a GM can also set it for everyone). The first time a player loads a world with Dicey on, a small popup shows how it is set for them and opens the settings. When the season ends, or you turn it off, your own dice come back.

Seasons (some overlap on purpose):

| Holiday | Window |
|---|---|
| New Year | Dec 27 to Jan 7 |
| Lunar New Year | two weeks before to one week after |
| Valentine's Day | Feb 1 to Feb 15 |
| Mardi Gras | two weeks up to Fat Tuesday |
| St. Patrick's Day | Mar 1 to Mar 18 |
| Easter | two weeks before Easter Sunday to Easter Monday |
| Earth Day | Apr 15 to Apr 23 |
| Summer Solstice | Jun 14 to Jun 28 |
| Independence Day | Jun 25 to Jul 6 |
| Halloween | Oct 1 to Nov 1 |
| Day of the Dead | Oct 28 to Nov 3 |
| Veterans Day | Nov 4 to Nov 18 |
| Thanksgiving | two weeks before, through the Sunday after |
| Christmas | the day after Thanksgiving to Dec 26 |
| Hanukkah | six days before the first candle through the eighth day (from the Hebrew calendar) |
| Winter Solstice | Dec 14 to Dec 28 |

Dates follow the computer's own calendar. To see the browser as it would look on another day, run `game.modules.get("dicey").api.holidays.preview("2026-12-20")` in the console. `preview()` goes back to today.

On a natural 20 the Christmas sets play a short carol on bells, picked at random from Jingle Bells, Hark! the Herald Angels Sing, Joy to the World, Deck the Halls, Carol of the Bells, We Wish You a Merry Christmas, O Come All Ye Faithful, Angels We Have Heard on High, sleigh bells and ice chimes (everyone at the table hears the same one). Sugar Plum plays the Dance of the Sugar Plum Fairy, Up on the Housetop its own carol, and Silent Night its own music box. Each player can turn them off with the **Jingles** switch on the **Effects** tab; everyone else still hears theirs.

Dicey also draws a few effects of its own, with no extra modules: a pine garland with holly and blinking Christmas lights around the screen on a natural 20 (every Christmas set but Silent Night, which gets snow); the same garland after Krampus got to it, torn and trodden, with dead bulbs and sparking wires, on a natural 1 (every Christmas set but Gingerbread, which crunches); and a menorah holding the candles for that night of Hanukkah (all eight outside Hanukkah), lit one by one on a natural 20 (the shamash first, then left to right), that go out in wisps of smoke on a natural 1 (Menorah). Tinsel and Lights, Midnight Clear and the Hero Die sets Tree Topper and Golden Hour also get small lights blinking inside the dice. Each has its own switch on the **Effects** tab of Dicey settings: **Screen effects**, **Effect sounds** (keeps the pictures, drops the sound), **Jingles** and **Blinking LEDs in dice** (off by default on Low dice quality; takes effect after a reload). A GM can set a default for these but cannot lock them. Thanksgiving and Hanukkah get their own too: leaves drifting down, gravy, cranberry and jelly splatting on the screen and dripping, foil-wrapped gold and silver gelt raining, a four-sided dreidel that spins on its point and falls to show gimel (spilling gelt) or nun, and snow. Many sets also have their own sounds (a wet splat for the gravy, a squelch for the gravy and cranberry, a soft thud for the doughnut and pie, a marimba "dreidel, dreidel, dreidel" on a natural 20, coins, chimes, a music box); those are rule sounds from Dicer and are not controlled by the **Effect sounds** switch. The sounds are synthesised for Dicey, so there is nothing to license.

The New Year sets play fireworks on a natural 20 (Confetti Cannon fills the screen with confetti). Midnight Toast and Bubbly pop the cork instead and shoot champagne across the screen, and spill it on a natural 1.

![Midnight Toast popping its cork on a natural 20](media/champagne.gif)

The Lunar New Year sets come from several of the peoples who celebrate it. Each has its own look and its own natural 20:

![The eight Lunar New Year d20s, then New Moon and Nian for the Hero Die](media/lunar.webp)

| Set | From | Look | Natural 20 |
|---|---|---|---|
| Red Envelope (featured) | Chinese New Year | old coins with a square hole, adrift in red glass | coins and red envelopes |
| Lantern Glow | the Lantern Festival | lit paper on bamboo hoops | lanterns rising |
| Dragon Dance | dragon and lion dances | jade scales with gold rims, a wave of gold running over them | a gold dragon chasing its pearl |
| Hoa Mai | Tết in southern Vietnam | yellow apricot blossom in leaf green | yellow petals |
| Hoa Đào | Tết in northern Vietnam | pink peach blossom in branch brown | pink petals |
| Saekdong | Seollal, Korea | the striped silk of children's hanbok sleeves | silk ribbons |
| White Month | Tsagaan Sar, Mongolia | milk white with a sky blue silk scarf | the scarf rippling past |
| Wind Horse | Losar, Tibet and the Himalayas | the five flag colours in their order, moving in the wind | lines of flags |

The flags carry colours only, with no prayers or script.

The Mardi Gras sets throw strings of beads and doubloons on a natural 20, and on a natural 1 a string snaps and its beads bounce away. The Valentine's sets drop rose petals (black ones for I Hate Valentine's) and break a glass heart. Candy Hearts has its own: sweets with kind words on a natural 20, and a few rude ones that get crushed to powder on a natural 1.

## Holiday Hero Die

With Dicer 2 and [Outrider's Hero Points](https://github.com/0utrider/outrider-hero-points) 1.5.1 or later (PF2e and SF2e), your Hero Point die can wear a set of its own while a holiday is in season:

- **Christmas:** Tree Topper (featured) and Nutcracker.
- **New Year:** Golden Hour (featured) and First Light.
- **Mardi Gras:** Jester, harlequin diamonds in purple, green and gold foil.
- **Valentine's Day:** Rose Under Glass, a red rose inside dark glass.
- **Lunar New Year:** New Moon (featured), silver crescents in a midnight sky, and Nian, the beast of Chinese legend that firecrackers drive away.

The die twinkles, and when it lands a great star (with fireworks at New Year; a crescent moon or strings of firecrackers at Lunar New Year; a jester's mask at Mardi Gras; an opening rose at Valentine's) bursts over the screen. Its sound takes the place of Hero Points' reroll fanfare (Hero Points 1.5.2 or later; on 1.5.1 both play). It is separate from your holiday dice and from the Hero Die theme your GM picked, which stays on whenever no Hero Die set is in season. On the **Hero Points** tab of Dicey settings, turn it off or pick **Featured**, **Random each reroll**, or **Manual** (any holiday set, all year). The GM's **Holiday Hero Die** switch in Hero Points must be on.

## Pet hats

In the Christmas season, Dicer's dice pets wear a Santa hat, fitted to each pet. This needs Dicer 2. Skip Christmas in **Holidays to use** to leave the hat off, or turn off Dicer's **Pet accessories**.

## Settings

The settings are in the Outpost Panel, which comes with [Outrider's Outpost](https://github.com/0utrider/outpost). Install it with this manifest URL and turn it on in your world:

```
https://github.com/0utrider/outpost/releases/latest/download/module.json
```

Then open **Game Settings → Configure Settings → Things Got Dicey → Open Settings Panel**, or use the **Dicey Settings** macro. Everything set in an earlier version is kept.

Without Outpost, Dicey keeps working with the settings it has, but only the few in a player's welcome popup can be changed. A GM gets a reminder when the world loads. A later version of Dicey will require Outpost.

Each player sets their own. A GM can set any of them for everyone: **Player's choice**, **My value as default** (players get the GM's value until they change it) or **Locked to my value**.

## Macros

Dicey adds three macros, in a **Macros** compendium and copied into your world's Macros tab, in a **Things Got Dicey** subfolder of the **Outrider's Mods** folder (the shared folder for Outrider's Outpost modules). The first GM to load a new version copies them in, and every player can see them (Observer). Drag one to the hotbar.

- **Dicey Settings** opens the settings (needs Outrider's Outpost).
- **Dice Themes** opens Dicer's Dice Themes window (needs Dicer).
- **Dicey Effects Test** (GMs, needs Dicer) opens a window for trying the holiday effects. A full roll rolls a d20 fixed to a natural 20, a natural 1 or anything between, with one of the holiday's sets, so the dice, their sounds, the screen effects and the jingles all play as in a game; your own dice set comes back after the roll. The rolls go to chat for you only unless you tick **Everyone sees the rolls**. The window sits under the dice, so the rolls land on top of it. Test rolls are tagged **Dicey Effects Test** in purple in chat, so they cannot pass for real rolls.

They are script macros, so Foundry's *Use Script Macros* permission decides who can run them (Trusted Player and above by default). The d20 icon is a [Font Awesome Free](https://fontawesome.com/license/free) icon by Fonticons, Inc. (CC BY 4.0), with the fill colour changed.

## Notes

- Dicer caches how each theme looks. After updating this module, reload Foundry (F5).
- Before disabling this module, set any damage types that use a Things Got Dicey theme back to Default in the damage map.

## Fonts

Dicey bundles these fonts for dice numbers, each with its license in `assets/fonts`:

- [Lexend](https://github.com/googlefonts/lexend) (SIL OFL 1.1)
- [Zilla Slab](https://github.com/mozilla/zilla-slab) (SIL OFL 1.1)
- [Patrick Hand](https://fonts.google.com/specimen/Patrick+Hand) (SIL OFL 1.1)
- [Mountains of Christmas](https://fonts.google.com/specimen/Mountains+of+Christmas) (Apache 2.0)
- [Press Start 2P](https://github.com/googlefonts/Press-Start-2P) (SIL OFL 1.1)
- [Cinzel](https://fonts.google.com/specimen/Cinzel), Bold (SIL OFL 1.1)
- [Pirata One](https://fonts.google.com/specimen/Pirata+One) (SIL OFL 1.1)
- [Chakra Petch](https://fonts.google.com/specimen/Chakra+Petch), Bold (SIL OFL 1.1)
- [Grenze Gotisch](https://fonts.google.com/specimen/Grenze+Gotisch), SemiBold (SIL OFL 1.1)
- [Berkshire Swash](https://fonts.google.com/specimen/Berkshire+Swash) (SIL OFL 1.1)
- [Elsie Swash Caps](https://fonts.google.com/specimen/Elsie+Swash+Caps), Black (SIL OFL 1.1)
- [Creepster](https://fonts.google.com/specimen/Creepster) (SIL OFL 1.1)
- [Metal Mania](https://fonts.google.com/specimen/Metal+Mania) (SIL OFL 1.1)
- [Nosifer](https://fonts.google.com/specimen/Nosifer) (SIL OFL 1.1)
- [DynaPuff](https://fonts.google.com/specimen/DynaPuff), SemiBold (SIL OFL 1.1)
- [Alfa Slab One](https://fonts.google.com/specimen/Alfa+Slab+One) (SIL OFL 1.1)
- [Black Ops One](https://fonts.google.com/specimen/Black+Ops+One) (SIL OFL 1.1)

## Credits

The d20 icon of the Dice Themes macro: [Font Awesome Free](https://fontawesome.com) by Fonticons, Inc., [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); the fill colour was changed. Fonts are credited above.

## License

GPL-3.0-or-later.
