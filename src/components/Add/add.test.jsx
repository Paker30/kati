import React from "react";
import { screen, render, fireEvent, waitFor } from "@testing-library/react";
import { describe, test, expect, vi, beforeEach } from "vitest";
import { Add } from "./index";

const mockPut = vi.fn(() => true);
const mockSetModal = vi.fn();
const mockAddBook = vi
  .fn()
  .mockResolvedValue({ id: "fake id", rev: "fake rev" });

vi.mock("../../hooks/useRemote", () => ({
  useRemote: () => ({ sync: { put: mockPut } }),
}));
vi.mock("../../hooks/useModal", () => ({
  useModal: () => ({
    showModal: false,
    setModal: mockSetModal,
    closeModal: vi.fn(),
  }),
}));
vi.mock("../../hooks/useBooks", () => ({
  useBooks: () => ({ addBook: mockAddBook }),
}));

describe("Add component", () => {
  beforeEach(() => {
    mockPut.mockRestore();
    mockSetModal.mockRestore();
    mockAddBook.mockRestore();
  });

  test("render", async () => {
    render(<Add />);
    expect(mockPut).toBeCalledTimes(0);
    expect(mockSetModal).toBeCalledTimes(0);
    expect(mockAddBook).toBeCalledTimes(0);
    expect((await screen.findAllByText("Author")).length).toBeGreaterThan(0);
    expect((await screen.findAllByText("Title")).length).toBeGreaterThan(0);
    expect(await screen.findByText("Add")).toBeVisible();
    expect(await screen.findByPlaceholderText("Enter author")).toBeVisible();
    expect(await screen.findByPlaceholderText("Enter title")).toBeVisible();
  });

  test("normalizes title and author when saving", async () => {
    mockAddBook.mockResolvedValue({ id: "fake id", rev: "fake rev" });
    mockPut.mockReturnValue(true);
    render(<Add />);

    fireEvent.change(await screen.findByPlaceholderText("Enter title"), {
      target: { value: "  EL QUIJOTE  " },
    });
    fireEvent.change(await screen.findByPlaceholderText("Enter author"), {
      target: { value: "MIGUEL DE CERVANTES" },
    });
    fireEvent.click(screen.getByText("Add"));

    await waitFor(() =>
      expect(mockAddBook).toHaveBeenCalledWith({
        title: "El quijote",
        author: "Miguel de cervantes",
        id: expect.any(String),
        isRead: false,
      })
    );
  });
});
