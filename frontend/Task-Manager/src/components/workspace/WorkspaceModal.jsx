import React, { useId, useLayoutEffect, useRef } from "react";
import { LuX } from "react-icons/lu";

export default function WorkspaceModal({ title, onClose, children }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-gray-100 bg-white p-6 shadow-xl backdrop:bg-black/50 dark:border-slate-700 dark:bg-slate-800"
    >
      <div className="mb-5 flex items-center justify-between">
        <h3
          id={titleId}
          className="text-lg font-bold text-gray-800 dark:text-gray-100"
        >
          {title}
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="text-gray-400 transition-colors hover:text-gray-600 dark:hover:text-gray-200"
          aria-label="Close modal"
        >
          <LuX className="text-xl" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
