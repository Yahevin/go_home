# сборка статики CRA и раздача через nginx; контекст сборки - корень репозитория

FROM node:20-alpine AS build
WORKDIR /app

# в node:20-alpine yarn уже есть через corepack (npm install -g падает с EEXIST на заглушках)
RUN corepack enable && yarn --version

# сначала зависимости - слой кешируется отдельно от кода;
# network-timeout - у VPS медленный путь до registry.yarnpkg.com
COPY package.json yarn.lock .yarnrc ./
RUN yarn install --frozen-lockfile --network-timeout 600000

COPY . .
# env окружения перекрывают корневой .env: на VPS приложение в корне origin,
# а API-база пустая = относительный /api через nginx-прокси.
# max-old-space-size: у VPS мало RAM, дефолтного heap node не хватает CRA-сборке -
# выручает 2G swap (сборка идет медленнее, но проходит)
RUN PUBLIC_URL=/ REACT_APP_ASSISTANT_URL= NODE_OPTIONS=--max-old-space-size=1024 yarn build

FROM nginx:alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/build /usr/share/nginx/html
EXPOSE 80
