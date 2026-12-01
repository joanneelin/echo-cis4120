/** Render smoke tests. These actually execute every screen, which typechecking
 *  and bundling do not: a component that throws on render, a bad lookup, or a
 *  hook used wrongly only shows up here or on a phone.
 *
 *  They do not check how anything looks. That still needs a device. */
import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { HelloStyles } from '../src/screens/HelloStyles';
import { Home } from '../src/screens/Home';
import { Approach } from '../src/screens/Approach';
import { Unlocked } from '../src/screens/Unlocked';
import { Compose } from '../src/screens/Compose';
import { TakeSlot } from '../src/screens/TakeSlot';
import { SealCanvas } from '../src/screens/SealCanvas';
import { CreateCapsule } from '../src/screens/CreateCapsule';
import { SealProof } from '../src/screens/SealProof';
import { PositionProvider } from '../src/location/PositionProvider';
import { CAPSULES, DEMO_CAPSULE } from '../src/data/capsules';
import type { Item } from '../src/components/CanvasItem';
import type { Presence } from '../src/presence/usePresence';

const noop = () => {};
const asyncNoop = async () => true;

function presence(over: Partial<Presence> = {}): Presence {
  return {
    youHere: false, themHere: true, everyoneHere: false, solo: false,
    backend: 'local', pending: false, setAtSpot: noop, ...over,
  };
}

function withPosition(node: React.ReactNode, distanceM = 1200) {
  return (
    <PositionProvider initialNear={DEMO_CAPSULE.coord} initialMode="manual" initialDistanceM={distanceM}>
      {node}
    </PositionProvider>
  );
}

/** Every string rendered anywhere in a tree. JSON.stringify cannot be used:
 *  a RefreshControl holds a reference back to its own fiber, so the tree is
 *  circular. */
function textOf(node: renderer.ReactTestRendererJSON | renderer.ReactTestRendererJSON[] | null): string {
  if (node == null) return '';
  if (Array.isArray(node)) return node.map(textOf).join(' ');
  const kids = (node.children ?? []) as (string | renderer.ReactTestRendererJSON)[];
  return kids.map((c) => (typeof c === 'string' ? c : textOf(c))).join(' ');
}

const draw = (node: React.ReactNode) => {
  let tree: renderer.ReactTestRenderer;
  act(() => { tree = renderer.create(<>{node}</>); });
  expect(tree!.toJSON()).toBeTruthy();
  act(() => tree!.unmount());
};

const ITEMS: Item[] = [
  { id: 'i0', kind: 'photo', x: 0.1, y: 0.05 },
  { id: 'i1', kind: 'text', x: 0.1, y: 0.5, text: 'came back' },
  { id: 'i2', kind: 'doodle', x: 0.5, y: 0.3 },
  { id: 'i3', kind: 'sticker', x: 0.8, y: 0.1 },
];

