import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

/** True while the browser is printing, so collapsed content can render first. Also covers Ctrl/Cmd+P. */
export function usePrinting() {
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    const on = () => flushSync(() => setPrinting(true));
    const off = () => setPrinting(false);
    window.addEventListener('beforeprint', on);
    window.addEventListener('afterprint', off);
    return () => {
      window.removeEventListener('beforeprint', on);
      window.removeEventListener('afterprint', off);
    };
  }, []);
  return printing;
}
