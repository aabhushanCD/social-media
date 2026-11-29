import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import {
  SYSTEM_DEFAULT_OUTPUT_ID,
  classifyAudioOutput,
  findOutputByKind,
  getAudioOutputs,
  getOutputLabel,
  nextSpeakerOutputId,
  sanitizeOutputId,
  supportsAudioOutputPicker,
  supportsAudioOutputSelection,
} from "./call.audio-output";

const STORAGE_KEY = "call.audioOutputId";

const readStoredOutputId = () => {
  try {
    if (typeof window === "undefined") {
      return SYSTEM_DEFAULT_OUTPUT_ID;
    }

    return sanitizeOutputId(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return SYSTEM_DEFAULT_OUTPUT_ID;
  }
};

const persistOutputId = (outputId) => {
  try {
    if (typeof window === "undefined") {
      return;
    }

    if (outputId) {
      window.localStorage.setItem(STORAGE_KEY, outputId);
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Storage may be unavailable in private or restricted contexts.
  }
};

export const useCallAudioOutput = ({
  active,
  isVideo,
  remoteStream,
  audioRef,
  videoRef,
}) => {
  const supported = supportsAudioOutputSelection();
  const pickerSupported = supportsAudioOutputPicker();
  const [outputs, setOutputs] = useState([]);
  const [selectedOutputId, setSelectedOutputId] = useState(readStoredOutputId);
  const selectedOutputRef = useRef(selectedOutputId);
  const requestRef = useRef(0);

  const updateSelectedOutputId = useCallback((nextOutputId) => {
    const safeOutputId = sanitizeOutputId(nextOutputId);
    selectedOutputRef.current = safeOutputId;
    setSelectedOutputId(safeOutputId);
  }, []);

  useEffect(() => {
    selectedOutputRef.current = selectedOutputId;
    persistOutputId(selectedOutputId);
  }, [selectedOutputId]);

  const refreshOutputs = useCallback(async () => {
    const mediaDevices = globalThis.navigator?.mediaDevices;

    if (!active || !supported || !mediaDevices?.enumerateDevices) {
      setOutputs([]);
      return [];
    }

    try {
      const devices = await mediaDevices.enumerateDevices();
      const nextOutputs = getAudioOutputs(devices);

      setOutputs(nextOutputs);

      if (
        selectedOutputRef.current &&
        !nextOutputs.some(
          (device) => device.deviceId === selectedOutputRef.current,
        )
      ) {
        updateSelectedOutputId(SYSTEM_DEFAULT_OUTPUT_ID);
      }

      return nextOutputs;
    } catch {
      setOutputs([]);
      return [];
    }
  }, [active, supported, updateSelectedOutputId]);

  useEffect(() => {
    if (!active) {
      setOutputs([]);
      return undefined;
    }

    void refreshOutputs();

    const mediaDevices = globalThis.navigator?.mediaDevices;

    if (!mediaDevices?.addEventListener) {
      return undefined;
    }

    const handleDeviceChange = () => {
      void refreshOutputs();
    };

    mediaDevices.addEventListener("devicechange", handleDeviceChange);

    return () => {
      mediaDevices.removeEventListener("devicechange", handleDeviceChange);
    };
  }, [active, refreshOutputs]);

  const applyOutput = useCallback(
    async (element) => {
      if (!element || typeof element.setSinkId !== "function") {
        return false;
      }

      const audioTracks = element.srcObject?.getAudioTracks?.() ?? [];

      if (audioTracks.length === 0) {
        return false;
      }

      const requestId = ++requestRef.current;
      const targetOutputId =
        selectedOutputRef.current || SYSTEM_DEFAULT_OUTPUT_ID;

      try {
        await element.setSinkId(targetOutputId);
        return true;
      } catch {
        if (requestId !== requestRef.current) {
          return false;
        }

        if (targetOutputId) {
          try {
            await element.setSinkId(SYSTEM_DEFAULT_OUTPUT_ID);
          } catch {
            // The element may not support sink selection after all.
          }

          updateSelectedOutputId(SYSTEM_DEFAULT_OUTPUT_ID);
          toast.error(
            "Could not switch audio output. Using the system default instead.",
          );
        }

        return false;
      }
    },
    [updateSelectedOutputId],
  );

  const selectOutput = useCallback(
    (outputId) => {
      updateSelectedOutputId(outputId);
    },
    [updateSelectedOutputId],
  );

  const pickOutput = useCallback(async () => {
    const mediaDevices = globalThis.navigator?.mediaDevices;

    if (
      !pickerSupported ||
      typeof mediaDevices?.selectAudioOutput !== "function"
    ) {
      return false;
    }

    try {
      const device = await mediaDevices.selectAudioOutput();

      if (!device?.deviceId) {
        return false;
      }

      updateSelectedOutputId(device.deviceId);
      await refreshOutputs();
      return true;
    } catch (error) {
      if (error?.name !== "AbortError") {
        toast.error("Could not open the audio output picker.");
      }

      return false;
    }
  }, [pickerSupported, refreshOutputs, updateSelectedOutputId]);

  const toggleSpeaker = useCallback(async () => {
    if (!supported) {
      toast.info("Audio output is controlled by your browser or device.");
      return;
    }

    let availableOutputs = outputs;

    if (availableOutputs.length === 0) {
      availableOutputs = await refreshOutputs();
    }

    const nextOutputId = nextSpeakerOutputId({
      outputs: availableOutputs,
      selectedOutputId: selectedOutputRef.current,
    });

    if (nextOutputId === null) {
      const picked = await pickOutput();

      if (!picked) {
        toast.info(
          "No speaker or earpiece output is available in this browser.",
        );
      }

      return;
    }

    updateSelectedOutputId(nextOutputId);
  }, [outputs, pickOutput, refreshOutputs, supported, updateSelectedOutputId]);

  useEffect(() => {
    if (!active) {
      return undefined;
    }

    const element = isVideo ? videoRef.current : audioRef.current;
    void applyOutput(element);

    return undefined;
  }, [
    active,
    applyOutput,
    audioRef,
    isVideo,
    remoteStream,
    selectedOutputId,
    videoRef,
  ]);

  useEffect(() => {
    if (!active || !remoteStream?.addEventListener) {
      return undefined;
    }

    const handleTrackAdded = () => {
      const element = isVideo ? videoRef.current : audioRef.current;
      void applyOutput(element);
    };

    remoteStream.addEventListener("addtrack", handleTrackAdded);

    return () => {
      remoteStream.removeEventListener("addtrack", handleTrackAdded);
    };
  }, [active, applyOutput, audioRef, isVideo, remoteStream, videoRef]);

  const selectedOutputIndex = outputs.findIndex(
    (device) => device.deviceId === selectedOutputId,
  );
  const selectedOutput =
    selectedOutputIndex >= 0 ? outputs[selectedOutputIndex] : null;
  const speakerOn = outputs.some(
    (device) =>
      device.deviceId === selectedOutputId &&
      classifyAudioOutput(device) === "speaker",
  );

  return {
    supported,
    pickerSupported,
    outputs,
    selectedOutputId,
    selectedOutputLabel: selectedOutput
      ? getOutputLabel(selectedOutput, selectedOutputIndex)
      : "System default",
    speakerOn,
    canToggleSpeaker: Boolean(
      findOutputByKind(outputs, "speaker") &&
      findOutputByKind(outputs, "earpiece"),
    ),
    selectOutput,
    pickOutput,
    toggleSpeaker,
    applyOutput,
  };
};
