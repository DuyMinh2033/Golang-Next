"use client";
import { useEffect, useRef } from "react";
import Button from "../Button";
import { Controller, useForm } from "react-hook-form";
type ListType = {
  can_confirm: boolean;
  status: "pending" | "accepted";
  user: {
    id: string;
    email: string;
    name: string;
  };
};
type ModalProps = {
  isOpen: boolean;
  onClose?: () => void;
  onSubmit: (values: { email: string }) => void;
  isLoading: boolean;
  list: ListType[];
  onAccept: (friendId: string) => void;
};

const Modal: React.FC<ModalProps> = ({
  isOpen = false,
  onClose,
  onSubmit,
  isLoading = false,
  list = [],
  onAccept,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const {
    handleSubmit,
    control,
    formState: {},
    watch,
  } = useForm({
    mode: "onChange",
    defaultValues: { email: "" },
  });
  const [email] = watch(["email"]);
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
      {isLoading && (
        <span className="loading loading-bars loading-xl absolute z-[1000]"></span>
      )}
      <div className="modal-box w-11/12 max-w-5xl">
        <h3 className="font-bold text-lg">Contacts</h3>
        <p className="py-4">Click the button below to close</p>
        <form method="dialog">
          <button className="btn btn-sm btn-circle btn-ghost absolute right-2 top-2">
            ✕
          </button>
          <div className="flex gap-5 items-center">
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
              disabled={!email}
              onClick={handleSubmit(onSubmit)}
            />
          </div>

          <h2 className="text-2xl text-blue-500 font-bold mt-4">
            List Friends
          </h2>
          {list.length > 0 &&
            list.map((item, index) => (
              <div key={index} className="mt-4 space-y-4 text-sm">
                <p>User Name: {item?.user?.name}</p>
                <p>Email: {item?.user?.email}</p>
                <p>Status: {item?.status}</p>
                {item.can_confirm ? (
                  <Button
                    label="Accept"
                    type="button"
                    color="neutral"
                    onClick={() => onAccept(item?.user?.id)}
                  />
                ) : (
                  <Button label="Cancel" type="button" color="neutral" />
                )}
              </div>
            ))}
        </form>
      </div>
    </dialog>
  );
};

export default Modal;
