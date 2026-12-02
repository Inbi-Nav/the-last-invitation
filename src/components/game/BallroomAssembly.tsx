import { useEffect, useRef, useState } from "react";
import type { MutableRefObject } from "react";
import type { StormState } from "../../utils/storm";
import { loadClown, type ClownAsset } from "./room1/loadClown";
import { loadGhost, type GhostAsset } from "./room3/loadGhost";
import CharacterModel from "../scene/CharacterModel";
import GhostFigures from "./GhostFigures";

const CLOWN_POS   = { x: -4.33, z: -4.5  } as const;
const GHOST_C_POS = { x: -2.5,  z:  0.83 } as const;
const OLIVER_POS  = { x:  0,    z:  3    } as const;
const SOPHIE_POS  = { x:  2.5,  z:  0.83 } as const;

interface Props {
  storm: MutableRefObject<StormState>;
}

export default function BallroomAssembly({ storm: _storm }: Props) {
  void _storm;

  const [clownAsset, setClownAsset] = useState<ClownAsset | null>(null);
  const [ghostAsset, setGhostAsset] = useState<GhostAsset | null>(null);

  const alwaysFlashing = useRef<StormState>({
    timer: 0,
    nextStorm: 999,
    flashing: true,
    strikeId: 0,
    intensity: 1,
  });

  useEffect(() => {
    let alive = true;
    void loadClown().then((a) => {
      if (alive) setClownAsset(a);
    });
    void loadGhost().then((a) => {
      if (alive) setGhostAsset(a);
    });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <>
      {clownAsset && (
        <group
          position={[CLOWN_POS.x, clownAsset.offsetY, CLOWN_POS.z]}
          rotation={[0, 0.49, 0]}
          scale={clownAsset.scale}
        >
          <primitive object={clownAsset.model} />
        </group>
      )}

      {ghostAsset?.geometry && (
        <group position={[GHOST_C_POS.x, 0, GHOST_C_POS.z]} rotation={[0, 0.2, 0]}>
          <mesh
            geometry={ghostAsset.geometry}
            material={ghostAsset.material}
            frustumCulled={false}
          />
        </group>
      )}

      <group position={[OLIVER_POS.x, 0, OLIVER_POS.z]}>
        <CharacterModel id="oliver" height={1.75} yaw={0} breathe />
      </group>

      <group position={[SOPHIE_POS.x, 0, SOPHIE_POS.z]}>
        <CharacterModel id="sophie" height={1.65} yaw={-0.2} breathe />
      </group>

      <GhostFigures storm={alwaysFlashing} />
    </>
  );
}
