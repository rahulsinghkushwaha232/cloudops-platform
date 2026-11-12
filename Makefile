.PHONY: up down test lint build smoke-test

up:
	docker compose up -d --build

down:
	docker compose down

test:
	npm test

lint:
	npm run lint

build:
	docker compose build

smoke-test:
	npm run smoke-test
