import { useEffect, useState } from "react";

/** Loader phải ổn định (useCallback). Bỏ phản hồi cũ khi đổi lớp/page hoặc unmount. */
export function useResource<T>(load: () => Promise<T>, revision = 0) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setData(null);
    load().then((value) => {
      if (active) setData(value);
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : "Không thể tải dữ liệu.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [load, revision]);
  return { data, loading, error };
}
