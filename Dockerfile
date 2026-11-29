FROM ubuntu:24.04

ADD ./scripts/setup-server /scripts/
RUN chmod +x /scripts/setup-server
RUN /scripts/setup-server

COPY ./certs/fullchain.pem /etc/tls/certs/fullchain.pem
COPY ./certs/privkey.pem /etc/tls/certs/privkey.pem

COPY conf/h2o /etc/h2o

EXPOSE 80
EXPOSE 443/udp
EXPOSE 443/tcp

CMD ["h2o", "-c", "/etc/h2o/local.conf"]
