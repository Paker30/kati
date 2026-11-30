import React, { useState } from "react";
import { useBooks } from "../../hooks/useBooks";
import { nanoid } from "nanoid";
import { useRemote } from "../../hooks/useRemote";
import { useModal } from "../../hooks/useModal";

import { Camera } from "../Camera";

import "./Add.css";

export const Add = () => {
  const { closeModal } = useModal();
  const { sync } = useRemote();
  const [author, setAuthor] = useState("");
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("title");
  const [showCamera, setShowCamera] = useState(false);
  const { addBook } = useBooks();

  const handleSubmit = (e) => {
    e.preventDefault();
    addBook({ author, title, id: nanoid(), isRead: false })
      .then(({ id, rev }) => sync.put(id, rev))
      .finally(() => closeModal());
  };

  const openCamera = (field) => {
    setTarget(field);
    setShowCamera(true);
  };

  const handleRecognized = (field, text) => {
    if (field === "author") {
      setAuthor(text);
    } else {
      setTitle(text);
    }
    setShowCamera(false);
  };

  return (
    <section className="add">
      {showCamera && (
        <Camera
          target={target}
          onRecognized={handleRecognized}
          onCancel={() => setShowCamera(false)}
        />
      )}
      <form className="form" onSubmit={handleSubmit}>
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
          onChange={(e) => setTitle(e.target.value)}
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
          onChange={(e) => setAuthor(e.target.value)}
        />
        <button className="btn">Add</button>
      </form>
    </section>
  );
};
