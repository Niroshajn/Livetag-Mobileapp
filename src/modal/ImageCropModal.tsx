import React, { useRef, useState } from "react";
import {
  Modal,
  View,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  useWindowDimensions,
  StyleSheet,
  Alert,
} from "react-native";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import {
  CropZoom,
  useImageResolution,
  type CropZoomRefType,
} from "react-native-zoom-toolkit";
import ImageEditor from "@react-native-community/image-editor";
import Text from "../components/AppText";

const MIN_ZOOM = 1;
const MAX_ZOOM = 3; // same as web
const THUMB = 20;
const DIM = 1000; // thickness of the shaded area around the crop box

type Props = {
  visible: boolean;
  imageUri: string;
  aspectRatio?: number;
  originalWidth?: number; // full size of the picked file
  originalHeight?: number;
  onCancel: () => void;
  onCrop: (uri: string) => void;
};

export default function ImageCropModal({ visible, onCancel, ...rest }: Props) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      {/* Gestures inside a Modal need their own root view on Android */}
      <GestureHandlerRootView style={styles.flex}>
        <View style={styles.backdrop}>
          {/* key resets zoom and position for every new image */}
          {!!rest.imageUri && (
            <CropCard key={rest.imageUri} onCancel={onCancel} {...rest} />
          )}
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}

function CropCard({
  imageUri,
  aspectRatio = 16 / 9,
  originalWidth,
  originalHeight,
  onCancel,
  onCrop,
}: Omit<Props, "visible">) {
  const { width: screenW, height: screenH } = useWindowDimensions();
  const cropRef = useRef<CropZoomRefType>(null);
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const [cropping, setCropping] = useState(false);

  const { isFetching, resolution, error } = useImageResolution({
    uri: imageUri,
  });

  const aspect =
    Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : 1;

  const cardWidth = Math.min(600, screenW - 32);
  const areaWidth = cardWidth - 40;
  const areaHeight = Math.min(400, screenH * 0.55);

  // Largest box with this aspect that fits the area (like react-easy-crop)
  const boxWidth = Math.min(areaWidth, areaHeight * aspect);
  const boxSize = { width: boxWidth, height: boxWidth / aspect };

  const ready = !!resolution && !isFetching && !error;

  // Slider -> image
  const applyZoom = (value: number) => {
    setZoom(value);
    const state = cropRef.current?.getState();
    if (!state) return;
    const ratio = value / state.scale;

    cropRef.current?.setTransformState(
      {
        translateX: state.translateX * ratio,
        translateY: state.translateY * ratio,
        scale: value,
        rotate: state.rotate,
        rotateX: state.rotateX,
        rotateY: state.rotateY,
      },
      false
    );
  };

  // Pinch -> slider
  const syncZoom = () => {
    const scale = cropRef.current?.getState().scale;
    if (scale) setZoom(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, scale)));
  };

  const handleCrop = async () => {
    if (!cropRef.current || !resolution || cropping) return;

    try {
      setCropping(true);
      const { crop } = cropRef.current.crop();

      // Android can report a downscaled size for big photos, but the image
      // editor crops the full file. Comparing the longest sides converts
      // between the two, whichever way the photo is rotated.
      const originalLong = Math.max(originalWidth ?? 0, originalHeight ?? 0);
      const shownLong = Math.max(resolution.width, resolution.height);
      const factor = originalLong > 0 ? originalLong / shownLong : 1;

      // Keep rounded values inside the original image
      const fullWidth = Math.round(resolution.width * factor);
      const fullHeight = Math.round(resolution.height * factor);
      const x = Math.max(0, Math.round(crop.originX * factor));
      const y = Math.max(0, Math.round(crop.originY * factor));
      const width = Math.min(Math.round(crop.width * factor), fullWidth - x);
      const height = Math.min(Math.round(crop.height * factor), fullHeight - y);

      console.log("CROP SIZES", {
        shown: resolution,
        original: { originalWidth, originalHeight },
        factor,
      });

      const result = await ImageEditor.cropImage(imageUri, {
        offset: { x, y },
        size: { width, height },
        format: "jpeg",
        quality: 0.92,
      });

      onCrop(result.uri);
    } catch (e: any) {
      console.log("CROP ERROR:", e);
      Alert.alert("Crop failed", e?.message || "Unable to crop this image.");
    } finally {
      setCropping(false);
    }
  };

  // Shade outside the box, white border and 3x3 grid
  const renderOverlay = () => (
    <View
      style={{
        width: boxSize.width + DIM * 2,
        height: boxSize.height + DIM * 2,
        borderWidth: DIM,
        borderColor: "rgba(0,0,0,0.5)",
      }}
    >
      <View style={styles.frame}>
        <View style={[styles.vLine, { left: "33.33%" }]} />
        <View style={[styles.vLine, { left: "66.66%" }]} />
        <View style={[styles.hLine, { top: "33.33%" }]} />
        <View style={[styles.hLine, { top: "66.66%" }]} />
      </View>
    </View>
  );

  return (
    <View style={[styles.card, { width: cardWidth }]}>
      <View style={[styles.area, { width: areaWidth, height: areaHeight }]}>
        {error ? (
          <Text style={styles.errorText}>
            Unable to load this image. Cancel and choose another.
          </Text>
        ) : !ready ? (
          <ActivityIndicator size="large" color="#2563eb" />
        ) : (
          <CropZoom
            ref={cropRef}
            cropSize={boxSize}
            resolution={resolution!}
            minScale={MIN_ZOOM}
            maxScale={MAX_ZOOM}
            OverlayComponent={renderOverlay}
            onGestureEnd={syncZoom}
          >
            <Image source={{ uri: imageUri }} style={styles.image} />
          </CropZoom>
        )}
      </View>

      <ZoomSlider value={zoom} disabled={!ready} onChange={applyZoom} />

      <View style={styles.actions}>
        <TouchableOpacity
          onPress={onCancel}
          disabled={cropping}
          style={styles.cancelButton}
        >
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleCrop}
          disabled={!ready || cropping}
          style={[styles.cropButton, (!ready || cropping) && styles.disabled]}
        >
          {cropping ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.cropText}>Crop</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

