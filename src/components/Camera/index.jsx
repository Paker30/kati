import React, { useEffect, useRef, useState } from "react";
import {
  AutoModelForImageTextToText,
  AutoProcessor,
  RawImage,
} from "@huggingface/transformers";

import "./Camera.css";

const MODEL_ID = "onnx-community/GLM-OCR-ONNX";
const MAX_EDGE = 1280;

let ocrPromise = null;

function loadModel(onProgress) {
  const commonOptions = {
    use_external_data_format: true,
    progress_callback: onProgress,
  };

  return AutoModelForImageTextToText.from_pretrained(MODEL_ID, {
    ...commonOptions,
    device: "webgpu",
    dtype: "q4f16",
  }).catch(() =>
    AutoModelForImageTextToText.from_pretrained(MODEL_ID, {
      ...commonOptions,
      device: "wasm",
      dtype: {
        embed_tokens: "fp16",
        vision_encoder: "q8",
        decoder_model_merged: "q8",
      },
    })
  );
}

function getOcr(onProgress) {
  if (!ocrPromise) {
    ocrPromise = AutoProcessor.from_pretrained(MODEL_ID)
      .then((processor) =>
        loadModel(onProgress).then((model) => ({ processor, model }))
      )
      .catch((err) => {
        ocrPromise = null;
        throw err;
      });
  }
  return ocrPromise;
}

export const Camera = () => {
  const [generatedText, setGeneratedText] = useState("");
  const [error, setError] = useState(null);
  const [status, setStatus] = useState("idle");

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const photoRef = useRef(null);

  const allowButton = () => {
    navigator.mediaDevices
      .getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      })
      .then((stream) => {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      })
      .catch((err) => {
        console.error(`An error occurred: ${err}`);
      });
  };

  const takePicture = (event) => {
    event.preventDefault();

    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video.videoWidth || !video.videoHeight) {
      setError("Camera is not ready yet.");
      setStatus("error");
      return;
    }

    const scale = Math.min(
      1,
      MAX_EDGE / Math.max(video.videoWidth, video.videoHeight)
    );
    const width = Math.round(video.videoWidth * scale);
    const height = Math.round(video.videoHeight * scale);

    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    context.drawImage(video, 0, 0, width, height);

    const data = canvas.toDataURL("image/png");
    photoRef.current.setAttribute("src", data);

    setStatus("recognizing");
    setError(null);

    getOcr((progress) => {
      if (
        progress.status === "progress" &&
        typeof progress.progress === "number"
      ) {
        setStatus("loading");
      }
    })
      .then(({ processor, model }) => {
        setStatus("recognizing");

        const image = RawImage.fromCanvas(canvas);
        const messages = [
          {
            role: "user",
            content: [
              { type: "image" },
              { type: "text", text: "Text Recognition:" },
            ],
          },
        ];
        const prompt = processor.apply_chat_template(messages, {
          add_generation_prompt: true,
        });

        return processor(prompt, image).then((inputs) =>
          model
            .generate({
              ...inputs,
              max_new_tokens: 1024,
              no_repeat_ngram_size: 4,
            })
            .then((generated) => {
              const newTokens = generated.slice(null, [
                inputs.input_ids.dims.at(-1),
                null,
              ]);
              const [text] = processor.batch_decode(newTokens, {
                skip_special_tokens: true,
              });
              setGeneratedText(text.trim());
            })
        );
      })
      .catch((err) => {
        console.error(`OCR error: ${err}`);
        setError(String(err));
        setStatus("error");
      })
      .finally(() => {
        setStatus((current) => (current === "error" ? current : "idle"));
      });
  };

  useEffect(() => {
    const video = videoRef.current;
    const onCanPlay = () => {
      const displayWidth = 320;
      const displayHeight =
        video.videoHeight / (video.videoWidth / displayWidth);
      video.setAttribute("width", displayWidth);
      video.setAttribute("height", displayHeight);
    };

    video.addEventListener("canplay", onCanPlay);
    return () => video.removeEventListener("canplay", onCanPlay);
  }, []);

  return (
    <section>
      {status === "loading" && <p>Loading model...</p>}
      {status === "recognizing" && <p>Recognizing text...</p>}
      {generatedText.length > 0 && (
        <section>
          <h1>Text</h1>
          {generatedText}
        </section>
      )}
      {error && (
        <section>
          <h1>Error</h1>
          {error}
        </section>
      )}
      <button id="permissions-button" onClick={allowButton}>
        Allow camera
      </button>
      <article className="camera">
        <video ref={videoRef}>Video stream not available.</video>
        <button id="start-button" onClick={takePicture}>
          Capture photo
        </button>
        <canvas ref={canvasRef} className="canvas"></canvas>
        <section className="output">
          <img
            ref={photoRef}
            src=""
            alt="The screen capture will appear in this box."
          />
        </section>
      </article>
    </section>
  );
};
