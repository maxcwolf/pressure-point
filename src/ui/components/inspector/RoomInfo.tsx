// The inspector for a room.

import {
  DISCIPLINE_ORDER,
  DISCIPLINES,
  EXTINGUISHER_REACH,
  ITEMS,
  machineRoom,
  MODALITIES,
  MODALITY_ORDER,
  NOISE_NOTICE,
  NOISE_PEACEFUL,
  opensAt,
  ROOMS,
  SPRINKLER_COST,
  SPRINKLER_STAR,
} from '../../../core/data';
import { money } from '../../../core/format';
import { copyCost } from '../../../core/room-layout';
import { roomLabels } from '../../../core/sim/assignments';
import { canCatchFire, NO_EXTINGUISHER_FOUND } from '../../../core/sim/fire-cover';
import { signatureMachine } from '../../../core/sim/machines';
import type { Sim } from '../../../core/sim/sim';
import { treatsHere } from '../../../core/sim/treatments';
import { tempFeel } from '../../../core/sim/warmth';
import { unlockedUpTo } from '../../../core/state/game';
import type { Item, Room } from '../../../core/state/types';
import { css } from '../../../styled-system/css';
import { dangerButton } from '../../../styled-system/recipes';
import { useGame, useHud } from '../../hooks/use-hud';
import { blessingNote } from '../../lib/ceremonies';
import { cx } from '../../lib/cx';
import { deliveryNote } from '../../lib/delivery';
import { gapNote, machinePullNote, pullNote } from '../../lib/demand';
import { noExtinguisher } from '../../lib/fire';
import { FLOODED_LABEL } from '../../lib/mishaps';
import { burstingNote, statusClass } from '../../lib/status';
import { problemNote, stillWrong } from '../../lib/visits';
import { saveAsTemplate } from '../../templates';
import { Bar } from '../common/Bar';
import { Button } from '../common/Button';
import { IconText, Line } from '../common/Icon';
import { Stars } from '../common/Stars';
import { DecorPicker } from './DecorPicker';
import { StationInfo } from './StationInfo';
import { Timetable } from './Timetable';

/**
 * The bad vibes over a room, on a dusky tint, the words under the bar close to it (under `.insp`, to outdo the
 * inspector's spacing of paragraphs).
 */
const vibes = css({
  my: '8',
  mx: '0',
  py: '6',
  px: '8',
  borderRadius: '8',
  bg: 'special.wash',
  '.insp &': { '& p': { m: '0', mt: '4' } },
});

/**
 * A button for what can be done to the room: its priority, moving and resizing it, its door and windows, copying it and
 * keeping it as a template, and fitting sprinklers. Priority and fitted sprinklers are gold.
 */
const roomButton = css({
  border: 'outline',
  borderRadius: '12',
  py: '4',
  px: '10',
  fontWeight: 'bold',
  fontSize: '13',
  bg: 'control',
  boxShadow: 'low',
  mt: '6',
  _on: { bg: 'toggle.on' },
});

/**
 * Which modalities a treatment room can deliver right now, and what is missing for the rest. Each is judged at the
 * stations that take guests for it, the best of them counting, so a machine shows only for its own.
 */
function CanDeliver({ stations }: { stations: Item[] }) {
  const { sim } = useGame();
  const rows = MODALITY_ORDER.filter((m) => sim.unlocked(m)).flatMap((m) => {
    const def = MODALITIES[m];
    const checks = stations
      .filter((st) => treatsHere(st, def))
      .map((st) => {
        const staff = sim.staff(st.staffId);
        const problem = sim.deliveryProblem(st, staff, def);
        return { def, problem, why: deliveryNote(problem, def, staff?.name) };
      });
    // staffed and able, then able once staffed, then whatever is missing at the first of them
    const best = checks.find((c) => !c.why) ?? checks.find((c) => !c.problem) ?? checks[0];
    return best ? [best] : [];
  });
  return (
    <>
      <h4>Can deliver</h4>
      {rows.map(({ def, problem, why }) => (
        <em key={def.id} class={problem ? 'warn' : 'ok'}>
          {`${problem ? '✗' : '✔'} `}
          <IconText id={def.icon}>{def.name}</IconText>
          {why && (
            <>
              {' '}
              <small>({why})</small>
            </>
          )}
        </em>
      ))}
    </>
  );
}

