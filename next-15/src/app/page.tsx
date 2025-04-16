"use client";

import Modal from "./common/components/Modal";

const Home = () => {
  return (
    <div>
      <button
        className="btn mt-20"
        onClick={() => document.getElementById("my_modal_4").showModal()}
      >
        open modal
      </button>
      <Modal />
    </div>
  );
};

export default Home;
