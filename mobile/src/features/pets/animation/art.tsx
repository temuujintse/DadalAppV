import {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import type { PetSpecies } from '@/types/api';
import type { PetAnimationState } from './pet-animation';

/**
 * Vector art for the fox pet (viewBox 0 0 200 200), drawn with a soft "3D clay" look
 * (UI_UX_RULES §0 C3, owner decision 2026-12-10): chibi proportions (head ≈55% of the height),
 * one key light from the top-left at 45°, volume from radial gradients, a faint rim light on the
 * bottom-right edge and a soft contact shadow. Matte: no hard gloss except the eye catchlights.
 *
 * The art is split into layers (tail, body, ears, head, eyes, mouth, accessories) so the renderer
 * can move each one on the UI thread. Every layer is its own <Svg>, so each one declares the few
 * gradients it uses with <PetDefs only={[…]} /> and reuses them across its shapes. Gradients use
 * objectBoundingBox units, so one gradient gives every shape its own shading.
 */
export interface Palette {
  /** base fur */
  fur: string;
  /** lit side of the fur (top-left) */
  furLight: string;
  /** shaded side of the fur (bottom-right) */
  furShade: string;
  /** paws */
  furDark: string;
  belly: string;
  bellyShade: string;
  earInner: string;
  nose: string;
  eye: string;
  blush: string;
  /** rim light colour on the bottom-right edge */
  rim: string;
}

export const PALETTES: Record<PetSpecies, Palette> = {
  FOX: {
    fur: '#FB8B3C',
    furLight: '#FFB878',
    furShade: '#D2601C',
    furDark: '#C9581A',
    belly: '#FFF6EC',
    bellyShade: '#F0D5BC',
    earInner: '#FFC7A0',
    nose: '#3B2A20',
    eye: '#2A211C',
    blush: '#FF7A7A',
    rim: '#FFE2C2',
  },
  SNOW_FOX: {
    fur: '#E4EAF2',
    furLight: '#FFFFFF',
    furShade: '#9DABBF',
    furDark: '#A3B0C2',
    belly: '#FFFFFF',
    bellyShade: '#D5DDE8',
    earInner: '#F9C9DD',
    nose: '#475569',
    eye: '#334155',
    blush: '#F7A1C4',
    rim: '#F4F7FB',
  },
  NIGHT_FOX: {
    fur: '#7C6BD6',
    furLight: '#A99AF2',
    furShade: '#4A3CA0',
    furDark: '#4C3EA8',
    belly: '#EFEAFF',
    bellyShade: '#CBC0F0',
    earInner: '#C9BDFB',
    nose: '#1E1B4B',
    eye: '#1E1B4B',
    blush: '#F59AC6',
    rim: '#DCD3FF',
  },
};

export type EyeStyle = 'open' | 'happy' | 'closed' | 'sad';
export type MouthStyle = 'smile' | 'open' | 'chew' | 'small' | 'frown';

export interface Expression {
  eyes: EyeStyle;
  mouth: MouthStyle;
  blush: boolean;
}

export function expressionFor(state: PetAnimationState): Expression {
  switch (state) {
    case 'HAPPY':
    case 'CELEBRATE':
    case 'LEVEL_UP':
      return { eyes: 'happy', mouth: 'open', blush: true };
    case 'UNLOCK':
      return { eyes: 'open', mouth: 'open', blush: true };
    case 'EATING':
      return { eyes: 'happy', mouth: 'chew', blush: true };
    case 'CARE':
      return { eyes: 'closed', mouth: 'smile', blush: true };
    case 'SLEEPING':
      return { eyes: 'closed', mouth: 'small', blush: false };
    case 'SAD':
      return { eyes: 'sad', mouth: 'frown', blush: false };
    case 'IDLE':
      return { eyes: 'open', mouth: 'smile', blush: false };
  }
}

/**
 * Resting body language per state — the pose the pet holds (and the still frame shown under
 * Reduce Motion). Loops in the renderer move around these values.
 */
export interface Pose {
  /** ear droop in degrees, outward/down (negative = perked up) */
  ears: number;
  /** head drop in viewBox units (positive = lower) */
  headY: number;
  /** head tilt in degrees */
  headTilt: number;
  /** tail rotation in degrees (positive = lower) */
  tail: number;
  /** vertical body scale at the paws (< 1 = slumped) */
  slump: number;
  /** golden glow behind the pet, 0–1 */
  glow: number;
}

const NEUTRAL: Pose = { ears: 0, headY: 0, headTilt: 0, tail: 0, slump: 1, glow: 0 };

export function poseFor(state: PetAnimationState): Pose {
  switch (state) {
    case 'SAD':
      return { ...NEUTRAL, ears: 38, headY: 5, headTilt: -6, tail: 14, slump: 0.96 };
    case 'SLEEPING':
      return { ...NEUTRAL, ears: 20, headY: 4, headTilt: -5, tail: 8, slump: 0.97 };
    case 'CARE':
      return { ...NEUTRAL, ears: 16, headTilt: 9 };
    case 'EATING':
      return { ...NEUTRAL, headY: 2 };
    case 'UNLOCK':
      return { ...NEUTRAL, ears: -8, headTilt: -4, glow: 0.8 };
    case 'CELEBRATE':
      return { ...NEUTRAL, ears: -4, glow: 0.7 };
    case 'LEVEL_UP':
      return { ...NEUTRAL, ears: -6, glow: 1 };
    case 'HAPPY':
      return { ...NEUTRAL, ears: -4 };
    case 'IDLE':
      return NEUTRAL;
  }
}

// ─── Gradients ───

export type GradientId =
  | 'fur'
  | 'paw'
  | 'belly'
  | 'earIn'
  | 'rim'
  | 'sheen'
  | 'ao'
  | 'eye'
  | 'nose'
  | 'blush'
  | 'ground'
  | 'glow'
  | 'stage'
  | 'clay';

/** Per-species id so gradients never collide where SVG ids share one document (web). */
export const gid = (p: Palette, id: GradientId) => `pet-${p.fur.slice(1)}-${id}`;
const url = (p: Palette, id: GradientId) => `url(#${gid(p, id)})`;

export interface SceneColors {
  /** contact shadow colour + opacity at its centre */
  shadow: string;
  shadowOpacity: number;
  /** soft disc behind the pet (cards) */
  stage: string;
}

export const SCENE: Record<'light' | 'dark', SceneColors> = {
  light: { shadow: '#1E293B', shadowOpacity: 0.24, stage: '#E9E8F2' },
  dark: { shadow: '#000000', shadowOpacity: 0.7, stage: '#2E2D3A' },
};

/** Declares only the gradients a layer uses (each <Svg> has its own defs). */
export function PetDefs({
  p,
  only,
  scene = SCENE.light,
}: {
  p: Palette;
  only: GradientId[];
  scene?: SceneColors;
}) {
  const has = (id: GradientId) => only.includes(id);
  return (
    <Defs>
      {has('fur') ? (
        <RadialGradient id={gid(p, 'fur')} cx="36%" cy="30%" r="78%" fx="34%" fy="26%">
          <Stop offset="0" stopColor={p.furLight} />
          <Stop offset="0.5" stopColor={p.fur} />
          <Stop offset="1" stopColor={p.furShade} />
        </RadialGradient>
      ) : null}
      {has('paw') ? (
        <RadialGradient id={gid(p, 'paw')} cx="38%" cy="30%" r="75%">
          <Stop offset="0" stopColor={p.fur} />
          <Stop offset="1" stopColor={p.furDark} />
        </RadialGradient>
      ) : null}
      {has('belly') ? (
        <RadialGradient id={gid(p, 'belly')} cx="40%" cy="30%" r="80%">
          <Stop offset="0.35" stopColor={p.belly} />
          <Stop offset="1" stopColor={p.bellyShade} />
        </RadialGradient>
      ) : null}
      {has('earIn') ? (
        <LinearGradient id={gid(p, 'earIn')} x1="0" y1="0" x2="0.4" y2="1">
          <Stop offset="0" stopColor={p.furShade} stopOpacity={0.55} />
          <Stop offset="0.45" stopColor={p.earInner} />
          <Stop offset="1" stopColor={p.earInner} />
        </LinearGradient>
      ) : null}
      {has('rim') ? (
        // Inner rim light: the centre sits towards the key light (top-left), so only the far
        // (bottom-right) edge reaches the outer stops. Drawn as a fill over the shape, so it never
        // spills outside the silhouette the way a stroke would.
        <RadialGradient id={gid(p, 'rim')} cx="38%" cy="32%" r="72%">
          <Stop offset="0.8" stopColor={p.rim} stopOpacity={0} />
          <Stop offset="1" stopColor={p.rim} stopOpacity={0.7} />
        </RadialGradient>
      ) : null}
      {has('sheen') ? (
        <RadialGradient id={gid(p, 'sheen')} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.42} />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </RadialGradient>
      ) : null}
      {has('ao') ? (
        <RadialGradient id={gid(p, 'ao')} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={p.furShade} stopOpacity={0.75} />
          <Stop offset="1" stopColor={p.furShade} stopOpacity={0} />
        </RadialGradient>
      ) : null}
      {has('eye') ? (
        <RadialGradient id={gid(p, 'eye')} cx="50%" cy="70%" r="60%">
          <Stop offset="0" stopColor="#5B4A6E" />
          <Stop offset="1" stopColor={p.eye} />
        </RadialGradient>
      ) : null}
      {has('nose') ? (
        <RadialGradient id={gid(p, 'nose')} cx="40%" cy="30%" r="70%">
          <Stop offset="0" stopColor="#6B5A52" />
          <Stop offset="1" stopColor={p.nose} />
        </RadialGradient>
      ) : null}
      {has('blush') ? (
        <RadialGradient id={gid(p, 'blush')} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={p.blush} stopOpacity={0.75} />
          <Stop offset="1" stopColor={p.blush} stopOpacity={0} />
        </RadialGradient>
      ) : null}
      {has('ground') ? (
        <RadialGradient id={gid(p, 'ground')} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={scene.shadow} stopOpacity={scene.shadowOpacity} />
          <Stop offset="0.6" stopColor={scene.shadow} stopOpacity={scene.shadowOpacity * 0.5} />
          <Stop offset="1" stopColor={scene.shadow} stopOpacity={0} />
        </RadialGradient>
      ) : null}
      {has('glow') ? (
        <RadialGradient id={gid(p, 'glow')} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#FFE29A" stopOpacity={0.85} />
          <Stop offset="0.55" stopColor="#FFC24D" stopOpacity={0.35} />
          <Stop offset="1" stopColor="#FFB84D" stopOpacity={0} />
        </RadialGradient>
      ) : null}
      {has('clay') ? (
        // Neutral volume overlay for accessories (any colour): lit top-left, shaded bottom-right.
        <RadialGradient id={gid(p, 'clay')} cx="34%" cy="28%" r="80%">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.38} />
          <Stop offset="0.45" stopColor="#FFFFFF" stopOpacity={0} />
          <Stop offset="0.75" stopColor="#000000" stopOpacity={0} />
          <Stop offset="1" stopColor="#000000" stopOpacity={0.28} />
        </RadialGradient>
      ) : null}
      {has('stage') ? (
        <RadialGradient id={gid(p, 'stage')} cx="50%" cy="45%" r="50%">
          <Stop offset="0" stopColor={scene.stage} stopOpacity={1} />
          <Stop offset="0.75" stopColor={scene.stage} stopOpacity={0.6} />
          <Stop offset="1" stopColor={scene.stage} stopOpacity={0} />
        </RadialGradient>
      ) : null}
    </Defs>
  );
}

