.PHONY: up down test lint build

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
