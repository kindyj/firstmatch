import { useRef, useState } from 'react';
import type {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollViewInstance,
} from 'react-native';

import { offsetToShow, type RowPlace } from '@/rules';

/** A finger that rests on the list moves it by less than this. */
const SLACK = 4;

/** Scrolls the list of rules by itself, until the player has scrolled it. */
export function useListScroll() {
  const ref = useRef<ScrollViewInstance>(null);
  const places = useRef(new Map<number, RowPlace>());
  const view = useRef({ offset: 0, height: 0, contentHeight: 0, listTop: 0 });
  /** Where this hook last left the list. Anywhere else, the player has moved it. */
  const ownOffset = useRef(0);
  const [isDragging, setIsDragging] = useState(false);

  function scrollTo(y: number): void {
    ownOffset.current = y;
    view.current.offset = y;
    ref.current?.scrollTo({ y, animated: false });
  }

  /** Scrolls until a rule is seen whole, with some room above it. */
  function bringInSight(id: number, roomAbove = 0): void {
    const place = places.current.get(id);
    const { listTop, offset } = view.current;
    if (place === undefined || view.current.height === 0) return;
    const wanted = offsetToShow(
      view.current,
      listTop + place.top - roomAbove,
      place.height + roomAbove,
    );
    if (wanted !== offset) scrollTo(wanted);
  }

  return {
    setIsDragging,
    /** Brings a rule in sight, unless the player has scrolled away from it. */
    follow: (id: number) => {
      if (Math.abs(view.current.offset - ownOffset.current) < SLACK) bringInSight(id);
    },
    bringInSight,
    toTop: () => scrollTo(0),
    setPlace: (place: RowPlace) => places.current.set(place.id, place),
    onListLayout: ({ nativeEvent }: LayoutChangeEvent) => {
      view.current.listTop = nativeEvent.layout.y;
    },
    scrollProps: {
      ref,
      scrollEnabled: !isDragging,
      scrollEventThrottle: 16,
      onScroll: ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
        view.current.offset = nativeEvent.contentOffset.y;
      },
      onLayout: ({ nativeEvent }: LayoutChangeEvent) => {
        view.current.height = nativeEvent.layout.height;
      },
      onContentSizeChange: (_width: number, height: number) => {
        view.current.contentHeight = height;
      },
    },
  };
}