// ─── Body parts ───

export const GROUND_DEFS: GradientId[] = ['ground'];
export function GroundShadow({ p }: { p: Palette }) {
  return <Ellipse cx={100} cy={182} rx={50} ry={9} fill={url(p, 'ground')} />;
}

export const GLOW_DEFS: GradientId[] = ['glow'];
export function Glow({ p }: { p: Palette }) {
  return <Circle cx={100} cy={104} r={98} fill={url(p, 'glow')} />;
}

export const STAGE_DEFS: GradientId[] = ['stage'];
export function Stage({ p }: { p: Palette }) {
  return <Ellipse cx={100} cy={112} rx={96} ry={88} fill={url(p, 'stage')} />;
}

const TAIL =
  'M126 154 C 162 156, 188 130, 182 96 C 178 78, 158 74, 150 88 C 162 104, 158 128, 126 140 Z';
const TAIL_TIP = 'M182 96 C 178 78, 158 74, 150 88 C 158 94, 170 96, 182 96 Z';

export const TAIL_DEFS: GradientId[] = ['fur', 'belly', 'rim'];
export function Tail({ p }: { p: Palette }) {
  return (
    <G>
      <Path d={TAIL} fill={url(p, 'fur')} />
      <Path d={TAIL_TIP} fill={url(p, 'belly')} />
      <Path d={TAIL} fill={url(p, 'rim')} />
    </G>
  );
}

