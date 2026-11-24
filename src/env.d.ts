// кастомные REACT_APP_-переменные (react-app-env.d.ts знает только NODE_ENV и PUBLIC_URL)
declare namespace NodeJS {
  interface ProcessEnv {
    readonly REACT_APP_ASSISTANT_URL?: string;
    readonly REACT_APP_ASSISTANT_TOKEN?: string;
    readonly REACT_APP_ASSISTANT_MOCK?: string;
  }
}