// Same look as the web <input type="range">, no extra library needed
function ZoomSlider({
  value,
  disabled,
  onChange,
}: {
  value: number;
  disabled: boolean;
  onChange: (value: number) => void;
}) {
  const [width, setWidth] = useState(0);
  const travel = Math.max(1, width - THUMB);
  const progress = (value - MIN_ZOOM) / (MAX_ZOOM - MIN_ZOOM);

  const update = (x: number) => {
    const p = Math.min(1, Math.max(0, (x - THUMB / 2) / travel));
    onChange(MIN_ZOOM + p * (MAX_ZOOM - MIN_ZOOM));
  };

  const pan = Gesture.Pan()
    .runOnJS(true)
    .enabled(!disabled)
    .minDistance(0)
    .onBegin((e) => update(e.x))
    .onUpdate((e) => update(e.x));

  return (
    <GestureDetector gesture={pan}>
      <View
        style={styles.slider}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      >
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${progress * 100}%` }]} />
        </View>
        <View style={[styles.thumb, { left: progress * travel }]} />
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "center",
    alignItems: "center",
  },
  card: { backgroundColor: "#fff", borderRadius: 6, padding: 20 },
  area: {
    overflow: "hidden",
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  image: { width: "100%", height: "100%" },
  errorText: { color: "#333", fontSize: 13, textAlign: "center" },
  frame: { flex: 1, borderWidth: 1, borderColor: "rgba(255,255,255,0.8)" },
  vLine: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: "rgba(255,255,255,0.5)",
  },
  hLine: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: "rgba(255,255,255,0.5)",
  },
  slider: { height: 32, marginTop: 12, justifyContent: "center" },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: "#e5e7eb",
    overflow: "hidden",
  },
  fill: { height: 6, backgroundColor: "#2563eb" },
  thumb: {
    position: "absolute",
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    backgroundColor: "#2563eb",
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 12,
    marginTop: 16,
  },
  cancelButton: { paddingHorizontal: 12, paddingVertical: 10 },
  cancelText: { color: "#111", fontSize: 14 },
  cropButton: {
    minWidth: 76,
    alignItems: "center",
    backgroundColor: "#2563eb",
    borderRadius: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  cropText: { color: "#fff", fontSize: 14 },
  disabled: { opacity: 0.6 },
});