export const BODY_DEFS: GradientId[] = ['fur', 'belly', 'paw', 'rim', 'ao', 'sheen', 'clay'];
export function Body({ p }: { p: Palette }) {
  return (
    <G>
      <Ellipse cx={100} cy={148} rx={39} ry={34} fill={url(p, 'fur')} />
      <Ellipse cx={100} cy={148} rx={39} ry={34} fill={url(p, 'rim')} />
      <Ellipse cx={100} cy={155} rx={23} ry={23} fill={url(p, 'belly')} />
      <Ellipse cx={90} cy={146} rx={9} ry={6} fill={url(p, 'sheen')} />
      {/* soft shadow the head casts on the chest */}
      <Ellipse cx={100} cy={124} rx={36} ry={10} fill={url(p, 'ao')} />
      {/* paws */}
      <Ellipse cx={81} cy={177} rx={12.5} ry={7.5} fill={url(p, 'paw')} />
      <Ellipse cx={119} cy={177} rx={12.5} ry={7.5} fill={url(p, 'paw')} />
      <Ellipse cx={78} cy={174.5} rx={5} ry={2.2} fill={url(p, 'sheen')} />
      <Ellipse cx={116} cy={174.5} rx={5} ry={2.2} fill={url(p, 'sheen')} />
    </G>
  );
}

