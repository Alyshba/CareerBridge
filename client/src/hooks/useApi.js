import { useCallback, useEffect, useState } from "react";
import api from "../services/api";

export const getError = (err) => err.response?.data?.message || "Could not connect to the server";

export default function useApi(path) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!path) return;
    setLoading(true);
    setError("");
    try {
      const res = await api.get(path);
      setData(res.data.data);
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, loading, error, reload: load };
}

export function useRun(onDone) {
  const [notice, setNotice] = useState(null);
  const run = async (action, okText) => {
    setNotice(null);
    try {
      await action();
      setNotice({ type: "success", text: okText });
      if (onDone) onDone();
    } catch (err) {
      setNotice({ type: "error", text: getError(err) });
    }
  };
  return [notice, run];
}