import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";

const ModalContext = createContext();

export function ModalProvider({ children }) {
  const [modal, setModal] = useState(null);
  const resolverRef = useRef(null);

  const closeModal = useCallback((result = false) => {
    setModal(null);
    if (resolverRef.current) {
      const resolve = resolverRef.current;
      resolverRef.current = null;
      resolve(result);
    }
  }, []);

  const showAlert = useCallback(
    ({ title = "Notice", message = "", type = "info", buttonText = "OK" }) => {
      if (resolverRef.current) {
        resolverRef.current(false);
        resolverRef.current = null;
      }

      return new Promise((resolve) => {
        resolverRef.current = resolve;
        setModal({
          mode: "alert",
          type,
          title,
          message,
          confirmText: buttonText,
        });
      });
    },
    []
  );

  const showConfirm = useCallback(
    ({
      title = "Confirm Action",
      message = "Are you sure you want to continue?",
      confirmText = "Confirm",
      cancelText = "Cancel",
      danger = true,
    }) => {
      if (resolverRef.current) {
        resolverRef.current(false);
        resolverRef.current = null;
      }

      return new Promise((resolve) => {
        resolverRef.current = resolve;
        setModal({
          mode: "confirm",
          type: danger ? "error" : "info",
          title,
          message,
          confirmText,
          cancelText,
          danger,
        });
      });
    },
    []
  );

  return (
    <ModalContext.Provider
      value={{
        modal,
        showAlert,
        showConfirm,
        closeModal,
      }}
    >
      {children}
    </ModalContext.Provider>
  );
}

export function useModal() {
  return useContext(ModalContext);
}
