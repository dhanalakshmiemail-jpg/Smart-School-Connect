import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { RouterProvider } from 'react-router-dom';
import { router } from './app/router';
import { store } from './app/store';
import { useAppDispatch } from './app/hooks';
import ToastHost from './components/feedback/ToastHost';
import { restoreSession, sessionExpired } from './features/auth/authSlice';
import ThemeRoot from './theme/ThemeRoot';

function Bootstrap() {
  const dispatch = useAppDispatch();
  useEffect(() => {
    dispatch(restoreSession());
    // Any API call that finds the session expired signs the user out here.
    const onExpired = () => dispatch(sessionExpired());
    window.addEventListener('ssc:session-expired', onExpired);
    return () => window.removeEventListener('ssc:session-expired', onExpired);
  }, [dispatch]);
  return (
    <>
      <RouterProvider router={router} />
      <ToastHost />
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <ThemeRoot>
        <Bootstrap />
      </ThemeRoot>
    </Provider>
  </StrictMode>
);
