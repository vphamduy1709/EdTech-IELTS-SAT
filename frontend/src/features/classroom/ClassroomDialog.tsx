import { useEffect, useId, useRef, type ReactNode } from "react";

export function ClassroomDialog({ title, onDismiss, children }: {
  title: string;
  onDismiss: () => void;
  children: ReactNode;
}) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return <dialog className="classroom-dialog" ref={dialog} aria-labelledby={id} onCancel={(event) => {
    event.preventDefault();
    if (!event.currentTarget.querySelector('[aria-busy="true"]')) onDismiss();
  }}>
    <h2 id={id}>{title}</h2>
    {children}
  </dialog>;
}
