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
  const { addBook } = useBooks();

  const handleSubmit = (e) => {
    e.preventDefault();
    addBook({ author, title, id: nanoid(), isRead: false })
      .then(({ id, rev }) => sync.put(id, rev))
      .finally(() => closeModal());
  };

  const handleRecognized = (field, text) => field === "author" ? setAuthor(text) : setTitle(text);

  return (
    <section className="add">
      <Camera onRecognized={handleRecognized} />
      <form className="form" onSubmit={handleSubmit}>
        <label htmlFor="author">Author</label>
        <input
          placeholder="Enter author"
          name="author"
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
        />
        <label htmlFor="title">Title</label>
        <input
          placeholder="Enter title"
          name="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button className="btn">Add</button>
      </form>
    </section>
  );
};