/** The bad vibes hanging over a room, if any, and whether anyone is coming to clear them. */
function BadVibes({ room }: { room: Room }) {
  const { sim } = useGame();
  if (room.vibes <= 0) return null;
  const who = sim.staff(room.claimedBy);
  const able = sim.s.staff.some(
    (st) => st.role === 'practitioner' || st.role === 'shaman' || st.general.includes('smudging'),
  );
  return (
    <div class={vibes}>
      <b>
        <IconText id="feeling-bad-vibes">Bad vibes</IconText>
      </b>
      <Bar value={room.vibes} class="thin bad" />
      <p class="sub">
        {`A failed treatment left these behind. Treatments here work less often, and staff here are unsettled, until they fade or are cleared. ${
          who
            ? who.role === 'shaman'
              ? `${who.name} is clearing them, and will bless the room.`
              : `${who.name} is clearing them with a bundle of sage.`
            : able
              ? 'Someone who can clear them will be along when they are free.'
              : 'A Reiki Practitioner or a Shaman can clear them, or a Caretaker who has taken the Smudging course.'
        }`}
      </p>
    </div>
  );
}

/** How strongly a finished treatment room draws guests to its discipline, or a machine room to its machine. */
function Draw({ room }: { room: Room }) {
  const { sim } = useGame();
  const d = DISCIPLINE_ORDER.find((x) => DISCIPLINES[x].room === room.type);
  const machine = ROOMS[room.type].required.find((t) => machineRoom(t) === room.type && signatureMachine(t));
  if ((!d && !machine) || !room.done) return null;
  const pull = sim.roomPull(room);
  return (
    <p class="sub">
      <Line line={machine ? machinePullNote(pull, machine) : pullNote(pull, d ?? 'massage')} />
    </p>
  );
}

/** The blessing a Shaman has left on a room, while it lasts. */
function Blessing({ room }: { room: Room }) {
  const { sim } = useGame();
  const note = blessingNote(room.blessedUntil, sim.s.day);
  return note ? (
    <p class="sub">
      <IconText id="ui-karma">{note}</IconText>
    </p>
  ) : null;
}

/** A restroom a storm has flooded, until it is mopped out. */
function Flooded({ room }: { room: Room }) {
  const { sim } = useGame();
  return sim.world.flooded(room) ? (
    <p class={statusClass('flooded', 'flooded')}>
      <IconText id="mishap-storm">{FLOODED_LABEL}</IconText>
    </p>
  ) : null;
}

/**
 * A Restroom too small for the crowd, or with nothing in it working: guests in a line holding on, bursting, long enough
 * to warn of, while accidents can happen, and what this Restroom needs.
 */
function Bursting({ room }: { room: Room }) {
  const { sim } = useGame();
  const holding = room.type === 'restroom' ? sim.holdingOn().length : 0;
  return holding ? (
    <p class={statusClass('bursting', 'bursting')}>
      <IconText id="bubble-restroom">{burstingNote(sim, room, holding)}</IconText>
    </p>
  ) : null;
}

/** What the last inspection found wrong in a room, while it still is, and what to do about it before the next. */
function Inspection({ room }: { room: Room }) {
  const { sim } = useGame();
  const wrong = stillWrong(sim.s.visitReport, room.id, sim.inspectionProblems(room));
  return (
    <>
      {wrong.map((p) => {
        const { what, fix } = problemNote(p);
        return (
          <p key={p} class={cx('status', 'warn', 'inspection')}>
            <IconText id="bubble-inspecting">{`Failed inspection: ${what}. ${fix}`}</IconText>
          </p>
        );
      })}
    </>
  );
}

/**
 * What a finished room with neither sprinklers nor a Fire Extinguisher near its door risks in this game: the inspector's
 * fine, a fire spreading from a machine that can catch fire, both, or nothing ('').
 */
function fireWarning(sim: Sim, room: Room): string {
  if (!room.done || sim.extinguisherNear(room)) return '';
  const risky = sim.s.items.some((it) => canCatchFire(it.type) && sim.world.roomOfItem(it)?.id === room.id);
  return noExtinguisher(sim.s, risky);
}

