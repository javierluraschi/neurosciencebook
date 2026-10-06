# Serves the prebuilt website with nginx. tools/deploy.mjs assembles the build
# context: this file, nginx.conf, and dist/ copied in as site/.
FROM nginxinc/nginx-unprivileged:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY site/ /usr/share/nginx/html/
EXPOSE 8080
