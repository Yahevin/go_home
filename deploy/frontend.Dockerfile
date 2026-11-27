# Раздача готового CRA-билда: собирается ЛОКАЛЬНО (см. deploy/vps.sh), сюда приезжает в build/.
# Сборка на сервере отключена сознательно: слабый VPS (swap, медленный registry) и капризы BuildKit.
FROM nginx:alpine
COPY build/ /usr/share/nginx/html/
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