/**
 * A finished room with no Fire Extinguisher near its door, nor sprinklers, found before the inspector finds it, unless
 * the last inspection's line already says so.
 */
function FireCover({ room }: { room: Room }) {
  const { sim } = useGame();
  const warning = fireWarning(sim, room);
  if (!warning) return null;
  if (stillWrong(sim.s.visitReport, room.id, sim.inspectionProblems(room)).includes(NO_EXTINGUISHER_FOUND)) return null;
  return (
    <p class={cx('status', 'warn', 'fire-cover')}>
      <IconText id="item-fire-extinguisher">{warning}</IconText>
    </p>
  );
}

/** A button to take a Fire Extinguisher in hand, beside the one for sprinklers, for a room that wants one. */
function PlaceExtinguisher({ room }: { room: Room }) {
  const hud = useHud();
  const { sim, tools } = useGame();
  if (!fireWarning(sim, room)) return null;
  return (
    <Button
      class={roomButton}
      title={`One within ${EXTINGUISHER_REACH} tiles of the door covers the room. The floor shows which rooms each would cover.`}
      onPress={() => {
        hud.menu = null;
        tools.startItem('fire_extinguisher');
      }}
    >
      <IconText id="item-fire-extinguisher">{`Place a Fire Extinguisher (${money(ITEMS.fire_extinguisher.cost)})`}</IconText>
    </Button>
  );
}

/** How warm and how calm it is in the middle of a room. */
function Comfort({ room }: { room: Room }) {
  const { sim } = useGame();
  const x = Math.floor(room.x + room.w / 2);
  const y = Math.floor(room.y + room.h / 2);
  const temp = sim.warmthAt(x, y);
  const noise = sim.noiseAt(x, y);
  return (
    <p class="sub comfort">
      <IconText id="overlay-temperature">{`${Math.round(temp)}°F, ${tempFeel(temp).toLowerCase()}`}</IconText>
      {' · '}
      <IconText id="overlay-calm">
        {noise >= NOISE_NOTICE ? 'Noisy' : noise <= NOISE_PEACEFUL ? 'Peaceful' : 'Fairly quiet'}
      </IconText>
    </p>
  );
}

/**
 * The button that fits a room with sprinklers, from the star that unlocks them: locked with the star while they are
 * not, and with the price while it cannot be paid, and saying so once they are fitted.
 */
function Sprinklers({ room }: { room: Room }) {
  const { sim } = useGame();
  const why = sim.sprinklerBlocker(room);
  const label = room.sprinklers
    ? 'Sprinklers fitted'
    : unlockedUpTo(sim.s) < SPRINKLER_STAR
      ? `Sprinklers unlock at star ${opensAt(SPRINKLER_STAR)}`
      : `Fit sprinklers (${money(SPRINKLER_COST)})`;
  return (
    <Button
      class={cx(roomButton, room.sprinklers && 'on')}
      title={
        room.sprinklers
          ? 'A fire here goes out on its own, and soaks the room. The health inspector counts them as an extinguisher.'
          : (why ??
            'A fire here goes out on its own before it can spread, though it soaks the room until a Caretaker mops it out. The health inspector counts them as an extinguisher.')
      }
      // once fitted it only shows they are, lit like a setting that is on, and pressing it does nothing
      locked={!room.sprinklers && !!why}
      quiet={!!room.sprinklers}
      onPress={() => {
        if (!room.sprinklers) sim.fitSprinklers(room.id);
      }}
    >
      <IconText id="ui-sprinklers">{label}</IconText>
    </Button>
  );
}

/**
 * A room's details: first who staffs it and anything wrong, then its line and how busy it is, then what it can do, its
 * prestige and comfort, and its buttons.
 */
