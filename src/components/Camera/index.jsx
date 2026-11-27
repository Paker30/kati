import React, { useCallback, useEffect, useRef, useState } from "react";

import { computeCropRect } from "./crop";
import "./Camera.css";

const MAX_CROP_WIDTH = 1024;

export const Camera = ({ onRecognized }) => {
  const [target, setTarget] = useState("title");
  const [status, setStatus] = useState("idle");
  const [result, setResult] = useState("");
  const [error, setError] = useState(null);
  const [permission, setPermission] = useState("unknown");

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const guideRef = useRef(null);
  const streamRef = useRef(null);
  const workerRef = useRef(null);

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
          setError(String(err));
          setStatus("error");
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
      setError("Camera is not ready yet.");
      setStatus("error");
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

    setStatus("recognizing");
    setError(null);
    setResult("");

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
          setError(String(data.error));
          setStatus(data.status);
          break;
        case "idle":
          setStatus(data.status);
          setResult(data.text);
          onRecognized(target, data.text);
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
      <fieldset className="camera-field" disabled={busy}>
        <legend>Scan for</legend>
        <label>
          <input
            type="radio"
            name="ocr-target"
            value="title"
            checked={target === "title"}
            onChange={() => setTarget("title")}
          />
          Title
        </label>
        <label>
          <input
            type="radio"
            name="ocr-target"
            value="author"
            checked={target === "author"}
            onChange={() => setTarget("author")}
          />
          Author
        </label>
      </fieldset>

      {permission !== "granted" && (
        <button id="permissions-button" onClick={allowButton}>
          Allow camera
        </button>
      )}

      <article className="camera-preview">
        <video ref={videoRef} playsInline muted>
          Video stream not available.
        </video>
        <div ref={guideRef} className="crop-guide"></div>
      </article>
      <p className="camera-hint">
        Frame a single line (title or author) inside the box.
      </p>

      <button id="start-button" onClick={takePicture} disabled={busy}>
        Capture photo
      </button>

      {status === "loading" && (
        <p>Loading model... the first time may take a while.</p>
      )}
      {status === "recognizing" && <p>Recognizing text...</p>}
      {result && <p className="camera-result">Text: {result}</p>}
      {error && <p className="camera-error">{error}</p>}

      <canvas ref={canvasRef} className="canvas"></canvas>
    </section>
  );
};
