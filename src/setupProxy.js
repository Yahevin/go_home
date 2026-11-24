// дев-прокси на локальный бекенд (cd backend && uv run uvicorn app.main:app --port 8000)
// ВАЖНО: CRA ищет только setupProxy.js - вариант с расширением .ts он молча игнорирует.
// pathFilter вместо mount-пути: express срезал бы префикс /api, а бекенд ждёт его целиком
const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = (app) => {
  app.use(
    createProxyMiddleware({
      pathFilter: '/api',
      target: 'http://localhost:8000',
      changeOrigin: true,
    })
  );
};
