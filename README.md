## Run HTTPS server on local

1. Add certificate files into certs/ directory. fullchain.pem and privkey.pem is required to launch HTTPS server.
2. `docker-compose build && docker-compose up -d`
3. Go to https://local.araya.dev:8443

The first build compiles [H2O](https://github.com/h2o/h2o) from source and takes a few minutes.

## Production server

H2O serves every host; the config lives in `conf/h2o/`.

1. `make upload-scripts`, then run `sudo /scripts/setup-server` on the server to build and install H2O.
2. `make upload-h2oconf` to put the config and the systemd unit in place.
3. `make start-prod` on the server. After later config changes, run `make restart-prod` there.
