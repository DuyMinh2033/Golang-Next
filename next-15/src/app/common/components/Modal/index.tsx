import Button from "../Button";
type ModalProps = {
  handleOnClick?: () => void;
  onChange: () => void;
  value: number | string;
};

const Modal: React.FC<ModalProps> = ({ handleOnClick, onChange, value }) => {
  return (
    <dialog id="my_modal_4" className="modal">
      <div className="modal-box w-11/12 max-w-5xl">
        <h3 className="font-bold text-lg">Hello!</h3>
        <p className="py-4">Click the button below to close</p>
        <form method="dialog">
          <div className="flex gap-5">
            <input
              onChange={onChange}
              value={value}
              type="text"
              className="w-full input input-bordered rounded-lg input-sm sm:input-md"
              placeholder="Type a message..."
            />
            <Button type="button" label="Add Contact" onClick={handleOnClick} />
          </div>
        </form>
      </div>
    </dialog>
  );
};

export default Modal;
