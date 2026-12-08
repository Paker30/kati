import React, { useState } from "react";
import { useBooks } from "../../hooks/useBooks";
import { nanoid } from "nanoid";
import { useRemote } from "../../hooks/useRemote";
import { useModal } from "../../hooks/useModal";

import { Camera } from "../Camera";

import "./Add.css";

const normalizeText = (text) =>
  text.trim().toLowerCase().replace(/^./, (char) => char.toUpperCase());

export const Add = () => {
  const { closeModal } = useModal();
  const { sync } = useRemote();
  const [author, setAuthor] = useState("");
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("title");
  const [showCamera, setShowCamera] = useState(false);
  const [error, setError] = useState(null);
  const { addBook } = useBooks();

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);
    addBook({
      author: normalizeText(author),
      title: normalizeText(title),
      id: nanoid(),
      isRead: false,
    })
      .then(({ id, rev }) => sync.put(id, rev))
      .finally(() => closeModal());
  };

  const openCamera = (field) => {
    setTarget(field);
    setError(null);
    setShowCamera(true);
  };

  const handleRecognized = (field, text) => {
    if (field === "author") {
      setAuthor(text);
    } else {
      setTitle(text);
    }
    setError(null);
    setShowCamera(false);
  };

  const handleCameraError = (message) => {
    console.error(message);
    if (target === "author") {
      setAuthor("");
    } else {
      setTitle("");
    }
    setShowCamera(false);
    setError("We couldn't read the text. Try again or add it manually.");
  };

  return (
    <section className="add">
      {error && (
        <p className="add-error" role="alert">
          {error}
        </p>
      )}
      <div className="add-body">
        {showCamera && (
          <Camera
            target={target}
            onRecognized={handleRecognized}
            onError={handleCameraError}
            onCancel={() => setShowCamera(false)}
          />
        )}
        <form
          className={`form${showCamera ? " is-hidden" : ""}`}
          onSubmit={handleSubmit}
        >
          <div className="field-label">
            <label htmlFor="title">Title</label>
            <button
              type="button"
              className="camera-target"
              onClick={() => openCamera("title")}
              aria-pressed={target === "title"}
              aria-label="Use camera for title"
            >
              <img className="icon" src="/camera.svg" alt="" />
            </button>
          </div>
          <input
            id="title"
            placeholder="Enter title"
            name="title"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setError(null);
            }}
          />
          <div className="field-label">
            <label htmlFor="author">Author</label>
            <button
              type="button"
              className="camera-target"
              onClick={() => openCamera("author")}
              aria-pressed={target === "author"}
              aria-label="Use camera for author"
            >
              <img className="icon" src="/camera.svg" alt="" />
            </button>
          </div>
          <input
            id="author"
            placeholder="Enter author"
            name="author"
            value={author}
            onChange={(e) => {
              setAuthor(e.target.value);
              setError(null);
            }}
          />
          <button className="btn">Add</button>
        </form>
      </div>
    </section>
  );
};
