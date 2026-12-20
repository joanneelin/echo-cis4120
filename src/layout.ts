import { createContext, useContext } from 'react';
import { Platform, useWindowDimensions } from 'react-native';

/** Echo is laid out for a phone. In a wide browser window it is drawn as a
 *  phone, PHONE wide and tall, scaled down to fit the window, so nothing
 *  stretches and nothing needs scrolling that would not on a phone. On a phone,
 *  or a narrow window, it is the whole screen as before. */
export const PHONE = { w: 390, h: 844 } as const;

/** Narrower than this and the window is treated as a phone. */
const FRAME_FROM = 600;

export type Frame = {
  /** True when the app is drawn as a phone inside a wider window. */
  framed: boolean;
  /** Where the phone's top left corner is on the page, in page pixels. */
  left: number;
  top: number;
  /** Page pixels per app pixel. */
  scale: number;
};

export function useFrameFor(): Frame {
  const { width, height } = useWindowDimensions();
  if (Platform.OS !== 'web' || width < FRAME_FROM) return { framed: false, left: 0, top: 0, scale: 1 };
  const pad = 24;
  const scale = Math.min(1, (height - pad * 2) / PHONE.h, (width - pad * 2) / PHONE.w);
  return {
    framed: true,
    left: (width - PHONE.w * scale) / 2,
    top: (height - PHONE.h * scale) / 2,
    scale,
  };
}

export const FrameContext = createContext<Frame>({ framed: false, left: 0, top: 0, scale: 1 });

/** The frame the app is drawn in. Gestures report page pixels, so anything
 *  that turns a touch into a position inside the app goes through this. */
export function useFrame(): Frame {
  return useContext(FrameContext);
}

/** The width the app is laid out at: the phone's when framed, else the window's. */
export function useAppWidth(): number {
  const { width } = useWindowDimensions();
  return useFrame().framed ? PHONE.w : width;
}