export function RoomInfo({ room }: { room: Room }) {
  const hud = useHud();
  const { sim, tools } = useGame();
  const def = ROOMS[room.type];
  const stations = sim.s.items.filter((i) => ITEMS[i.type].station && sim.world.zoneAt(i.x, i.y) === room.id);
  const table = def.discipline ? stations[0] : undefined;
  const assigned = sim.s.staff.filter((st) => st.rooms.includes(room.id));
  return (
    <>
      <h3>
        <IconText id={def.icon}>{roomLabels(sim.s.rooms).get(room.id) ?? def.name}</IconText>
      </h3>
      <Flooded room={room} /> <Bursting room={room} /> <Inspection room={room} /> <FireCover room={room} />{' '}
      {/* a studio's spots are summed up in its timetable rather than listed one by one */}
      {room.type !== 'qigong' && stations.map((i) => <StationInfo key={i.id} item={i} />)}
      {room.done && room.type === 'qigong' && <Timetable room={room} />} <BadVibes room={room} />{' '}
      {assigned.length > 0 && (
        <p class="sub assigned">{`Assigned here: ${assigned.map((st) => st.name).join(', ')}`}</p>
      )}{' '}
      {table && <CanDeliver stations={stations} />}{' '}
      {sim.specialtyGaps(room).map((g) => (
        <p key={g.modality} class="status warn">
          {gapNote(g)}
        </p>
      ))}{' '}
      <Draw room={room} /> <Blessing room={room} />
      <p class="sub">{def.desc}</p>{' '}
      <p title="Bigger rooms with more decor and daylight are more prestigious, which lifts staff morale and results.">
        {'Prestige '}
        <Stars count={sim.prestige(room)} />
        <span class="sub">
          {` · ${room.w}×${room.h} tiles · ${room.windows.length} window${room.windows.length === 1 ? '' : 's'}${room.sprinklers ? ' · Sprinklers' : ''}`}
        </span>
      </p>{' '}
      <Comfort room={room} /> {/* priority on a row of its own, then what can be done to the room */}
      <div>
        <Button
          class={cx(roomButton, room.priority && 'on')}
          title="Staff fill a priority room's stations first, and Caretakers see to it before anywhere else."
          onPress={() => {
            sim.setRoomPriority(room.id, !room.priority);
          }}
        >
          <IconText id="ui-reputation">{room.priority ? 'Priority: on' : 'Priority: off'}</IconText>
        </Button>
      </div>
      <Button
        class={roomButton}
        title="Pick the room up, furniture and all, and put it down somewhere else. R turns it. Free."
        onPress={() => {
          tools.startMoveRoom(room.id);
        }}
      >
        <IconText id="ui-move">Move</IconText>
      </Button>{' '}
      <Button
        class={roomButton}
        onPress={() => {
          tools.startResize(room.id);
        }}
      >
        <IconText id="ui-resize">Resize</IconText>
      </Button>{' '}
      <Button
        class={roomButton}
        onPress={() => {
          tools.startMoveDoor(room.id);
        }}
      >
        <IconText id="ui-door">Move door</IconText>
      </Button>{' '}
      <Button
        class={roomButton}
        onPress={() => {
          tools.startWindows(room.id);
        }}
      >
        <IconText id="ui-window">Windows</IconText>
      </Button>{' '}
      <PlaceExtinguisher room={room} /> <Sprinklers room={room} />{' '}
      <Button
        class={roomButton}
        title="Build copies of this room, furniture, windows and all, wherever you click. R turns them."
        locked={sim.s.money < copyCost(sim.roomLayout(room))}
        onPress={() => {
          tools.startMoveRoom(room.id, true);
        }}
      >
        <IconText id="ui-copy">{`Copy (${money(copyCost(sim.roomLayout(room)))})`}</IconText>
      </Button>{' '}
      <Button
        class={roomButton}
        title="Keep this room, furniture, windows and all, to build again from the Rooms menu, in this game or any other."
        onPress={() => {
          saveAsTemplate(hud, sim.roomLayout(room));
        }}
      >
        <IconText id="ui-template">Save as template</IconText>
      </Button>{' '}
      {room.done && <DecorPicker room={room} />}
      <Button
        class={dangerButton()}
        quiet
        onPress={() => {
          sim.removeRoom(room.id, 0.5);
          tools.select(null);
        }}
      >
        {`Demolish (recover ${money(sim.roomRefund(room, 0.5))})`}
      </Button>
    </>
  );
}