export const EAR_DEFS: GradientId[] = ['fur', 'earIn'];
/** One ear; the renderer rotates it around its base (EAR_PIVOT) to droop or perk up. */
export function Ear({ p, side }: { p: Palette; side: 'left' | 'right' }) {
  const outer = side === 'left' ? 'M66 72 L56 22 L96 54 Z' : 'M134 72 L144 22 L104 54 Z';
  const inner = side === 'left' ? 'M70 63 L63 36 L86 53 Z' : 'M130 63 L137 36 L114 53 Z';
  return (
    <G>
      <Path
        d={outer}
        fill={url(p, 'fur')}
        stroke={url(p, 'fur')}
        strokeWidth={8}
        strokeLinejoin="round"
      />
      <Path d={inner} fill={url(p, 'earIn')} />
    </G>
  );
}

/** Ear bases in % of the 200×200 box (transformOrigin for the ear layers). */
export const EAR_PIVOT = { left: '39% 31%', right: '61% 31%' } as const;

const HEAD =
  'M100 43 C 131 43, 150 61, 150 84 C 150 97, 146 107, 140 113 L 147 119 L 131 120 ' +
  'C 123 124, 112 126, 100 126 C 88 126, 77 124, 69 120 L 53 119 L 60 113 ' +
  'C 54 107, 50 97, 50 84 C 50 61, 69 43, 100 43 Z';
/** Two soft cheek puffs that meet under the nose (not a crescent, which reads as a grin). */
const MUZZLE =
  'M60 101 Q 64 124 100 125 Q 136 124 140 101 Q 128 95 116 101 Q 109 93 100 95 ' +
  'Q 91 93 84 101 Q 72 95 60 101 Z';

export const HEAD_DEFS: GradientId[] = ['fur', 'belly', 'rim', 'sheen', 'nose', 'blush', 'clay'];
export function Head({ p, blush }: { p: Palette; blush: boolean }) {
  return (
    <G>
      <Path d={HEAD} fill={url(p, 'fur')} />
      <Path d={MUZZLE} fill={url(p, 'belly')} />
      <Path d={HEAD} fill={url(p, 'rim')} />
      {/* soft matte highlight where the key light hits the forehead */}
      <Ellipse
        cx={80}
        cy={60}
        rx={22}
        ry={12}
        fill={url(p, 'sheen')}
        transform="rotate(-24 80 60)"
      />
      {blush ? (
        <G>
          <Ellipse cx={67} cy={103} rx={11} ry={6.5} fill={url(p, 'blush')} />
          <Ellipse cx={133} cy={103} rx={11} ry={6.5} fill={url(p, 'blush')} />
        </G>
      ) : null}
      <Ellipse cx={100} cy={100} rx={7} ry={5.2} fill={url(p, 'nose')} />
      <Ellipse cx={97.6} cy={98.2} rx={2.4} ry={1.3} fill="#FFFFFF" opacity={0.55} />
    </G>
  );
}

