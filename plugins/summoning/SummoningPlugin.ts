import { GameState } from "@runelite/api/GameState";
import type { GameStateChanged, PluginMessage } from "@runelite/api/events";
import { Plugin, type PluginDescriptor } from "@runelite/client/plugins/Plugin";
import { CLIENT_TOKEN, inject } from "@runelite/client/plugins/PluginInjector";
import { buttons } from "../../../content/Buttons";
import { hints } from "../../../content/Hints";
import { addContentHooks } from "../../../content/Hooks";
import type { OsrsClient } from "../../OsrsClient";
import { CommandView } from "./CommandView";
import { allFlights, flightOf, forgetMounts, isClimb, isFlying, isMount, isRiding, isTumble, rider, setMounts, updateFlights } from "./Flight";
import { followFlight, resetFlightCamera } from "./flightCamera";
import { MenuTargetType, setClient, tell, type CameraInputContext, type MenuTransformContext, type SimpleMenuEntry, type WidgetActionEvent } from "./game";
import { CHANNEL, VERSION, type FromWorld } from "./messages";
import { changeShot } from "./shots";

/** The white arrow around what flies is drawn half of this many tiles from the rider, clear of the wings and the head. */
const ARROW = 13;
/** How a player dies: that is also with their legs, on the way down. */
const DIES = 836;

/**
 * How the mounts and the Orb of command of a world with the Summoning plugins are shown and steered. It does nothing before the world says what it has
 * (messages.ts), and the world only lets somebody fly or look into the orb after this said that it is ready.
 */
export class SummoningPlugin extends Plugin {
    static descriptor: PluginDescriptor = {
        name: "Summoning",
        description: "Rides on flying familiars and the view of the Orb of command, on worlds with Summoning.",
        tags: ["summoning", "familiar", "mount", "dragon", "flying", "companies", "orb"],
        configKey: "summoningplugin",
    };

    private readonly client = inject<OsrsClient>(CLIENT_TOKEN);
    private readonly view = new CommandView();
    private release: (() => void)[] = [];

    readonly widgetOverlay = this.view.widgetOverlay;

    async startUp(): Promise<void> {
        setClient(this.client);
        this.release = [
            addContentHooks({
                decks: { owns: isMount, update: updateFlights, at: flightOf, all: allFlights, arrow: ARROW, clicksPastObjects: true },
                transform: (host, { kind, index }) => (kind === "player" ? rider(host, index) : undefined),
                seated: { is: isRiding, whole: (action) => isClimb(action) || isTumble(action) || action === DIES },
                shot: changeShot,
                camera: (host, player, deck) => this.view.camera(host) ?? followFlight(host, player, deck),
                view: this.view.view,
            }),
            buttons.add(this.view.button),
            hints.add(this.view.hint),
        ];
        if (this.client.isLoggedIn()) this.ready();
    }

    async shutDown(): Promise<void> {
        tell({ type: "gone" });
        this.forget();
        for (const release of this.release.splice(0)) release();
        setClient(undefined);
    }

    private ready(): void { tell({ type: "ready", version: VERSION }); }

    /** Nothing of this world or this player is left. */
    private forget(): void {
        this.view.reset();
        forgetMounts();
        resetFlightCamera();
    }

    onGameStateChanged(event: GameStateChanged): void {
        const state = event.getGameState();
        if (state === GameState.LOGGED_IN) this.ready();
        else if (state === GameState.LOGIN_SCREEN || state === GameState.HOPPING) this.forget();
    }

    onPluginMessage({ channel, data }: PluginMessage): void {
        if (channel !== CHANNEL) return;
        const message = data as unknown as FromWorld;
        if (message.type === "mounts") setMounts(message);
        else if (message.type === "commands") this.view.setCommands(message);
        else if (message.type === "state") this.view.setState(message);
    }

    handleWidgetAction(event: WidgetActionEvent): boolean { return this.view.handleWidgetAction(event); }
    handleCameraKeys(context: CameraInputContext): boolean { return this.view.handleCameraKeys(context); }

    /** You sit on what you fly, so it is under the mouse all the time: the left click flies on. */
    transformMenuEntries(entries: SimpleMenuEntry[], context: MenuTransformContext): SimpleMenuEntry[] {
        const under = entries.map((entry) => (entry.targetType === MenuTargetType.NPC && isFlying(Number(entry.targetId ?? -1)) ? { ...entry, deprioritized: true } : entry));
        return this.view.transformMenuEntries(under, context);
    }
}
