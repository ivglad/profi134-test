FROM nginx:1.29-alpine

ARG NGINX_ENV=dev

COPY docker/nginx/default.${NGINX_ENV}.conf /etc/nginx/conf.d/default.conf