export const EYE_DEFS: GradientId[] = ['eye'];
export function Eyes({ p, style }: { p: Palette; style: EyeStyle }) {
  const stroke = { stroke: p.eye, strokeWidth: 3.8, strokeLinecap: 'round' as const, fill: 'none' };
  switch (style) {
    case 'open':
      return (
        <G>
          {[80, 120].map((x) => (
            <G key={x}>
              <Ellipse cx={x} cy={87} rx={7} ry={8.4} fill={url(p, 'eye')} />
              <Circle cx={x + 2.6} cy={83.2} r={2.6} fill="#FFFFFF" />
              <Circle cx={x - 2.4} cy={91} r={1.2} fill="#FFFFFF" opacity={0.7} />
            </G>
          ))}
        </G>
      );
    case 'happy':
      return (
        <G>
          <Path d="M72 90 Q 80 80 88 90" {...stroke} />
          <Path d="M112 90 Q 120 80 128 90" {...stroke} />
        </G>
      );
    case 'closed':
      return (
        <G>
          <Path d="M72 87 Q 80 94 88 87" {...stroke} />
          <Path d="M112 87 Q 120 94 128 87" {...stroke} />
        </G>
      );
    case 'sad':
      return (
        <G>
          {[80, 120].map((x) => (
            <G key={x}>
              <Ellipse cx={x} cy={90} rx={6} ry={7} fill={url(p, 'eye')} />
              <Circle cx={x + 2.2} cy={87} r={2} fill="#FFFFFF" />
            </G>
          ))}
          {/* worried brows: inner ends raised */}
          <Path d="M71 80 L87 76" {...stroke} strokeWidth={3} />
          <Path d="M129 80 L113 76" {...stroke} strokeWidth={3} />
        </G>
      );
  }
}

export function Mouth({ p, style }: { p: Palette; style: MouthStyle }) {
  const stroke = {
    stroke: p.nose,
    strokeWidth: 2.8,
    strokeLinecap: 'round' as const,
    fill: 'none',
  };
  switch (style) {
    case 'smile':
      return <Path d="M91 107 Q 100 114 109 107" {...stroke} />;
    case 'open':
      return (
        <G>
          <Path d="M89 106 Q 100 124 111 106 Z" fill="#6B2630" />
          <Path d="M94 116 Q 100 122 106 116 Q 100 112 94 116 Z" fill="#F2777F" />
        </G>
      );
    case 'chew':
      return <Ellipse cx={100} cy={111} rx={5} ry={5.5} fill="#6B2630" />;
    case 'small':
      return <Path d="M96 109 Q 100 111 104 109" {...stroke} />;
    case 'frown':
      return <Path d="M93 113 Q 100 107 107 113" {...stroke} />;
  }
}

// ─── Accessories (keyed by PetAccessory.assetKey) ───
// Flat fills plus the shared 'clay' overlay (lit top-left, shaded bottom-right) so they match the
// pet's lighting. Body/neck items draw in the body layer, head items in the head layer — both
// declare 'clay'.

export function Background({ assetKey }: { assetKey: string }) {
  if (assetKey !== 'bg_steppe') return null;
  return (
    <G>
      <Rect x={0} y={0} width={200} height={200} rx={28} fill="#E0F2FE" />
      <Circle cx={158} cy={40} r={16} fill="#FDE68A" />
      <Path d="M0 158 Q 50 128 100 148 Q 150 168 200 138 L200 200 L0 200 Z" fill="#BBF7D0" />
      <Path d="M0 176 Q 60 160 120 176 Q 160 186 200 172 L200 200 L0 200 Z" fill="#86EFAC" />
      {/* a tiny ger on the horizon */}
      <Path d="M22 150 L22 138 Q 34 124 46 138 L46 150 Z" fill="#FFFFFF" />
      <Rect x={31} y={142} width={6} height={8} fill="#F97316" />
    </G>
  );
}

export function BodyAccessory({ assetKey, p }: { assetKey: string; p: Palette }) {
  if (assetKey !== 'body_deel') return null;
  const deel = 'M62 148 Q 60 116 100 114 Q 140 116 138 148 Q 138 182 100 182 Q 62 182 62 148 Z';
  return (
    <G>
      <Path d={deel} fill="#2563EB" />
      <Path
        d="M124 120 Q 140 132 138 150 Q 136 176 104 181 Q 130 168 124 120 Z"
        fill="#1E3A8A"
        opacity={0.45}
      />
      <Path d="M100 114 L86 182" stroke="#FBBF24" strokeWidth={4} />
      <Rect x={63} y={152} width={74} height={8} fill="#F59E0B" />
      <Path d={deel} fill={url(p, 'clay')} />
    </G>
  );
}

