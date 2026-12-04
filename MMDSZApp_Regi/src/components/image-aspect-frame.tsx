import { Image as ReactNativeImage, StyleSheet, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { useEffect, useMemo, useState } from 'react';
import { optionalNumber } from '@/src/utils/optional-value';

type ImageSource = number | { uri: string };

type ImageAspectFrameProps = {
  source: ImageSource;
  style?: StyleProp<ViewStyle>;
};

const DEFAULT_ASPECT_RATIO = 4 / 5;
const MIN_ASPECT_RATIO = 4 / 5;
const MAX_ASPECT_RATIO = 16 / 9;

function clampAspectRatio(width: number, height: number) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return DEFAULT_ASPECT_RATIO;
  }

  return Math.min(MAX_ASPECT_RATIO, Math.max(MIN_ASPECT_RATIO, width / height));
}

export function ImageAspectFrame({ source, style }: ImageAspectFrameProps) {
  const { width: windowWidth } = useWindowDimensions();
  const [remoteSize, setRemoteSize] = useState<{ uri: string; aspectRatio: number } | null>(null);
  const assetId = optionalNumber(source) ?? null;
  const uri = typeof source === 'number' ? null : source.uri;

  const assetAspectRatio = useMemo(() => {
    if (assetId === null) return null;
    const asset = ReactNativeImage.resolveAssetSource(assetId);
    return asset?.width && asset.height ? clampAspectRatio(asset.width, asset.height) : DEFAULT_ASPECT_RATIO;
  }, [assetId]);

  useEffect(() => {
    if (!uri) return undefined;
    let isActive = true;
    ReactNativeImage.getSize(
      uri,
      (imageWidth, imageHeight) => {
        if (isActive) setRemoteSize({ uri, aspectRatio: clampAspectRatio(imageWidth, imageHeight) });
      },
      () => {
        if (isActive) setRemoteSize({ uri, aspectRatio: DEFAULT_ASPECT_RATIO });
      },
    );
    return () => {
      isActive = false;
    };
  }, [uri]);

  const aspectRatio = assetAspectRatio
    ?? (remoteSize && remoteSize.uri === uri ? remoteSize.aspectRatio : DEFAULT_ASPECT_RATIO);

  return (
    <View
      style={[
        styles.frame,
        { aspectRatio, maxHeight: windowWidth >= 900 ? 420 : undefined },
        style,
      ]}
    >
      <ExpoImage source={source} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="top" />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: '100%',
    overflow: 'hidden',
  },
});
