import "fake-indexeddb/auto";
import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";

// O jsdom não toca áudio nem abre <dialog>, então o básico é simulado aqui.
HTMLMediaElement.prototype.load = () => {};
HTMLMediaElement.prototype.play = function tocar() {
  this.dispatchEvent(new Event("playing"));
  return Promise.resolve();
};
HTMLMediaElement.prototype.pause = function pausar() {
  this.dispatchEvent(new Event("pause"));
};
HTMLDialogElement.prototype.showModal = function abrir() {
  this.open = true;
};
HTMLDialogElement.prototype.close = function fechar() {
  this.open = false;
  this.dispatchEvent(new Event("close"));
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
  window.location.hash = "";
});