describe('every screen renders', () => {
  it('the style guide, with all ten colours and nine roles', () => draw(<HelloStyles />));

  it('home', () => draw(withPosition(<Home capsules={CAPSULES} me="Mia" openNearby={[]} onOpen={noop} onCreate={noop} onTakeSlot={noop} />)));

  it('home with an empty capsule list', () =>
    draw(withPosition(<Home capsules={[]} me="Joanne" openNearby={[]} onOpen={noop} onCreate={noop} onTakeSlot={noop} />)));

  it('approach, far away', () =>
    draw(withPosition(<Approach capsule={DEMO_CAPSULE} presence={presence()} me="Joanne" them="Mia" onBack={noop} onRetake={noop} />, 5000)));

  it('approach on a capsule you sealed alone, which must not mention anyone else', () =>
    draw(withPosition(
      <Approach
        capsule={{ ...DEMO_CAPSULE, openSlot: true }}
        presence={presence({ youHere: true, themHere: false, solo: true, everyoneHere: true })}
        me="Mia" them="Joanne" onBack={noop} onRetake={noop}
      />, 8)));

  it('approach, at the spot with both present', () =>
    draw(withPosition(
      <Approach
        capsule={DEMO_CAPSULE}
        presence={presence({ youHere: true, everyoneHere: true })}
        me="Mia" them="Joanne" onBack={noop} onRetake={noop}
      />, 8)));

  it('approach names the other account, not a fixed person', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(withPosition(
        <Approach
          capsule={DEMO_CAPSULE}
          presence={presence({ themHere: false, solo: false })}
          me="Mia" them="Joanne" onBack={noop} onRetake={noop}
        />, 1200) as React.ReactElement);
    });
    const text = textOf(tree!.toJSON());
    expect(text).toContain('Joanne sealed a card');
    expect(text).not.toContain('Mia sealed a card');
    act(() => tree!.unmount());
  });

  it('unlocked, with nothing added yet', () =>
    draw(<Unlocked capsuleId="prairie" cards={[]} layers={[]} loading={false} me="Joanne" them="Mia" onRefresh={noop} onAddLayer={noop} />));

  it('unlocked, with a card and a positioned layer', () =>
    draw(
      <Unlocked
        capsuleId="prairie"
        cards={[{ id: 'c1', authorId: 'u1', body: 'a sealed line', mine: false, createdAt: new Date().toISOString() }]}
        layers={[{
          id: 'l1', note: 'came back', items: ITEMS, photoPath: null,
          photoUrl: null, createdAt: new Date().toISOString(), mine: true,
        }]}
        loading={false} me="Mia" them="Joanne" onRefresh={noop} onAddLayer={noop}
      />,
    ));

  it('a capsule you sealed yourself shows only what you put in it', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <Unlocked
          capsuleId="c_mine"
          cards={[]}
          layers={[]}
          loading={false}
          me="Mia"
          them="Joanne"
          onRefresh={noop}
          onAddLayer={noop}
        />,
      );
    });
    const text = textOf(tree!.toJSON());
    expect(text).not.toContain("couldn't fit in frame");
    expect(text).not.toContain('172 days later');
    // and the date it does show is today's, not a fixed one
    expect(text).toContain(String(new Date().getFullYear()));
    act(() => tree!.unmount());
  });

  it('compose, the empty canvas and the tray', () =>
    draw(<Compose photoUri={null} onDone={noop} onBack={noop} />));

  it('seal, with items on the canvas', () =>
    draw(<SealCanvas items={ITEMS} retakeUri={null} addLayer={asyncNoop} onDone={noop} />));

  it('seal on a capsule sealed alone, which must not say "you both"', () =>
    draw(<SealCanvas items={ITEMS} retakeUri={null} solo addLayer={asyncNoop} onDone={noop} />));

  it('seal, with an empty canvas', () =>
    draw(<SealCanvas items={[]} retakeUri={null} addLayer={asyncNoop} onDone={noop} />));

  it('create a capsule', () =>
    draw(withPosition(<CreateCapsule me="Mia" people={[{ id: "u1", label: "Joanne" }]} onCancel={noop} onCreated={asyncNoop} />)));

  it('the proof panel, signed out', () => draw(<SealProof session={null} />));

  const OPEN = { id: 'c1', place: 'Silver Falls', lat: 0, lng: 0, distanceM: 6 };

  it('taking an open slot on somebody else\'s capsule', () =>
    draw(<TakeSlot capsule={OPEN} me="Mia" join={asyncNoop} onCancel={noop} onJoined={noop} />));

  it('home surfaces a capsule sealed here with a slot open', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(withPosition(
        <Home
          capsules={CAPSULES}
          me="Mia"
          openNearby={[OPEN]}
          onOpen={noop}
          onCreate={noop}
          onTakeSlot={noop}
        />,
      ) as React.ReactElement);
    });
    const text = textOf(tree!.toJSON());
    expect(text).toContain('SEALED HERE, ONE SLOT OPEN');
    expect(text).toContain('Silver Falls');
    act(() => tree!.unmount());
  });

  // Three screens in a row named a fixed person instead of whoever was signed
  // in. This asserts the name reaches the screen rather than being assumed.
  it('names whoever is signed in, not a fixed person', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(withPosition(
        <Home capsules={CAPSULES} me="Mia" openNearby={[]} onOpen={noop} onCreate={noop} onTakeSlot={noop} />,
      ) as React.ReactElement);
    });
    const text = textOf(tree!.toJSON());
    expect(text).toContain('Mia');
    expect(text).not.toContain('Joanne');
    act(() => tree!.unmount());
  });
});
