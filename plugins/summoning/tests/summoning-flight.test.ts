import assert from "node:assert/strict";
import { addContentHooks, raisedDeck } from "../content/Hooks";
import { allFlights, drop, flightOf, forgetMounts, isFlying, isMount, isRiding, setMounts, spring } from "../game/plugins/summoning/Flight";
import { changeShot } from "../game/plugins/summoning/shots";

// Two dragons that fire the same projectile, one of them with three heads, and an eagle that drops it.
const FLAME = 393, DRAGON = 100, KING = 200, EAGLE = 300, CONFIG = 60000;
const mouth = (aside: number) => ({ aside, up: 60, ahead: 250 });
const mounts = [
    { stands: DRAGON, flies: DRAGON + 1, lands: DRAGON + 2, mouths: [mouth(0)] },
    { stands: KING, flies: KING + 1, lands: KING + 2, mouths: [mouth(-80), mouth(0), mouth(80)] },
    { stands: EAGLE, flies: EAGLE + 1, lands: EAGLE + 2, claws: [FLAME] },
];
setMounts({ type: "mounts", config: CONFIG, mounts, poses: { 5: { up: 222, ahead: 70 } }, climbs: {}, tumble: 9 });
assert.deepEqual([isMount(CONFIG), isMount(CONFIG + 1), isFlying(KING + 1), isFlying(KING), isRiding(5), isRiding(6)], [true, false, true, false, true, false]);

// All of them stand on the same tile, so only their number says whose shot it is.
{
    const types = [DRAGON, KING, EAGLE + 1, 7], still = { getX: () => 64, getY: () => 64, getMapId: () => 0, getRotation: () => 0, getLevel: () => 0, getWorldViewId: () => -1 };
    const alive = new Map(types.map((_type, id) => [id, id]));
    const host: any = {
        osrsClient: { npcEcs: { ...still, getNpcTypeId: (npc: number) => types[npc], getEcsIdForServer: (id: number) => alive.get(id) } }, sampleHeightAtExactPlane: () => 0,
        // The models aren't there yet: the shot leaves from about where a mouth is.
        actors: undefined,
    };
    const shot = (serverId: number | undefined, height = 80) => changeShot({ renderer: host }, { projectileId: FLAME, slope: 16, startPos: 3, sourceHeight: height, source: { tileX: 0, tileY: 0, actor: serverId === undefined ? undefined : { kind: "npc", serverId } } });
    for (const npc of [0, 1]) assert.equal(shot(npc).start().straight, true);
    assert.equal(shot(2).slope, 0, "the same projectile falls when the eagle has it");
    const plain = shot(3);
    assert.equal(plain.start, undefined, "somebody else with the same projectile");
    assert.equal(shot(undefined).start, undefined, "nobody is guessed from the tile");
    const late = shot(0);
    alive.delete(0);
    assert.equal(late.start(), undefined, "it is gone before its shot leaves");
}

// It rises and sinks without bouncing, and what falls stops at the ground.
{
    let [at, speed] = [0, 0];
    for (let i = 0; i < 300; i++) { [at, speed] = spring(at, speed, 4, 1 / 60); assert.ok(at <= 4.0001); }
    assert.ok(Math.abs(at - 4) < 0.01);
    assert.deepEqual(drop(0.01, -3, 0, 1 / 60), [0, 0]);
}

// Another world has none of this, also when the hooks are still there.
{
    const release = addContentHooks({ decks: { owns: isMount, update: () => {}, at: flightOf, all: allFlights } });
    forgetMounts();
    assert.deepEqual([isMount(CONFIG), isFlying(KING + 1), isRiding(5), raisedDeck(1), [...allFlights()].length], [false, false, false, undefined, 0]);
    assert.equal(isMount(-1), false);
    release();
}

console.log("summoning flight: ok");
