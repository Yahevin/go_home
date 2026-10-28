import React from 'react';
import ReactDOM from 'react-dom/client';
import { ThemeProvider } from '@mui/material/styles';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import 'dayjs/locale/ru';
import * as serviceWorkerRegistration from './serviceWorkerRegistration';
import GlobalStyle from 'src/constants/globalStyle';
import theme from 'src/constants/theme';
import { App } from 'src/components/App';

const root = ReactDOM.createRoot(document.getElementById('root') as Element);
root.render(
  <React.StrictMode>
    <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="ru">
      <ThemeProvider theme={theme}>
        <GlobalStyle />
        <App />
      </ThemeProvider>
    </LocalizationProvider>
  </React.StrictMode>
);

serviceWorkerRegistration.register();
