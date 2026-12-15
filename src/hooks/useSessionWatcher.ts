import { useEffect } from 'react';
import { recheckSession } from 'src/utils/recheckSession';

// повторный вход в приложение (возврат PWA/вкладки из фона) не перезагружает
// страницу: initSession не выполняется, и просроченная сессия со вчерашним
// «началом» остается на экране. Проверяем заново в момент возврата
export const useSessionWatcher = () => {
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        recheckSession();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);

    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);
};
