"use client";
import { useEffect, useRef } from "react";
import Button from "../Button";
import { Controller, useForm } from "react-hook-form";
type ModalProps = {
  isOpen: boolean;
  onClose?: () => void;
  onSubmit: (values: { email: string }) => void;
};

const Modal: React.FC<ModalProps> = ({ isOpen, onClose, onSubmit }) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const {
    handleSubmit,
    control,
    formState: {},
  } = useForm({
    mode: "onChange",
    // resolver: yupResolver(schemaLogin),
    defaultValues: { email: "" },
  });

  useEffect(() => {
    const dialogNode = dialogRef.current;
    if (!dialogNode) return;

    if (isOpen) {
      if (!dialogNode.hasAttribute("open")) {
        dialogNode.showModal();
      }
    } else {
      if (dialogNode.hasAttribute("open")) {
        dialogNode.close();
      }
    }
  }, [isOpen]);

  useEffect(() => {
    const dialogNode = dialogRef.current;
    if (!dialogNode) return;

    const handleDialogClose = () => {
      onClose?.();
    };

    dialogNode.addEventListener("close", handleDialogClose);

    return () => {
      dialogNode.removeEventListener("close", handleDialogClose);
    };
  }, [onClose]);

  return (
    <dialog ref={dialogRef} id="my_modal_4" className="modal">
      <div className="modal-box w-11/12 max-w-5xl">
        <h3 className="font-bold text-lg">Hello!</h3>
        <p className="py-4">Click the button below to close</p>
        <form method="dialog">
          <button className="btn btn-sm btn-circle btn-ghost absolute right-2 top-2">
            ✕
          </button>
          <div className="flex gap-5">
            <Controller
              name="email"
              control={control}
              render={({ field }) => (
                <input
                  type="text"
                  className="w-full input input-bordered rounded-lg input-sm sm:input-md"
                  placeholder="Type a message..."
                  {...field}
                />
              )}
            />
            <Button
              type="button"
              label="Add Contact"
              onClick={handleSubmit(onSubmit)}
            />
          </div>
        </form>
      </div>
    </dialog>
  );
};

export default Modal;
