import React, { useEffect, useRef, useState } from "react";
import { pipeline } from "@huggingface/transformers";

import "./Camera.css";

export const Camera = () => {
  const [generatedText, setGeneratedText] = useState([]);
  const [error, setGeneratedTextError] = useState(null);
  const width = 320; // We will scale the photo width to this
  let height = 0; // This will be computed based on the input stream

  let streaming = false;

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

  const takePicture = () => {
    const context = canvasRef.current.getContext("2d");
    if (width && height) {
      canvasRef.current.width = width;
      canvasRef.current.height = height;
      context.drawImage(videoRef.current, 0, 0, width, height);

      const data = canvasRef.current.toDataURL("image/png");
      photoRef.current.setAttribute("src", data);
      pipeline("image-to-text", "Xenova/trocr-small-handwritten")
        .then((captioner) => captioner(canvasRef.current))
        .then((output) => {
          setGeneratedText(output);
          console.log(`success!!:${JSON.stringify(output, null, 2)}`);
        })
        .catch((error) => {
          console.error(`damn it!!: ${error}`);
          setGeneratedTextError(error);
        });
    } else {
      clearPhoto();
    }
  };
  const clearPhoto = () => {
    setGeneratedText("");
    setGeneratedTextError(null);
    const context = canvasRef.current.getContext("2d");
    context.fillStyle = "#aaaaaa";
    context.fillRect(0, 0, canvasRef.current.width, canvasRef.current.height);

    const data = canvasRef.current.toDataURL("image/png");
    photoRef.current.setAttribute("src", data);
  };

  useEffect(() => {
    videoRef.current.addEventListener("canplay", () => {
      if (!streaming) {
        height =
          videoRef.current.videoHeight / (videoRef.current.videoWidth / width);

        videoRef.current.setAttribute("width", width);
        videoRef.current.setAttribute("height", height);
        canvasRef.current.setAttribute("width", width);
        canvasRef.current.setAttribute("height", height);
        streaming = true;
      }
    });
  }, []);

  return (
    <section>
      {generatedText.length > 0 && (
        <section>
          <h1>Text</h1>
          {generatedText.map(({ generated_text}, i) => (<span key={i}>{generated_text}</span>))}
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
        <button
          id="start-button"
          onClick={(event) => {
            takePicture();
            event.preventDefault();
          }}
        >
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
