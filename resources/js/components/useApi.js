import { useEffect, useState } from 'react';
import { api } from './api';
import { friendlyError } from './utils';

export function useApi(path, deps = []) {
  const [state, setState] = useState({ loading: true, error: '', data: null });

  useEffect(() => {
    let alive = true;
    setState((old) => ({ ...old, loading: true, error: '' }));

    api.get(path)
      .then((data) => {
        if (!alive) return;
        setState({ loading: false, error: '', data });
      })
      .catch((err) => {
        if (!alive) return;
        setState({ loading: false, error: friendlyError(err.message), data: null });
      });

    return () => {
      alive = false;
    };
  }, deps);

  return state;
}
