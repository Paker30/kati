import React, { useCallback, useEffect, useRef, useState } from "react";

import { computeCropRect } from "./crop";
import "./Camera.css";

const MAX_CROP_WIDTH = 1024;

export const Camera = ({ onRecognized, onError, target, onCancel }) => {
  const [status, setStatus] = useState("idle");
  const [permission, setPermission] = useState("unknown");
  const [hasCaptured, setHasCaptured] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const guideRef = useRef(null);
  const streamRef = useRef(null);
  const workerRef = useRef(null);
  const pendingTargetRef = useRef(target);

  const busy = status === "loading" || status === "recognizing";

  const startCamera = useCallback(() => {
    if (!streamRef.current) {
      navigator.mediaDevices
        .getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        })
        .then((stream) => {
          streamRef.current = stream;
          videoRef.current.srcObject = stream;
          return videoRef.current.play();
        })
        .catch((err) => {
          console.error(`An error occurred: ${err}`);
          onError(String(err));
        });
    }
  }, []);

  const allowButton = () => startCamera();

  const takePicture = (event) => {
    event.preventDefault();

    if (busy) return;

    const video = videoRef.current;
    const guide = guideRef.current;
    const canvas = canvasRef.current;

    if (!video.videoWidth || !video.videoHeight) {
      onError("Camera is not ready yet.");
      return;
    }

    const crop = computeCropRect({
      videoRect: video.getBoundingClientRect(),
      guideRect: guide.getBoundingClientRect(),
      videoWidth: video.videoWidth,
      videoHeight: video.videoHeight,
    });

    const outputWidth = Math.min(crop.width, MAX_CROP_WIDTH);
    const outputHeight = Math.max(
      1,
      Math.round(crop.height * (outputWidth / crop.width)),
    );

    canvas.width = outputWidth;
    canvas.height = outputHeight;

    const context = canvas.getContext("2d");
    context.drawImage(
      video,
      crop.x,
      crop.y,
      crop.width,
      crop.height,
      0,
      0,
      outputWidth,
      outputHeight,
    );

    setHasCaptured(true);
    setStatus("recognizing");

    pendingTargetRef.current = target;

    canvas.toBlob((blob) => {
      workerRef.current.postMessage({ blob });
    }, "image/png");
  };

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  useEffect(() => {
    if (!navigator.permissions?.query) return;

    let status;
    const sync = () => setPermission(status?.state ?? "unknown");

    navigator.permissions
      .query({ name: "camera" })
      .then((result) => {
        status = result;
        sync();
        result.addEventListener("change", sync);
      })
      .catch(() => setPermission("unknown"));

    return () => status?.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (permission === "granted") {
      startCamera();
    }
  }, [permission]);

  useEffect(() => {
    workerRef.current ??= new Worker(
      new URL("../../../worker.js", import.meta.url),
      {
        type: "module",
      },
    );

    const onMessageReceived = ({ data }) => {
      switch (data.status) {
        case "error":
          console.error(`OCR error: ${data.error}`);
          onError(String(data.error));
          break;
        case "idle":
          setStatus(data.status);
          onRecognized(pendingTargetRef.current, data.text);
          break;
        default:
          setStatus(data.status);
          break;
      }
    };

    workerRef.current.addEventListener("message", onMessageReceived);

    return () => {
      workerRef.current.removeEventListener("message", onMessageReceived);
      workerRef.current.terminate();
      workerRef.current = null;
    };
  }, []);

  return (
    <section className="camera">
      {permission !== "granted" && (
        <button id="permissions-button" onClick={allowButton}>
          Allow camera
        </button>
      )}

      {!hasCaptured && (
        <article className="camera-preview">
          <video ref={videoRef} playsInline muted>
            Video stream not available.
          </video>
          <div ref={guideRef} className="crop-guide"></div>
        </article>
      )}

      {!hasCaptured && (
        <p className="camera-hint">
          Frame a single line (title or author) inside the box.
        </p>
      )}

      {hasCaptured && (
        <div className="camera-processing" role="status" aria-live="polite">
          <div className="spinner"></div>
        </div>
      )}

      <div className="camera-actions">
        <button id="start-button" onClick={takePicture} disabled={busy}>
          Capture photo
        </button>
        <button id="cancel-button" type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>

      <canvas ref={canvasRef} className="canvas"></canvas>
    </section>
  );
};
