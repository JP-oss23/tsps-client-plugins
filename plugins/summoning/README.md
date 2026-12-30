# Summoning

Shows and steers what the Summoning plugins of a TSPS world do that has to run in the client. It does nothing on a world without them.

- **Mounts**: how high a familiar flies over the land and the houses, how its rider sits on its back and climbs on and off, the camera that goes along, and shots that leave from the right head or from the claws.
- **Orb of command**: your companies from above, with mist over what nobody of you sees, the row of pictures above the chatbox, the minimap and the menu with orders.
- **Orders in the summoning tab**: Move, Attack, Gather, Bring and Special wait for a click in the world.

## For a world

Install `summoning-native` and either Mounts or Companies from the Community tab. Both extensions declare `requiredClientPlugins` in their manifests. Players receive this plugin automatically when joining the world. Companies also supplies the pouch IDs in level order for the item overlay.

The world lets nobody fly or look into the orb before this plugin says that it is ready. When it can't be downloaded, players get a message that says so, and the rest of Summoning works. When it stops during a flight, the world puts the player on the ground.

## How it works

`messages.ts` has everything that the world and this plugin say to each other, over the plugin message channel `summoning`. The world decides who flies, who is out and whether an order is allowed; this plugin only draws it and sends what the player asks for. No other service is used.

It implements the engine hooks directly on the RuneLite plugin. It requires a client with the new actor, camera, projectile and view hooks in `ClientPluginManager`.

## What to try

1. Join a world that requires it, with a clean browser profile. Summon a Spirit eagle and press **Fly** in its tab.
2. Fly over a house, shoot something, and press **Land**.
3. Summon two companies, buy the Orb of command from Pikkupstix and click **Command**. Press Esc to stop.
4. Turn the plugin off while you fly: you stand on the ground, and Fly says what is missing.

## Licence

The code is covered by the repository's [LICENSE](../../LICENSE).
