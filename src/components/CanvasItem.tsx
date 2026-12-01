import React from 'react';
import { View, Image } from 'react-native';
import { Type } from './Type';
import { Heart, Doodle, Icon } from './Icon';
import { T } from '../theme';

export type ItemKind = 'photo' | 'text' | 'doodle' | 'sticker';

export type Item = {
  id: string;
  kind: ItemKind;
  /** Fractions of the canvas, so a layer renders the same at any width. */
  x: number;
  y: number;
  text?: string;
  /** For a photo: the picture itself. An item used to borrow whatever photo
   *  the screen happened to be holding, so dropping one before a photo
   *  existed placed an empty box. */
  uri?: string;
};

/** What can be put on a canvas by hand.
 *
 *  'photo' is deliberately absent. Opening a file dialog from a drag never
 *  worked in a browser, and the retake photo is attached to the layer anyway,
 *  so the chip was offering a second route to something the flow already
 *  does. The kind itself stays, so layers saved with a photo on them still
 *  draw correctly. */
export const TRAY: { kind: ItemKind; label: string }[] = [
  { kind: 'text', label: 'text' },
  { kind: 'doodle', label: 'doodle' },
  { kind: 'sticker', label: 'sticker' },
];

/** The canvas is this many times as tall as it is wide, everywhere it is
 *  drawn. Composing on one shape and replaying on another moved everything:
 *  positions are fractions, so a different aspect ratio is a different
 *  layout. */
export const CANVAS_ASPECT = 1.08;

export const ITEM_SIZE: Record<ItemKind, { w: number; h: number }> = {
  photo:   { w: 150, h: 110 },
  text:    { w: 190, h: 60 },
  doodle:  { w: 110, h: 54 },
  sticker: { w: 34, h: 34 },
};

/** What an item looks like once it is on the canvas. Used for the real thing,
 *  for the dragging copy, and for the tray chip, so they cannot disagree. */
export function ItemBody({
  item, photoUri, faded,
}: { item: Item; photoUri?: string | null; faded?: boolean }) {
  const o = faded ? 0.75 : 1;
  switch (item.kind) {
    case 'photo': {
      const src = item.uri ?? photoUri;
      return src ? (
        <Image
          source={{ uri: src }}
          style={{ width: '100%', height: '100%', opacity: o, backgroundColor: T.sand }}
          resizeMode="cover"
        />
      ) : (
        <View style={{
          width: '100%', height: '100%', opacity: o, backgroundColor: T.sand,
          alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: T.line,
        }}>
          <Icon name="camera" size={20} color="inkMuted" />
        </View>
      );
    }
    case 'text':
      return (
        <Type role="hand" numberOfLines={3} style={{ opacity: o }}>
          {item.text?.trim() || 'tap to write'}
        </Type>
      );
    case 'doodle':
      return <View style={{ opacity: o }}><Doodle width={ITEM_SIZE.doodle.w} height={ITEM_SIZE.doodle.h} color="glassEdge" /></View>;
    case 'sticker':
      return <View style={{ opacity: o }}><Heart width={ITEM_SIZE.sticker.w} /></View>;
  }
}
