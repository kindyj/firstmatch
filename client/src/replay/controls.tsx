import { StyleSheet, View } from 'react-native';

import { Button, IconButton } from '@/ui';

import type { usePlayback } from './use-playback';

/** Step, play, pause and speed, and the way to the turn that decided the match. */
export function Controls({ playback }: { playback: ReturnType<typeof usePlayback> }) {
  const { frameIndex, lastFrameIndex, isPlaying, speed } = playback;
  return (
    <View style={styles.controls}>
      <IconButton
        icon="back"
        label="One turn back"
        isDisabled={frameIndex === 0}
        onPress={() => playback.goTo(frameIndex - 1)}
      />
      <IconButton
        isMain
        icon={isPlaying ? 'pause' : 'play'}
        label={isPlaying ? 'Pause' : 'Play'}
        onPress={playback.toggle}
      />
      <IconButton
        icon="forward"
        label="One turn on"
        isDisabled={frameIndex === lastFrameIndex}
        onPress={() => playback.goTo(frameIndex + 1)}
      />
      <Button isSnug label={`${speed}x`} onPress={playback.changeSpeed} />
      <View style={styles.wide}>
        <Button isSnug label="The turn" onPress={playback.goToMarked} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  controls: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  wide: { flex: 1 },
});
