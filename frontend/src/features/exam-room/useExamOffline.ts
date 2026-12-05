import { useEffect, useState } from "react";

export function useExamOffline() {
  const [offline, setOffline] = useState(() => !navigator.onLine);

  useEffect(() => {
    function update() {
      setOffline(!navigator.onLine);
    }
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  return offline;
}