export function NeckAccessory({ assetKey, p }: { assetKey: string; p: Palette }) {
  switch (assetKey) {
    case 'neck_red_scarf':
      return (
        <G>
          <Path d="M66 118 Q 100 134 134 118 L134 129 Q 100 145 66 129 Z" fill="#EF4444" />
          <Path d="M66 118 Q 100 134 134 118 L134 129 Q 100 145 66 129 Z" fill={url(p, 'clay')} />
          <Path
            d="M100 137 Q 120 134 134 129 L134 124 Q 120 132 100 137 Z"
            fill="#B91C1C"
            opacity={0.5}
          />
          <Path d="M116 128 L126 156 L112 154 Z" fill="#DC2626" />
          <Path d="M116 128 L126 156 L112 154 Z" fill={url(p, 'clay')} />
        </G>
      );
    case 'neck_flame_badge':
      return (
        <G>
          <Path d="M72 120 Q 100 132 128 120" stroke="#1E293B" strokeWidth={3} fill="none" />
          <Circle cx={100} cy={133} r={10} fill="#F59E0B" stroke="#FFFFFF" strokeWidth={2} />
          <Circle cx={100} cy={133} r={10} fill={url(p, 'clay')} />
          <Circle cx={97} cy={130} r={3.5} fill="#FFFFFF" opacity={0.35} />
          <Path d="M100 126 Q 106 132 103 138 Q 100 141 97 138 Q 94 133 100 126 Z" fill="#EF4444" />
        </G>
      );
    default:
      return null;
  }
}

export function FaceAccessory({ assetKey }: { assetKey: string }) {
  if (assetKey !== 'face_sunglasses') return null;
  return (
    <G>
      <Rect x={67} y={78} width={26} height={17} rx={7} fill="#1E293B" />
      <Rect x={107} y={78} width={26} height={17} rx={7} fill="#1E293B" />
      <Path d="M93 84 L107 84" stroke="#1E293B" strokeWidth={3} />
      <Path d="M71 82 L79 82" stroke="#94A3B8" strokeWidth={2} strokeLinecap="round" />
      <Path d="M111 82 L119 82" stroke="#94A3B8" strokeWidth={2} strokeLinecap="round" />
    </G>
  );
}

export function HeadAccessory({ assetKey, p }: { assetKey: string; p: Palette }) {
  switch (assetKey) {
    case 'head_party_hat':
      return (
        <G>
          <Path d="M100 9 L83 48 L117 48 Z" fill="#8B5CF6" />
          <Path d="M100 9 L83 48 L117 48 Z" fill={url(p, 'clay')} />
          <Path d="M91 30 L109 30" stroke="#FDE68A" strokeWidth={3} />
          <Path d="M87 40 L113 40" stroke="#FDE68A" strokeWidth={3} />
          <Circle cx={100} cy={9} r={5} fill="#F59E0B" />
          <Circle cx={98.5} cy={7.5} r={1.8} fill="#FFFFFF" opacity={0.6} />
        </G>
      );
    case 'head_golden_crown':
      return (
        <G>
          <Path d="M76 50 L80 26 L91 39 L100 22 L109 39 L120 26 L124 50 Z" fill="#FBBF24" />
          <Path
            d="M76 50 L80 26 L91 39 L100 22 L109 39 L120 26 L124 50 Z"
            fill={url(p, 'clay')}
          />
          <Rect x={76} y={46} width={48} height={6} rx={2} fill="#F59E0B" />
          <Circle cx={100} cy={38} r={3} fill="#EF4444" />
          <Circle cx={86} cy={42} r={2.4} fill="#22C55E" />
          <Circle cx={114} cy={42} r={2.4} fill="#3B82F6" />
          <Path
            d="M82 32 L84 44"
            stroke="#FFFFFF"
            strokeWidth={1.6}
            strokeLinecap="round"
            opacity={0.6}
          />
        </G>
      );
    default:
      return null;
  }
}

/** Emoji shorthand for lists and chips (the pet itself always renders the vector art). */
export const ACCESSORY_EMOJI: Record<string, string> = {
  neck_red_scarf: '🧣',
  head_party_hat: '🎉',
  face_sunglasses: '🕶️',
  body_deel: '👘',
  bg_steppe: '🏞️',
  neck_flame_badge: '🔥',
  head_golden_crown: '👑',
};
