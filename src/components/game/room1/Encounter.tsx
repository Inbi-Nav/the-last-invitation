import { useEffect, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { sound, type SampleHandle } from "../../../audio/SoundEngine";
import {
  ATTACK_DURATION,
  PUNCH_COOLDOWN,
  PUNCH_IMPACT,
  RELEASE_AT,
  RETREAT_EVERY,
  REVEAL_DELAY,
  difficultyAt,
  punchLands,
} from "../../../game/room1/combat";
import {
  ATTACK_LINES,
  GOTYOU_LINES,
  HURT_LINES,
  type LineId,
} from "../../../game/room1/lines";
import { room1, type Room1Status } from "../../../game/room1/store";
import { PRIORITY, hush, pick, say } from "../../../game/room1/voice";
import Balloons, { type BalloonsHandle } from "./Balloons";
import Clown, { type ClownHandle } from "./Clown";
import Fists, { type FistsHandle } from "./Fists";
import { loadClown, type ClownAsset } from "./loadClown";

export default function Encounter({
  active,
  locked,
  warm,
  status,
  clownAt,
}: {
  active: boolean;
  locked: boolean;
  warm: boolean;
  status: Room1Status;
  clownAt: { current: THREE.Vector3 | null };
}) {
  const camera = useThree((s) => s.camera);
  const [asset, setAsset] = useState<ClownAsset | null>(null);
  const clown = useRef<ClownHandle>(null);
  const balloons = useRef<BalloonsHandle>(null);
  const fists = useRef<FistsHandle>(null);
  const waited = useRef(0);
  const clock = useRef(0);
  const timeline = useRef({
    line: Infinity,
    engage: Infinity,
    attack: Infinity,
    start: 0,
  });
  const releases = useRef<number[]>([]);
  const lastTaunt = useRef(0);
  const nextPunch = useRef(0);
  const impact = useRef(Infinity);
  const punchClock = useRef(0);
  const from = useRef(new THREE.Vector3());
  const deathSound = useRef<SampleHandle | null>(null);
  const facing = useRef(new THREE.Vector3());

  const gameover = status === "gameover";
  const dead = status === "victory";
  const revealed = status !== "loading" && status !== "waiting";
  const over = gameover || dead;
  const running = active && locked && !over;
  const frozen = !active || (!locked && status === "fighting");

  useEffect(() => {
    let mounted = true;
    sound.setRoomCalm(false);
    loadClown().then((loaded) => {
      if (!mounted) return;
      setAsset(loaded);
      room1.ready();
    });
    return () => {
      mounted = false;
      clownAt.current = null;
      deathSound.current?.stop();
      hush();
    };
  }, []);

  const speak = (
    id: LineId | "laugh1" | "laugh2",
    level: number = PRIORITY.taunt,
  ) => {
    const seconds = say(id, level);
    if (seconds) clown.current?.talk(seconds);
    return seconds;
  };

  const taunt = (list: Array<LineId | "laugh2">, gap = 6) => {
    if (clock.current - lastTaunt.current < gap) return;
    if (speak(pick(list))) lastTaunt.current = clock.current;
  };

  useEffect(() => {
    if (!over) return;
    releases.current = [];
    impact.current = Infinity;
    balloons.current?.clear();
    room1.reach(false);
    hush();
    if (gameover) {
      sound.gameOver();
      speak("gameover", PRIORITY.final);
    } else {
      clownAt.current = null;
      sound.setRoomCalm(true);
      deathSound.current = sound.play("death", { gain: 1 });
      sound.duck(4);
    }
  }, [gameover, dead]);

  useEffect(() => {
    if (!active || !locked || gameover) return;
    const punch = () => {
      if (punchClock.current < nextPunch.current) return;
      nextPunch.current = punchClock.current + PUNCH_COOLDOWN;
      impact.current = punchClock.current + PUNCH_IMPACT;
      fists.current?.punch();
      sound.play("whoosh", { gain: 0.7 });
    };
    const onDown = (e: MouseEvent) => {
      if (!document.pointerLockElement) return;
      if (e.button === 0) {
        sound.dart();
        balloons.current?.shoot();
      } else if (e.button === 2) {
        punch();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "KeyQ" && !e.repeat) punch();
    };
    const noMenu = (e: Event) => e.preventDefault();
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    window.addEventListener("contextmenu", noMenu);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("contextmenu", noMenu);
    };
  }, [active, locked, gameover]);

  const land = () => {
    const c = clown.current;
    if (!c || dead) return;
    const at = c.position();
    camera.getWorldDirection(facing.current);
    const connects = punchLands(
      camera.position.x,
      camera.position.z,
      facing.current.x,
      facing.current.z,
      at.x,
      at.z,
    );
    if (!connects || !room1.punchClown()) return;
    sound.play(Math.random() < 0.5 ? "punch1" : "punch2", { gain: 1 });
    const { status: now, clownHits } = room1.get();
    if (now === "victory") return;
    c.react(true);
    sound.play("clown_pain", { gain: 0.6, rate: 0.9 + Math.random() * 0.2 });
    if (clownHits % RETREAT_EVERY === 0) {
      c.retreat();
      taunt(HURT_LINES, 3);
    }
  };

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!asset) return;

    if (active && status === "waiting") {
      waited.current += dt;
      if (waited.current >= REVEAL_DELAY && room1.get().status === "waiting") {
        room1.reveal();
        const laugh = say("laugh1", PRIORITY.story) || 3;
        clown.current?.talk(laugh);
        timeline.current.line = laugh;
      }
    }

    if (active && !gameover) {
      punchClock.current += dt;
      if (punchClock.current >= impact.current) {
        impact.current = Infinity;
        land();
      }
    }

    const c = clown.current;
    if (c && revealed && !over) {
      clownAt.current = c.position();
      camera.getWorldDirection(facing.current);
      room1.reach(
        status === "fighting" &&
          punchLands(
            camera.position.x,
            camera.position.z,
            facing.current.x,
            facing.current.z,
            c.position().x,
            c.position().z,
          ),
      );
    }

    if (active && status === "intro") {
      clock.current += dt;
      const t = timeline.current;
      if (clock.current >= t.line) {
        t.line = Infinity;
        t.engage = clock.current + (speak("intro", PRIORITY.story) || 5) + 0.3;
      }
      if (clock.current >= t.engage && locked) {
        t.engage = Infinity;
        t.start = clock.current;
        t.attack = clock.current + 0.4;
        lastTaunt.current = clock.current;
        room1.engage();
      }
    }

    if (!running || room1.get().status !== "fighting") return;
    clock.current += dt;
    const now = clock.current;
    const level = difficultyAt(now - timeline.current.start);

    if (now >= timeline.current.attack) {
      timeline.current.attack = now + level.interval;
      clown.current?.attack();
      sound.balloonInflate();
      if (Math.random() < 0.4) taunt(ATTACK_LINES);
      releases.current.push(now + RELEASE_AT);
      if (Math.random() < level.doubleChance) {
        releases.current.push(
          now + Math.min(RELEASE_AT + 0.35, ATTACK_DURATION),
        );
      }
    }

    while (releases.current.length && now >= releases.current[0]) {
      releases.current.shift();
      if (!clown.current) break;
      const hand = clown.current.handPosition(from.current);
      const near = hand.distanceTo(camera.position) < 2.4;
      balloons.current?.spawn(hand, level.speed * (near ? 0.65 : 1));
      sound.balloonThrow();
    }
  });

  return (
    <>
      {asset && (
        <Clown
          ref={clown}
          asset={asset}
          revealed={revealed}
          warm={warm}
          paused={frozen}
          laughing={gameover}
          dead={dead}
        />
      )}
      <Fists ref={fists} />
      <Balloons
        ref={balloons}
        paused={frozen}
        onPop={() => {
          sound.balloonPop();
          room1.pop();
          if (!over && Math.random() < 0.2) clown.current?.react(false);
        }}
        onReach={() => {
          sound.balloonPop();
          if (room1.hit(clock.current)) {
            sound.playerHurt();
            if (room1.get().status === "fighting" && Math.random() < 0.35)
              taunt([...GOTYOU_LINES, "laugh2"]);
          }
        }}
      />
    </>
  );
}
